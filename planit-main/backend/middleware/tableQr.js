const crypto = require('crypto');
const { secrets } = require('../keys'); // derived from the existing main key: nothing to configure

// Per-table QR key. (Finding 12)
const tableKey = (eventId, tableId) => crypto.createHmac('sha256', secrets.db)
  .update(`table:${eventId}:${tableId}`).digest('base64url').slice(0, 22);

function requireTableQr(req, res, next) {
  const a = Buffer.from(String(req.query.k || '')), b = Buffer.from(tableKey(req.params.eventId, req.params.tableId));
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  return res.status(401).json({ error: 'Please scan the QR code on your table again.' });
}
module.exports = { tableKey, requireTableQr };
