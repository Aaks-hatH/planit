// Guest PINs are encrypted in the database but stay readable to organizers. (Finding 32)
// The key comes from the deployment's existing main key, so there is nothing to configure.
const crypto = require('crypto');
const key = () => crypto.createHash('sha256').update('guest-pin:').update(require('../keys').secrets.db).digest();

function encryptPin(value) {
  const v = String(value ?? '').trim();
  if (!v || v.startsWith('enc:')) return v;
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(v, 'utf8'), c.final()]);
  return 'enc:' + Buffer.concat([iv, c.getAuthTag(), data]).toString('base64');
}
function decryptPin(value) {
  if (typeof value !== 'string' || !value.startsWith('enc:')) return value;
  try {
    const b = Buffer.from(value.slice(4), 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch {
    return value; // unreadable (main key changed): no typed PIN matches, and the organizer can set a new one
  }
}
module.exports = { encryptPin, decryptPin };
