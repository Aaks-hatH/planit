// Self-update. The app is ad-hoc signed, so Electron's built-in updater (which needs an
// Apple Developer ID) cannot be used. This downloads the newest DMG from GitHub Releases,
// checks its SHA-256, and swaps the app bundle.
const { app, dialog, net } = require('electron');
// original-fs: Electron's own fs treats app.asar as a folder, which breaks deleting or replacing an app bundle.
const fs = require('original-fs');
const path = require('path');
const crypto = require('crypto');
const run = require('util').promisify(require('child_process').execFile);

const repo = require('./package.json').planitRepo; // set by the GitHub workflow
const bundle = path.resolve(process.execPath, '../../..');
const staged = path.join(path.dirname(bundle), '.PlanIt-update.app');
let busy = false, ready = null;

const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;

// Replaces what is inside PlanIt.app rather than the app itself, so the Dock icon keeps pointing at it.
// If macOS does not allow that, falls back to swapping the whole app.
function swap(from, to, old) {
  fs.rmSync(old, { recursive: true, force: true });
  fs.renameSync(to, old);
  try { fs.renameSync(from, to); } catch (e) { fs.renameSync(old, to); throw e; }
}
function install() {
  if (!fs.existsSync(path.join(staged, 'Contents/MacOS/PlanIt'))) { ready = null; throw new Error('The downloaded update is incomplete'); }
  try {
    swap(path.join(staged, 'Contents'), path.join(bundle, 'Contents'), path.join(bundle, 'Contents.old'));
  } catch (e) {
    console.error('Could not replace contents, swapping the whole app', e);
    swap(staged, bundle, bundle + '.old');
  }
  app.relaunch();
  app.quit();
}
// Runs at the next launch: the previous version is only removed once the new one has started.
function cleanup() {
  if (!app.isPackaged) return;
  for (const old of [path.join(bundle, 'Contents.old'), bundle + '.old', staged]) {
    try { fs.rmSync(old, { recursive: true, force: true }); } catch (e) { console.error('Could not remove', old, e); }
  }
}

async function download() {
  const res = await net.fetch(`https://api.github.com/repos/${repo}/releases/latest`);
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const release = await res.json();
  const version = release.tag_name.replace(/^v/, '');
  if (!newer(version, app.getVersion())) return null;
  const asset = release.assets.find(a => a.name === 'PlanIt.dmg');
  if (!asset?.digest?.startsWith('sha256:')) throw new Error('Release has no checksummed PlanIt.dmg');

  const dir = fs.mkdtempSync(path.join(app.getPath('temp'), 'planit-'));
  const dmg = path.join(dir, 'PlanIt.dmg'), mount = path.join(dir, 'mount');
  try {
    const file = await net.fetch(asset.browser_download_url);
    if (!file.ok) throw new Error(`Download failed (${file.status})`);
    const data = Buffer.from(await file.arrayBuffer());
    if ('sha256:' + crypto.createHash('sha256').update(data).digest('hex') !== asset.digest) throw new Error('Download was damaged');
    fs.writeFileSync(dmg, data);
    await run('hdiutil', ['attach', dmg, '-nobrowse', '-readonly', '-mountpoint', mount]);
    try {
      fs.rmSync(staged, { recursive: true, force: true });
      await run('ditto', [path.join(mount, 'PlanIt.app'), staged]);
    } finally { await run('hdiutil', ['detach', mount]); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return version;
}

// manual: the person picked "Check for Updates", so always answer them.
async function check({ manual = false, locked = () => false } = {}) {
  const say = message => manual && dialog.showMessageBox({ message });
  if (!app.isPackaged || !repo) return say('Updates are only available in the released app.');
  if (!bundle.startsWith('/Applications/')) return say('Move PlanIt into Applications to get updates.');
  if (busy || locked()) return;
  busy = true;
  try {
    ready = ready || await download();
    if (!ready) return say('PlanIt is up to date.');
    if (locked()) return; // never interrupt door mode; asked again at the next check
    const { response } = await dialog.showMessageBox({
      message: `PlanIt ${ready} is ready`,
      detail: 'Restart to finish updating. macOS may ask for camera and microphone access again.',
      buttons: ['Restart now', 'Later'], defaultId: 1, cancelId: 1,
    });
    if (response === 0 && !locked()) {
      try { install(); } catch (e) {
        console.error('Install failed', e);
        dialog.showMessageBox({ type: 'warning', message: 'The update could not be installed', detail: `${e.message}. PlanIt has not changed. You can download it again from the website.` });
      }
    }
  } catch (e) {
    console.error('Update failed', e);
    say(`Could not update: ${e.message}`);
  } finally { busy = false; }
}

module.exports = { check, cleanup };
