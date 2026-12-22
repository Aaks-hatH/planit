const { app, BrowserWindow, Menu, shell, session, screen, ipcMain, powerSaveBlocker, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const HOME = 'https://planitapp.onrender.com';
const ours = url => { try { return new URL(url).origin === HOME; } catch { return false; } };
const preload = path.join(__dirname, 'preload.js');
const page = html => 'data:text/html;charset=utf-8,' + encodeURIComponent('<meta charset="utf-8">' + html);
const SIZES = { '4 × 3 in badge': [101600, 76200], '4 × 2.25 in label': [101600, 57150] };

let main, welcome, pinWin, tour, doorPin = null, blocker = null, printers = [];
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
  if (pin) tour?.close();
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

// ── First-launch tutorial ──
const STEPS = [
  ['Welcome to PlanIt for Mac', 'Sign in as you normally would, open your event and go to its door check-in page. The front desk tools are in the <b>Front Desk</b> menu at the top of your screen.'],
  ['Guest welcome screen', 'Connect a TV or monitor as a second display (not mirrored). Guests see their name and table when you check them in on this Mac.<br><kbd>⌘ ⇧ W</kbd>', 'welcome', 'Turn welcome screen on or off'],
  ['Door mode', 'Locks PlanIt full screen and keeps the display awake. Set a staff PIN; use the same shortcut and PIN to leave. If you forget it, hold the power button to shut down.<br><kbd>⌘ ⇧ D</kbd>', 'door', 'Start door mode'],
  ['Name badges', 'In the Front Desk menu, pick your <b>Printer</b> and <b>Badge Size</b>, print a test, then tick <b>Print Badge at Check-in</b>.', 'badge', 'Print a test badge'],
  ['You are ready', 'Do one test check-in before guests arrive. Reopen this any time from <b>Front Desk → Show Tutorial</b>.'],
];
const TOUR = `<style>:root{color-scheme:light dark}body{font:15px/1.5 -apple-system,sans-serif;margin:0;padding:28px;height:100vh;box-sizing:border-box;display:flex;flex-direction:column}
h1{font-size:24px;margin:0 0 10px}main{flex:1}button{font:inherit;padding:6px 14px}kbd{display:inline-block;margin-top:10px;font-weight:600}nav{display:flex;justify-content:space-between;align-items:center}</style>
<main><h1 id="h"></h1><p id="p"></p><button id="t"></button></main><nav><button id="b">Back</button><span id="c"></span><button id="n"></button></nav>
<script>const S=${JSON.stringify(STEPS)};let i=0;function draw(){const [title,text,action,label]=S[i];h.textContent=title;p.innerHTML=text;t.hidden=!action;t.textContent=label||'';t.onclick=()=>planitMac.tour(action);
b.style.visibility=i?'visible':'hidden';c.textContent=(i+1)+' of '+S.length;n.textContent=i<S.length-1?'Next':'Done'}
b.onclick=()=>{i--;draw()};n.onclick=()=>{if(i<S.length-1){i++;draw()}else window.close()};draw()</script>`;

function showTour() {
  if (tour) return tour.focus();
  tour = new BrowserWindow({ parent: main, width: 460, height: 400, resizable: false, minimizable: false, fullscreenable: false, title: 'PlanIt tutorial', webPreferences: { preload } });
  tour.on('closed', () => { tour = null; });
  tour.loadURL(page(TOUR));
}

ipcMain.on('tour', (e, action) => {
  if (!tour || e.sender !== tour.webContents) return;
  if (action === 'welcome') toggleWelcome();
  if (action === 'badge') printBadge({ name: 'Alex Example', table: '12' });
  if (action === 'door') { tour.close(); askPin(); }
});

function buildMenu() {
  const door = { label: doorPin ? 'Leave Door Mode…' : 'Start Door Mode…', accelerator: 'Cmd+Shift+D', click: askPin };
  const screenItem = { label: 'Guest Welcome Screen', accelerator: 'Cmd+Shift+W', click: toggleWelcome };
  Menu.setApplicationMenu(Menu.buildFromTemplate(doorPin ? [{ label: 'PlanIt', submenu: [door] }, { role: 'editMenu' }] : [
    { role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' },
    { label: 'Front Desk', submenu: [
      { label: 'Show Tutorial', click: showTour }, { type: 'separator' },
      door, screenItem, { type: 'separator' },
      { label: 'Print Badge at Check-in', type: 'checkbox', checked: settings.print, click: i => save({ print: i.checked }) },
      { label: 'Printer', submenu: [{ name: '', displayName: 'System default' }, ...printers].map(p => ({ label: p.displayName, type: 'radio', checked: settings.printer === p.name, click: () => save({ printer: p.name }) })) },
      { label: 'Badge Size', submenu: Object.keys(SIZES).map(s => ({ label: s, type: 'radio', checked: settings.size === s, click: () => save({ size: s }) })) },
      { label: 'Print Test Badge', click: () => printBadge({ name: 'Alex Example', table: '12' }) },
    ] },
    { role: 'windowMenu' },
  ]));
}

function createWindow() {
  main = new BrowserWindow({ width: 1280, height: 820, minWidth: 420, minHeight: 600, backgroundColor: '#07070b', webPreferences: { preload } });
  main.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https:|mailto:)/.test(url) && !doorPin) shell.openExternal(url);
    return { action: 'deny' };
  });
  main.webContents.on('will-navigate', (e, url) => {
    if (!ours(url)) { e.preventDefault(); if (url.startsWith('https:') && !doorPin) shell.openExternal(url); }
  });
  main.on('close', e => { if (doorPin) e.preventDefault(); });
  main.on('closed', () => welcome?.close());
  main.webContents.once('did-finish-load', async () => { printers = await main.webContents.getPrintersAsync(); buildMenu(); });
  main.loadURL(HOME);
}

app.on('before-quit', e => { if (doorPin) e.preventDefault(); });
app.whenReady().then(() => {
  try { Object.assign(settings, JSON.parse(fs.readFileSync(file(), 'utf8'))); } catch { /* first run */ }
  // Camera and microphone (QR scanner, walkie-talkie) for PlanIt only
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) =>
    done(ours(wc.getURL()) && ['media', 'notifications', 'clipboard-sanitized-write', 'geolocation'].includes(permission)));
  buildMenu();
  createWindow();
  if (!settings.toured) { showTour(); save({ toured: true }); }
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
