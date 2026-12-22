const { app, BrowserWindow, Menu, shell, session, screen, ipcMain, powerSaveBlocker, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const updater = require('./updater');
const HOME = 'https://planitapp.onrender.com';
const ours = url => { try { return new URL(url).origin === HOME; } catch { return false; } };
const preload = path.join(__dirname, 'preload.js');
const page = html => 'data:text/html;charset=utf-8,' + encodeURIComponent('<meta charset="utf-8">' + html);
const screenPage = body => page(`<style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#07070b;color:#fff;font:16px -apple-system,sans-serif}a{color:#34d399}</style><div>${body}</div>`);
const prefs = { preload, spellcheck: false, backgroundThrottling: false }; // the kitchen screen must keep polling when covered
const SIZES = { '4 × 3 in badge': [101600, 76200], '4 × 2.25 in label': [101600, 57150] };

let main, welcome, pinWin, doorPin = null, blocker = null, printers = [];
let settings = { print: false, printer: '', size: '4 × 3 in badge', tickets: false, ticketPrinter: '', tested: {} };
let jobs = [], badgeError = null, kitchenAt = {}, lockPath = null, pendingLock = null;
const jobsFile = () => path.join(app.getPath('userData'), 'tickets.json');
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

// ── Printing ──
// "ok" means macOS accepted the job. It does not prove paper came out, so the website also asks the person.
let queue = Promise.resolve();
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const listPrinters = async () => {
  if (main && !main.isDestroyed()) printers = await main.webContents.getPrintersAsync().catch(() => printers);
  return printers;
};
function print(html, device, size) {
  const run = async () => {
    const found = await listPrinters();
    if (!found.length) return { ok: false, reason: 'No printer is set up on this Mac' };
    if (device && !found.some(p => p.name === device)) return { ok: false, reason: 'The chosen printer was not found' };
    const win = new BrowserWindow({ show: false, width: 302, height: 400, useContentSize: true });
    let timer;
    try {
      await win.loadURL(page(html));
      // Receipt rolls have no fixed length, so measure the ticket (1 px = 264.6 microns).
      const pageSize = size || { width: 80000, height: Math.ceil((await win.webContents.executeJavaScript('document.body.scrollHeight') + 40) * 264.6) };
      return await new Promise(resolve => {
        timer = setTimeout(() => resolve({ ok: false, reason: 'The printer did not answer' }), 30_000);
        win.webContents.print({ silent: true, deviceName: device, pageSize, margins: { marginType: 'none' } },
          (ok, reason) => resolve({ ok, reason: ok ? '' : reason || 'Printing failed' }));
      });
    } catch (e) {
      return { ok: false, reason: e.message };
    } finally { clearTimeout(timer); if (!win.isDestroyed()) win.destroy(); }
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}
// Not a blocking error box: that would freeze the app, and all printing, until someone clicked it.
const warn = (message, detail) => { shell.beep(); dialog.showMessageBox({ type: 'warning', message, detail }); };

async function printBadge(g) {
  const [width, height] = SIZES[settings.size] || Object.values(SIZES)[0];
  const result = await print(`<style>@page{margin:0}body{margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;font-family:-apple-system,sans-serif;overflow:hidden}
h1{font-size:32px;margin:0 12px;overflow-wrap:anywhere}p{font-size:18px;margin:8px}</style><h1>${esc(g.name)}</h1>${g.table ? `<p>Table ${esc(g.table)}</p>` : ''}`, settings.printer, { width, height });
  if (!result.ok) { badgeError = { name: g.name, table: g.table || '', reason: result.reason }; warn('Badge did not print', `${g.name}: ${result.reason}`); }
  return result;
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
  if (doorPin) {
    lockPath = null;
    setDoor(null);
    save({ tested: { ...settings.tested, door: { at: Date.now(), how: 'You unlocked it with your PIN' } } });
  } else {
    const now = new URL(main.webContents.getURL()).pathname;
    lockPath = pendingLock || (/\/checkin\/?$/.test(now) ? now : null);
    setDoor(value);
    if (lockPath) main.loadURL(HOME + lockPath);
  }
  pinWin.close();
});

// Door mode stays on check-in (and its staff sign-in), not just full screen.
function guardDoor(url) {
  if (!doorPin || !lockPath || !ours(url)) return;
  const base = lockPath.replace(/\/checkin\/?$/, '');
  if (![`${base}/checkin`, `${base}/login`].includes(new URL(url).pathname.replace(/\/$/, ''))) main.loadURL(HOME + lockPath);
}

ipcMain.on('checked-in', (e, g) => {
  if (e.sender !== main.webContents || !ours(e.sender.getURL()) || !g?.name) return;
  const guest = { name: String(g.name).slice(0, 80), table: String(g.table || '').slice(0, 30) };
  welcome?.webContents.executeJavaScript(`show(${JSON.stringify(guest)})`).catch(() => {});
  if (settings.print) printBadge(guest);
});

// ── Kitchen tickets ──
// Every order gets a saved record, so none is lost silently: printing, sent, failed, off (not printed) or done.
const storeJobs = () => {
  jobs = jobs.slice(-500);
  try { fs.writeFileSync(jobsFile(), JSON.stringify(jobs)); } catch (e) { console.error('Could not save tickets', e); }
};
const ticketHtml = j => `<style>@page{margin:0}body{margin:0;padding:8px;font:14px -apple-system,sans-serif;overflow-wrap:anywhere}h1,h2{margin:4px 0}.a{border:3px solid #000;padding:6px;margin:8px 0;font-size:17px;font-weight:800}.t{font-size:24px;font-weight:800;text-align:center}</style>
${j.test ? '<div class="t">TEST. DO NOT COOK.</div>' : ''}<h1>Table ${esc(j.table)}</h1><h2>${esc(j.qty)} × ${esc(j.item)}</h2>
${j.diet.length ? `<div class="a">ALLERGY / DIETARY: ${esc(j.diet.join(', '))}</div>` : ''}${j.notes.map(n => `<p><b>${esc(n)}</b></p>`).join('')}
<p>${new Date().toLocaleTimeString()}${j.again ? ' (reprint)' : ''}</p><p>Check allergies with the server. Do not rely on this ticket alone.</p>`;

async function printJob(j) {
  j.status = 'printing'; storeJobs();
  const { ok, reason } = await print(ticketHtml(j), settings.ticketPrinter);
  Object.assign(j, { status: ok ? 'sent' : 'failed', reason });
  storeJobs();
  if (!ok) warn('Kitchen ticket did not print. Tell the kitchen now.', `Table ${j.table}, ${j.qty} × ${j.item}${j.diet.length ? `\nALLERGY / DIETARY: ${j.diet.join(', ')}` : ''}\n${reason}`);
  return { ok, reason };
}

ipcMain.on('kitchen', (e, id, tickets) => {
  if (!ours(e.sender.getURL()) || !Array.isArray(tickets)) return;
  kitchenAt[id] = Date.now();
  const active = new Set();
  for (const t of tickets) for (const o of t.orders || []) {
    const key = `${id}:${o.id}`;
    active.add(key);
    if (o.status === 'ready' || jobs.some(j => j.key === key)) continue;
    const j = {
      key, eventId: String(id), table: t.tableLabel, item: o.itemName, qty: o.qty || 1,
      diet: [...new Set([...(t.guestDietary || []), ...(o.dietary || [])])],
      notes: [t.guestDietaryNotes, o.specialRequest].filter(Boolean), status: 'off', at: Date.now(),
    };
    jobs.push(j);
    if (settings.tickets) printJob(j); else storeJobs();
  }
  // Delivered or cancelled orders no longer need a warning.
  let changed = false;
  for (const j of jobs) if (j.eventId === String(id) && ['off', 'failed'].includes(j.status) && !active.has(j.key)) { j.status = 'done'; changed = true; }
  if (changed) storeJobs();
});

// ── Setup from inside the page ──
const trusted = e => !!e.senderFrame && ours(e.senderFrame.url);
ipcMain.handle('setup:get', async e => {
  if (!trusted(e)) return null;
  const { print: badges, printer, size, tickets, ticketPrinter, tested } = settings;
  return {
    version: app.getVersion(), print: badges, printer, size, tickets: !!tickets, ticketPrinter: ticketPrinter || '', tested: tested || {},
    sizes: Object.keys(SIZES), printers: (await listPrinters()).map(p => ({ name: p.name, label: p.displayName || p.name })),
    displays: screen.getAllDisplays().length, welcome: !!welcome, door: !!doorPin, kitchenAt, jobs: jobs.slice(-60), badgeError,
    screens: BrowserWindow.getAllWindows().map(w => w.webContents.getURL()).filter(ours).map(u => new URL(u).pathname),
  };
});
ipcMain.handle('setup:run', async (e, action, arg) => {
  if (!trusted(e)) return { ok: false };
  if (action === 'reprint' || action === 'told') {
    const j = jobs.find(x => x.key === arg);
    if (!j) return { ok: false, reason: 'That ticket is no longer saved' };
    if (action === 'told') { j.status = 'done'; storeJobs(); return { ok: true }; }
    j.again = true;
    return printJob(j);
  }
  if (action === 'retryBadge' && badgeError) { const g = badgeError; badgeError = null; return printBadge(g); }
  if (action === 'clearBadge') { badgeError = null; return { ok: true }; }
  // While locked, only recording a test or switching printing on is allowed.
  const safe = action === 'confirm' || (action === 'set' && Object.values(arg || {}).every(v => v === true));
  if (doorPin && !safe) return { ok: false, reason: 'Leave door mode first' };
  if (action === 'set') {
    const patch = {};
    for (const k of ['print', 'tickets']) if (typeof arg?.[k] === 'boolean') patch[k] = arg[k];
    for (const k of ['printer', 'ticketPrinter']) if (typeof arg?.[k] === 'string') patch[k] = arg[k];
    if (SIZES[arg?.size]) patch.size = arg.size;
    save(patch);
  }
  if (action === 'confirm' && typeof arg?.key === 'string') {
    const tested = { ...settings.tested };
    if (arg.ok) tested[arg.key] = { at: Date.now(), how: arg.how === 'app' ? 'PlanIt checked' : 'You confirmed', sig: String(arg.sig || '') };
    else delete tested[arg.key];
    save({ tested });
  }
  if (action === 'testBadge') return printBadge({ name: 'Alex Example', table: '12' });
  if (action === 'testTicket') return print(ticketHtml({ test: true, table: '12', qty: 1, item: 'Sample dish', diet: ['PEANUT ALLERGY (sample)'], notes: ['Sample note: sauce on the side'] }), settings.ticketPrinter);
  if (action === 'welcome') toggleWelcome();
  if (action === 'welcomeTest') {
    if (!welcome) { toggleWelcome(); await new Promise(r => welcome.webContents.once('did-finish-load', r)); }
    await welcome.webContents.executeJavaScript(`show({name:'Alex Example',table:'12'})`);
  }
  if (action === 'door') {
    pendingLock = /^\/(e|event)\/[\w-]+\/checkin$/.test(arg) ? arg : null;
    askPin();
  }
  return { ok: true };
});

ipcMain.on('tour', (e, action) => {
  if (e.sender !== main.webContents || !ours(e.sender.getURL()) || doorPin) return;
  if (action === 'welcome') toggleWelcome();
  if (action === 'badge') printBadge({ name: 'Alex Example', table: '12' });
  if (action === 'door') askPin();
});
const showGuide = () => main.webContents.executeJavaScript("window.dispatchEvent(new Event('planit-guide'))").catch(() => {});

function buildMenu() {
  const door = { label: doorPin ? 'Leave Door Mode…' : 'Start Door Mode…', accelerator: 'Cmd+Shift+D', click: () => { pendingLock = null; askPin(); } };
  const screenItem = { label: 'Guest Welcome Screen', accelerator: 'Cmd+Shift+W', click: toggleWelcome };
  Menu.setApplicationMenu(Menu.buildFromTemplate(doorPin ? [{ label: 'PlanIt', submenu: [door] }, { role: 'editMenu' }] : [
    { label: 'PlanIt', submenu: [
      { role: 'about' }, { label: 'Check for Updates…', click: () => updater.check({ manual: true, locked: () => !!doorPin }) },
      { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' },
    ] }, { role: 'editMenu' }, { role: 'viewMenu' },
    { label: 'Front Desk', submenu: [
      { label: 'Get Ready for Your Event', click: showGuide }, { type: 'separator' },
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
  main = new BrowserWindow({ width: 1280, height: 820, minWidth: 420, minHeight: 600, backgroundColor: '#07070b', webPreferences: prefs });
  main.webContents.setWindowOpenHandler(({ url }) => {
    // PlanIt's own pages open in the app, where you are still signed in.
    if (ours(url) && !doorPin) return { action: 'allow', overrideBrowserWindowOptions: { webPreferences: prefs } };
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
  main.webContents.on('did-navigate-in-page', (e, url) => guardDoor(url));
  main.webContents.on('did-navigate', (e, url) => guardDoor(url));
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
  try { jobs = JSON.parse(fs.readFileSync(jobsFile(), 'utf8')); } catch { /* none yet */ }
  for (const j of jobs) if (j.status === 'printing') Object.assign(j, { status: 'failed', reason: 'PlanIt closed before this finished printing' });
  updater.cleanup();
  app.on('browser-window-focus', () => listPrinters().then(buildMenu));
  // Camera and microphone (QR scanner, walkie-talkie) for PlanIt only
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) =>
    done(ours(wc.getURL()) && ['media', 'notifications', 'clipboard-sanitized-write', 'geolocation'].includes(permission)));
  buildMenu();
  createWindow();
  // Never offer a restart on its own while a working screen is open.
  const busy = () => !!doorPin || BrowserWindow.getAllWindows().some(w => /\/(checkin|floor|server|kitchen)\/?$/.test(w.webContents.getURL()));
  const update = () => updater.check({ locked: busy });
  setTimeout(update, 10_000);
  setInterval(update, 60 * 60 * 1000);
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
