'use strict';
// True only for a request that passes the real admin check (signature, role,
// revocation). Header token only: cookies and query strings are not accepted,
// so another website cannot make an admin's browser use the bypass.
const { verifyAdmin } = require('../middleware/auth');

async function isAdminRequest(req) {
  const authorization = req.headers?.authorization;
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) return false;
  try {
    return await new Promise(resolve => {
      const no = () => resolve(false);
      const probe = { method: 'GET', path: '/', headers: { authorization }, cookies: {}, query: {} };
      // Demo logins never skip the bot and ban checks.
      Promise.resolve(verifyAdmin(probe, { status: () => ({ json: no }) },
        err => resolve(!err && !probe.admin?.isDemo))).catch(no);
    });
  } catch { return false; }
}
module.exports = { isAdminRequest };
