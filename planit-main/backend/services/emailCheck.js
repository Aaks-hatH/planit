'use strict';
// Checks an address without sending mail. Cannot prove the person owns it.
const dns = require('dns').promises;
const RESERVED = /(^|\.)(example\.(com|org|net)|test|invalid|localhost|example)$/;
const DISPOSABLE = new Set(['mailinator.com','guerrillamail.com','10minutemail.com','tempmail.com','temp-mail.org','yopmail.com','trashmail.com','sharklasers.com','getnada.com','dispostable.com','maildrop.cc','throwawaymail.com']);
const NONE = ['ENOTFOUND', 'ENODATA'];
const wait = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 3000).unref())]);

async function emailProblem(email) {
  const domain = String(email).trim().toLowerCase().split('@')[1];
  if (!domain || !domain.includes('.')) return 'Enter a valid email address.';
  if (RESERVED.test(domain) || DISPOSABLE.has(domain)) return 'Use a permanent email address.';
  try { if ((await wait(dns.resolveMx(domain))).some(r => r.exchange && r.exchange !== '.')) return null; }
  catch (e) { if (!NONE.includes(e.code)) return null; } // DNS trouble must not block real people
  try { await wait(dns.resolve4(domain)); return null; }
  catch (e) { return NONE.includes(e.code) ? 'That email domain cannot receive mail. Check the spelling.' : null; }
}
module.exports = { emailProblem };
