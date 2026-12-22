const { app, BrowserWindow, Menu, shell, session, screen, ipcMain, powerSaveBlocker, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const updater = require('./updater');
const HOME = 'https://planitapp.onrender.com';
const ours = url => { try { return new URL(url).origin === HOME; } catch { return false; } };
const preload = path.join(__dirname, 'preload.js');
const page = html => 'data:text/html;charset=utf-8,' + encodeURIComponent('<meta charset="utf-8">' + html);
const screenPage = body => page(`<style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#07070b;color:#fff;font:16px -apple-system,sans-serif}a{color:#34d399}</style><div>${body}</div>`);
const SIZES = { '4 × 3 in badge': [101600, 76200], '4 × 2.25 in label': [101600, 57150] };

let main, welcome, pinWin, doorPin = null, blocker = null, printers = [];
let settings = { print: false, printer: '', size: '4 × 3 in badge' };
const file = () => path.join(app.getPath('userData'), 'settings.json');
const save = patch => { Object.assign(settings, patch); fs.writeFileSync(file(), JSON.stringify(settings)); buildMenu(); };

// ── Guest welcome screen ──
const WELCOME = `<style>html,body{margin:0;height:100%;background:#07070b;color:#fff;font-family:-apple-system,sans-serif;display:grid;place-items:center;text-align:center}
h1{font-size:8vw;margin:0 4vw;overflow-wrap:anywhere}p{font-size:3.5vw;opacity:.7}</style><div><h1 id="n">Welcome</h1><p id="t">Please check in at the desk</p></div>
<script>let timer;function show(g){n.textContent='Welcome, '+g.name;t.textContent=g.table?'Your table: '+g.table:'You are checked in';clearTimeout(timer);timer=setTimeout(()=>{n.textContent='Welcome';t.textContent='Please check in at the desk'},8000)}</script>`;

function toggleWelcome() {
  if (welcome) return welcome.close();
  const here = screen.getDisplayMatching(main.getBounds());
  const other = screen.getAllDisplays().find(d => d.id !== here.id);
  const { x, y } = (other || here).bounds;
  welcome = new BrowserWindow({ x: x + 40, y: y + 40, width: 900, height: 600, title: 'Guest welcome screen', backgroundColor: '#07070b' });
  welcome.on('closed', () => { welcome = null; });
  welcome.loadURL(page(WELCOME));
  if (other) welcome.once('ready-to-show', () => welcome.setSimpleFullScreen(true));
}

// ── Badge printing ──
let queue = Promise.resolve();
function printBadge(g) {
  queue = queue.then(() => new Promise(resolve => {
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const [width, height] = SIZES[settings.size];
    const win = new BrowserWindow({ show: false });
    const done = () => { if (!win.isDestroyed()) win.destroy(); resolve(); };
    win.loadURL(page(`<style>@page{margin:0}body{margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;font-family:-apple-system,sans-serif;overflow:hidden}
h1{font-size:32px;margin:0 12px;overflow-wrap:anywhere}p{font-size:18px;margin:8px}</style><h1>${esc(g.name)}</h1>${g.table ? `<p>Table ${esc(g.table)}</p>` : ''}`))
      .then(() => win.webContents.print({ silent: true, deviceName: settings.printer, pageSize: { width, height }, margins: { marginType: 'none' } }, (ok, reason) => {
        if (!ok) dialog.showErrorBox('Badge did not print', `${g.name}: ${reason}`);
        done();
      })).catch(done);
  }));
}

// ── Door mode ──
function setDoor(pin) {
  doorPin = pin;
  if (pin) blocker = powerSaveBlocker.start('prevent-display-sleep');
  else if (blocker !== null) { powerSaveBlocker.stop(blocker); blocker = null; }
  main.setKiosk(!!pin);
  buildMenu();
}

function askPin() {
  if (pinWin) return pinWin.focus();
  pinWin = new BrowserWindow({ parent: main, modal: true, width: 340, height: 190, resizable: false, webPreferences: { preload } });
  pinWin.on('closed', () => { pinWin = null; });
  pinWin.loadURL(page(`<body style="font:14px -apple-system;padding:20px;text-align:center"><p>${doorPin ? 'Enter the staff PIN to leave door mode' : 'Set a staff PIN (4 to 8 digits)'}</p>
<form onsubmit="event.preventDefault();planitMac.pin(p.value);p.value=''"><input id="p" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required autofocus> <button>OK</button></form>
<p><a href="#" onclick="window.close()">Cancel</a></p>`));
}

ipcMain.on('pin', (e, value) => {
  if (!pinWin || e.sender !== pinWin.webContents || !/^\d{4,8}$/.test(value)) return;
  if (doorPin && value !== doorPin) return shell.beep();
  setDoor(doorPin ? null : value);
  pinWin.close();
});

ipcMain.on('checked-in', (e, g) => {
  if (e.sender !== main.webContents || !ours(e.sender.getURL()) || !g?.name) return;
  const guest = { name: String(g.name).slice(0, 80), table: String(g.table || '').slice(0, 30) };
  welcome?.webContents.executeJavaScript(`show(${JSON.stringify(guest)})`).catch(() => {});
  if (settings.print) printBadge(guest);
});

// ── Actions from the in-page setup guide ──
// ── Kitchen tickets ──
const seen = new Map(); // event id -> order ids already on screen or printed
ipcMain.on('kitchen', (e, id, tickets) => {
  if (!ours(e.sender.getURL()) || !Array.isArray(tickets)) return;
  const first = !seen.has(id), done = seen.get(id) || new Set();
  seen.set(id, done);
  for (const t of tickets) for (const o of t.orders || []) {
    if (done.has(o.id)) continue;
    done.add(o.id); // orders already waiting when the screen opens are not reprinted
    if (!first && settings.tickets && o.status === 'pending') printTicket(t, o);
  }
});
function printTicket(t, o) {
  const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const diet = [...new Set([...(t.guestDietary || []), ...(o.dietary || [])])].join(', ');
  const lines = [diet && `DIETARY: ${diet}`, t.guestDietaryNotes, o.specialRequest].filter(Boolean);
  const html = `<style>@page{margin:0}body{margin:0;padding:8px;font:14px -apple-system,sans-serif;overflow-wrap:anywhere}h1,h2{margin:4px 0}</style>
<h1>Table ${esc(t.tableLabel)}</h1><h2>${esc(o.qty || 1)} × ${esc(o.itemName)}</h2>${lines.map(l => `<p><b>${esc(l)}</b></p>`).join('')}<p>${new Date().toLocaleTimeString()}</p>`;
  const height = 100000 + Math.ceil(lines.join(' ').length / 30) * 6000;
  queue = queue.then(() => new Promise(resolve => {
    const win = new BrowserWindow({ show: false });
    const finish = () => { if (!win.isDestroyed()) win.destroy(); resolve(); };
    win.loadURL(page(html)).then(() => win.webContents.print({ silent: true, deviceName: settings.ticketPrinter || '', pageSize: { width: 80000, height }, margins: { marginType: 'none' } }, (ok, reason) => {
      if (!ok) dialog.showErrorBox('Kitchen ticket did not print', `Table ${t.tableLabel}, ${o.itemName}: ${reason}`);
      finish();
    })).catch(finish);
  }));
}

ipcMain.on('tour', (e, action) => {
  if (e.sender !== main.webContents || !ours(e.sender.getURL()) || doorPin) return;
  if (action === 'welcome') toggleWelcome();
  if (action === 'badge') printBadge({ name: 'Alex Example', table: '12' });
  if (action === 'door') askPin();
});
const showGuide = () => main.webContents.executeJavaScript("window.dispatchEvent(new Event('planit-guide'))").catch(() => {});

function buildMenu() {
  const door = { label: doorPin ? 'Leave Door Mode…' : 'Start Door Mode…', accelerator: 'Cmd+Shift+D', click: askPin };
  const screenItem = { label: 'Guest Welcome Screen', accelerator: 'Cmd+Shift+W', click: toggleWelcome };
  Menu.setApplicationMenu(Menu.buildFromTemplate(doorPin ? [{ label: 'PlanIt', submenu: [door] }, { role: 'editMenu' }] : [
    { label: 'PlanIt', submenu: [
      { role: 'about' }, { label: 'Check for Updates…', click: () => updater.check({ manual: true, locked: () => !!doorPin }) },
      { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' },
    ] }, { role: 'editMenu' }, { role: 'viewMenu' },
    { label: 'Front Desk', submenu: [
      { label: 'Show Setup Guide', click: showGuide }, { type: 'separator' },
      door, screenItem, { type: 'separator' },
      { label: 'Print Badge at Check-in', type: 'checkbox', checked: settings.print, click: i => save({ print: i.checked }) },
      { label: 'Printer', submenu: [{ name: '', displayName: 'System default' }, ...printers].map(p => ({ label: p.displayName, type: 'radio', checked: settings.printer === p.name, click: () => save({ printer: p.name }) })) },
      { label: 'Badge Size', submenu: Object.keys(SIZES).map(s => ({ label: s, type: 'radio', checked: settings.size === s, click: () => save({ size: s }) })) },
      { type: 'separator' },
      { label: 'Print Kitchen Tickets', type: 'checkbox', checked: !!settings.tickets, click: i => save({ tickets: i.checked }) },
      { label: 'Ticket Printer', submenu: [{ name: '', displayName: 'System default' }, ...printers].map(p => ({ label: p.displayName, type: 'radio', checked: (settings.ticketPrinter || '') === p.name, click: () => save({ ticketPrinter: p.name }) })) },
      { type: 'separator' },
      { label: 'Print Test Badge', click: () => printBadge({ name: 'Alex Example', table: '12' }) },
    ] },
    { role: 'windowMenu' },
  ]));
}

function createWindow() {
  main = new BrowserWindow({ width: 1280, height: 820, minWidth: 420, minHeight: 600, backgroundColor: '#07070b', webPreferences: { preload, spellcheck: false } });
  main.webContents.setWindowOpenHandler(({ url }) => {
    // PlanIt's own pages open in the app, where you are still signed in.
    if (ours(url) && !doorPin) return { action: 'allow', overrideBrowserWindowOptions: { webPreferences: { preload, spellcheck: false } } };
    if (/^(https:|mailto:)/.test(url) && !doorPin) shell.openExternal(url);
    return { action: 'deny' };
  });
  // Kitchen screen and wait board go full screen on a second display, if there is one.
  main.webContents.on('did-create-window', (win, { url }) => {
    if (!/\/(kitchen|wait)$/.test(url)) return;
    const here = screen.getDisplayMatching(main.getBounds());
    const other = screen.getAllDisplays().find(d => d.id !== here.id);
    if (!other) return;
    win.setBounds(other.bounds);
    win.setSimpleFullScreen(true);
  });
  main.webContents.on('will-navigate', (e, url) => {
    if (!ours(url)) { e.preventDefault(); if (url.startsWith('https:') && !doorPin) shell.openExternal(url); }
  });
  main.on('close', e => { if (doorPin) e.preventDefault(); });
  main.on('closed', () => welcome?.close());
  main.webContents.once('did-finish-load', async () => { printers = await main.webContents.getPrintersAsync(); buildMenu(); });
  // A sleeping server can take a while to answer: show that instead of a blank window.
  main.webContents.on('did-fail-load', (e, code, reason, url, isMainFrame) => {
    if (isMainFrame && code !== -3) main.loadURL(screenPage(`<p>PlanIt could not load. Check your connection.</p><a href="${HOME}">Try again</a>`));
  });
  main.loadURL(screenPage('<p>Opening PlanIt…</p>')).then(() => main.loadURL(HOME)).catch(() => {});
}

app.on('before-quit', e => { if (doorPin) e.preventDefault(); });
app.whenReady().then(() => {
  try { Object.assign(settings, JSON.parse(fs.readFileSync(file(), 'utf8'))); } catch { /* first run */ }
  // Camera and microphone (QR scanner, walkie-talkie) for PlanIt only
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) =>
    done(ours(wc.getURL()) && ['media', 'notifications', 'clipboard-sanitized-write', 'geolocation'].includes(permission)));
  buildMenu();
  createWindow();
  const update = () => updater.check({ locked: () => !!doorPin });
  setTimeout(update, 10_000);
  setInterval(update, 60 * 60 * 1000);
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
