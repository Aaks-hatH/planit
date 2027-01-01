'use strict';
// AES-256-GCM (gzip first) for data that must be unreadable in a database dump.
// The key comes from the deployment's main key, which is never stored in MongoDB.
const crypto = require('crypto');
const zlib = require('zlib');

const key = () => crypto.createHash('sha256').update('planit-secure-store:').update(require('../keys').secrets.db).digest();

// `purpose` is authenticated too, so one record's ciphertext cannot be swapped in for another's.
function seal(purpose, value) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv).setAAD(Buffer.from(purpose));
  const data = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(value))), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]);
}
function open(purpose, blob) {
  const b = Buffer.isBuffer(blob) ? blob : Buffer.from(blob.buffer); // .lean() returns a BSON Binary
  const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(purpose));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString('utf8'));
}
module.exports = { seal, open };
