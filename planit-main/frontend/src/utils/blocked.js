// Remembers the current block so the /429 page survives refreshes and knows its reference.
const KEY = 'planit_block';

export function readBlock() {
  try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
}

export function showBlockedPage(data, requestUrl = '') {
  // A full-page takeover would strand door staff mid check-in. They get the normal error.
  if (/\/(checkin|verify-scan|verify-pin)\//.test(requestUrl)) return;

  const now = Date.now();
  const block = {
    blockedAt: now,
    retryAfter: data.retryAfter ?? null,
    unblocksAt: data.retryAfter ? now + data.retryAfter * 1000 : null,
    reason: data.reason,
    ref: data.ref,
    returnTo: window.location.pathname === '/429' ? null : window.location.pathname + window.location.search,
  };
  const old = readBlock();
  // Same block seen again: keep the original start time and return address.
  if (old?.ref === block.ref && (old.unblocksAt === null || old.unblocksAt > now)) {
    block.blockedAt = old.blockedAt;
    block.returnTo = old.returnTo || block.returnTo;
  }
  try { sessionStorage.setItem(KEY, JSON.stringify(block)); } catch { /* page still works from the event */ }
  if (window.location.pathname !== '/429') window.dispatchEvent(new CustomEvent('planit:blocked', { detail: block }));
}
