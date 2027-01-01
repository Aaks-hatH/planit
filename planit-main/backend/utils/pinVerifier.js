// One-way PIN check data for the offline door scanner. The PIN itself never leaves the server.
// This slows guessing down; a 4-6 digit PIN can still be brute-forced by someone who copies the data.
// Must match derivePinVerifier() in frontend/src/services/offlineCheckin.js.
const crypto = require('crypto');
const { promisify } = require('util');
const pbkdf2 = promisify(crypto.pbkdf2);

const ITERATIONS = 30000;
const cache = new Map(); // avoids re-deriving every guest each time the list is refreshed

async function derive(eventId, code, pin) {
  const salt = `planit-pin:${eventId}:${String(code).toUpperCase().trim()}`;
  const value = String(pin).trim();
  const id = crypto.createHash('sha256').update(JSON.stringify([salt, value])).digest('base64');
  let out = cache.get(id);
  if (!out) {
    out = (await pbkdf2(value, salt, ITERATIONS, 32, 'sha256')).toString('hex');
    if (cache.size >= 50000) cache.clear();
    cache.set(id, out);
  }
  return out;
}

// Small batches so a big guest list doesn't occupy every crypto worker thread.
async function addPinVerifiers(eventId, snapshot, invites) {
  for (let i = 0; i < invites.length; i += 3) {
    await Promise.all(invites.slice(i, i + 3).map(async (inv, j) => {
      const pin = String(inv.securityPin || '').trim();
      // An "enc:" value means the PIN could not be decrypted, so there is nothing valid to derive.
      if (pin && !pin.startsWith('enc:')) snapshot[i + j].pinVerifier = await derive(eventId, inv.inviteCode, pin);
    }));
  }
  return snapshot;
}
module.exports = { derive, addPinVerifiers };
