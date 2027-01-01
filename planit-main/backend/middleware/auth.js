'use strict';

const jwt   = require('jsonwebtoken');
const mongoose = require('mongoose');
const Event = require('../models/Event');
// JWT secret is derived from the license key — not read from JWT_SECRET env var.
// This means the app silently fails all auth if the wrong key is present.
const { secrets } = require('../keys');
// Redis for session revocation checks (brute-force lockout keys also live here)
const redis = require('../services/redisClient');
const { isSuperAdmin, hasPerm } = require('../utils/permissions');

// ─── Fresh employee access ────────────────────────────────────────────────────
// A JWT carries a snapshot of the employee's role + permissions from the moment they signed in. If a
// super admin later changes that person's role, flips a flag, suspends or deletes them, the old
// snapshot must not keep working for up to 24h. verifyAdmin therefore re-reads role / permissions /
// status from the database (cached for a few seconds per process) and overrides the token's copy.
// Fails open to the token snapshot if the database is unreachable, same policy as the Redis check.
const accessCache = new Map(); // employeeId -> { ts, data }
const ACCESS_TTL  = 10 * 1000;

async function loadEmployeeAccess(employeeId) {
  const id = String(employeeId);
  const hit = accessCache.get(id);
  if (hit && (Date.now() - hit.ts) < ACCESS_TTL) return hit.data;
  if (!mongoose.isValidObjectId(id)) return { missing: true };
  const Employee = require('../models/Employee');
  const emp = await Employee.findById(id).select('role permissions status isDemo name email').lean();
  const data = emp
    ? { role: emp.role, permissions: emp.permissions || {}, status: emp.status, isDemo: !!emp.isDemo, name: emp.name, email: emp.email }
    : { missing: true };
  accessCache.set(id, { ts: Date.now(), data });
  return data;
}
function invalidateEmployeeAccess(employeeId) { accessCache.delete(String(employeeId)); }
setInterval(() => {
  const cutoff = Date.now() - ACCESS_TTL;
  for (const [k, v] of accessCache) if (v.ts < cutoff) accessCache.delete(k);
}, 60 * 1000).unref();

// ─── Session revocation key helpers ───────────────────────────────────────────
// When an employee is suspended or deleted, their employee-level revocation key
// is set in Redis with a 25-hour TTL (24h token max-age + 1h buffer).
// verifyAdmin checks this key and rejects tokens issued before the revocation.
//
// Key format:  revoked:emp:{employeeId}  →  unix-ms timestamp of revocation
// Any token whose iat (issued-at) is earlier than that timestamp is invalid.
const REVOCATION_KEY = (empId) => `revoked:emp:${empId}`;
const REVOCATION_TTL = 25 * 60 * 60; // 25 hours

// Exported so admin.js can call them on suspend/delete/force-reset
async function revokeEmployeeSessions(employeeId) {
  try {
    await redis.set(REVOCATION_KEY(employeeId), Date.now().toString(), REVOCATION_TTL);
  } catch (e) {
    console.error('[auth] revokeEmployeeSessions failed (non-fatal):', e.message);
  }
}

async function clearEmployeeRevocation(employeeId) {
  try {
    await redis.del(REVOCATION_KEY(employeeId));
  } catch (e) {
    console.error('[auth] clearEmployeeRevocation failed (non-fatal):', e.message);
  }
}

// ─── Event cache ──────────────────────────────────────────────────────────────
//
// WHY: Auth middleware calls Event.findById on every single protected request.
// There are 62 routes that use verifyEventAccess or verifyOrganizer, meaning
// every user action fires at least 2 DB queries (auth + route handler).
//
// With multiple backend instances all sharing the same MongoDB, this multiplies
// fast. A 30-second TTL cache here cuts DB load by ~90% with zero risk — event
// data (title, password flag, participants) changes rarely and a 30s stale read
// is harmless.
//
// The cache is per-process (in-memory). Each backend instance has its own cache,
// which is fine — we don't need cross-instance consistency here.
//
const eventCache  = new Map();
const CACHE_TTL   = 30 * 1000; // 30 seconds

async function getCachedEvent(eventId) {
  const cached = eventCache.get(eventId);
  if (cached && (Date.now() - cached.ts) < CACHE_TTL) {
    return cached.event;
  }
  // A non-ObjectId (e.g. "detect-timezone" hitting a /:eventId route) used to throw a
  // Mongoose CastError -> 500. Treat it as "no such event" so callers return 404.
  if (!mongoose.isValidObjectId(eventId)) return null;
  const event = await Event.findById(eventId);
  if (event) {
    eventCache.set(eventId, { event, ts: Date.now() });
  }
  return event;
}

// Prune stale entries every 5 minutes to prevent unbounded memory growth
setInterval(() => {
  const cutoff = Date.now() - CACHE_TTL;
  for (const [key, val] of eventCache) {
    if (val.ts < cutoff) eventCache.delete(key);
  }
}, 5 * 60 * 1000).unref(); // .unref() so this timer doesn't keep the process alive

// ─────────────────────────────────────────────────────────────────────────────

// ─── Organizer session invalidation ───────────────────────────────────────────
// When an admin resets an organizer's account password (or the organizer sets a new one through a
// secure link) Event.credentialsResetAt is stamped. Any organizer token issued before that moment is
// dead, so a session that was open on a stolen/shared device cannot outlive the reset.
// Admin-minted tokens (isAdminAccess) are unaffected.
function isStaleOrganizerToken(event, decoded) {
  if (!event?.credentialsResetAt || !decoded || decoded.isAdminAccess === true) return false;
  if (decoded.role !== 'organizer') return false;
  return (decoded.iat || 0) < Math.floor(new Date(event.credentialsResetAt).getTime() / 1000);
}

function invalidateEventCache(eventId) { eventCache.delete(String(eventId)); }


// ─── Admin bypass for event routes ────────────────────────────────────────────
// Any valid, non-demo, non-restricted admin session (adminToken) — or an
// event-scoped admin token minted by POST /admin/events/:id/access — is treated
// as a full organizer of ANY event. This keeps admins from hitting 401/403 on
// RSVP, enterprise check-in, table-service and standard events.
//
// The synthetic req.eventAccess carries the event's real organizer username so
// the many inline "participants.some(p => p.username === ... && role==='organizer')"
// checks across the routes pass without being touched individually.
async function isEmployeeRevoked(decoded) {
  if (!(decoded.isEmployee && decoded.employeeId)) return false;
  try {
    const revokedAt = await redis.get(REVOCATION_KEY(decoded.employeeId));
    if (!revokedAt) return false;
    return ((decoded.iat || 0) * 1000) < parseInt(revokedAt, 10);
  } catch (_) {
    return false; // fail-open on Redis outage, same as verifyAdmin
  }
}

function collectTokens(req, eventId) {
  const list = [
    req.headers?.authorization?.split(' ')[1],
    req.headers?.['x-event-token'],
    req.cookies?.[`event_${eventId}`],
    req.cookies?.adminToken,
  ].filter(Boolean);
  return [...new Set(list)];
}

// The account must exist, be active and still hold edit rights, whatever role the token claims.
// Root admin (env login) tokens are not employee tokens.
async function employeeMayEdit(decoded) {
  if (!decoded.isEmployee) return true;
  if (!decoded.employeeId) return false;
  try {
    const acc = await loadEmployeeAccess(decoded.employeeId);
    return !acc.missing && acc.status === 'active' && !acc.isDemo
      && (acc.role === 'super_admin' || acc.permissions?.canEditEvents === true);
  } catch (_) { return decoded.role === 'super_admin' || decoded.permissions?.canEditEvents === true; }
}

async function resolveAdminEventAccess(req, event) {
  const eventId = event._id.toString();
  for (const token of collectTokens(req, eventId)) {
    let decoded;
    try { decoded = jwt.verify(token, secrets.jwt); } catch (_) { continue; }

    const isEventScopedAdmin = decoded.isAdminAccess === true;
    const isAdminSession = decoded.isAdmin === true && !decoded.restricted && !decoded.isDemo;
    if (!isEventScopedAdmin && !isAdminSession) continue;
    if (isEventScopedAdmin && String(decoded.eventId) !== eventId) continue;
    if (await isEmployeeRevoked(decoded)) continue;

    // Both kinds of admin token are edit-level power, so an employee is re-checked on every use.
    if (!(await employeeMayEdit(decoded))) continue;

    const organizer = (event.participants || []).find(p => p.role === 'organizer');
    return {
      eventId,
      username: organizer?.username || event.organizerName || 'ADMIN',
      role: 'organizer',
      isAdminAccess: true,
      canBypassPassword: true,
      adminName: decoded.name || decoded.email || decoded.username || 'admin',
    };
  }
  return null;
}

// Only real event sessions count. Typed tokens (approval_poll, override, table) are never sessions,
// and a session is valid for the one event it was issued for. (Findings 1, 4)
function isEventToken(decoded, eventId) {
  // Admin-minted tokens only count through resolveAdminEventAccess, so a rejected one cannot fall through.
  return !!decoded && !decoded.type && !decoded.isAdminAccess
    && ['organizer', 'participant', 'staff'].includes(decoded.role)
    && String(decoded.eventId) === String(eventId);
}

// A deleted staff member's token stops working at once. (Finding 15)
async function isActiveStaff(decoded) {
  return !!(await require('../models/EventParticipant').exists({ eventId: decoded.eventId, username: decoded.username, role: 'staff' }));
}

const isDemoted = (event, decoded) => decoded.role === 'organizer' && !decoded.isAdminAccess
  && (event.participants || []).some(p => p.username === decoded.username && p.role !== 'organizer');

// Why an event session has ended (password reset, demotion, removed staff), or null if it is still good.
const SESSION_ENDED = {
  reset: 'Your organizer session was ended because the account password was reset. Please log in again.',
  demoted: 'Your organizer access was removed. Please join the event again.',
  removed: 'This staff account was removed. Ask the organizer for access.',
};
async function sessionProblem(event, decoded) {
  if (isStaleOrganizerToken(event, decoded)) return 'reset';
  if (isDemoted(event, decoded)) return 'demoted';
  if (decoded.role === 'staff' && !(await isActiveStaff(decoded))) return 'removed';
  return null;
}

// Used by join_event and by every later socket action: access can end while the socket stays open.
async function canUseSocket(user, token, eventId) {
  if (!/^[a-f0-9]{24}$/i.test(String(eventId))) return false;
  const event = await Event.findById(eventId).select('participants organizerName credentialsResetAt settings.requireApproval').lean();
  if (!event) return false;
  if (user.isAdminAccess === true) {
    return !!(await resolveAdminEventAccess({ headers: { authorization: `Bearer ${token}` }, cookies: {} }, event));
  }
  if (!isEventToken(user, eventId) || await sessionProblem(event, user)) return false;
  return !(event.settings?.requireApproval && user.role === 'participant'
    && !(event.participants || []).some(p => p.username === user.username));
}

// Verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, secrets.jwt);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
};

// Verify event access (password protection)
const verifyEventAccess = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.body.eventId;

    if (!eventId || eventId === 'undefined' || eventId === 'null') {
      return res.status(400).json({ error: 'No event ID was provided in this request.' });
    }

    const event = await getCachedEvent(eventId); // ← was: Event.findById(eventId)

    if (!event) {
      return res.status(404).json({ error: 'This event does not exist or has been removed.' });
    }

    // Admins get through unconditionally (password, approval gate, wrong-event token…)
    const adminAccess = await resolveAdminEventAccess(req, event);
    if (adminAccess) {
      req.event = event;
      req.eventAccess = adminAccess;
      return next();
    }

    // Always try to decode the token for username/role info
    const anyToken = req.headers['authorization']?.split(' ')[1] ||
                     req.headers['x-event-token'] ||
                     req.cookies?.[`event_${eventId}`];
    if (anyToken) {
      try {
        const decoded = jwt.verify(anyToken, secrets.jwt);
        // A stale organizer token (credentials reset since it was issued) is treated as no token at all.
        if (isEventToken(decoded, event._id) && !(await sessionProblem(event, decoded))) req.eventAccess = decoded;
      } catch (_) { /* invalid or expired — still allow open events */ }
    }

    // Events with requireApproval must also enforce token auth, even if they are
    // not password-protected.  Without this, any unauthenticated HTTP request can
    // read messages, participants, files etc. — bypassing the approval gate entirely.
    const requiresAuth = event.isPasswordProtected || event.settings?.requireApproval;

    if (!requiresAuth) {
      req.event = event;
      return next();
    }

    const token = req.headers['x-event-token'] || req.cookies?.[`event_${eventId}`] ||
                  req.headers['authorization']?.split(' ')[1];

    if (!token) {
      if (event.settings?.requireApproval && !event.isPasswordProtected) {
        return res.status(403).json({
          error: 'Access to this event requires organizer approval.',
          requiresApproval: true
        });
      }
      return res.status(403).json({
        error: 'This event requires a password to access.',
        requiresPassword: true
      });
    }

    try {
      const decoded = jwt.verify(token, secrets.jwt);
      const problem = await sessionProblem(event, decoded);
      if (problem) {
        return res.status(403).json({
          error: SESSION_ENDED[problem],
          requiresPassword: true,
          sessionReset: problem === 'reset' || undefined,
        });
      }

      if (!isEventToken(decoded, eventId)) {
        if (event.settings?.requireApproval && !event.isPasswordProtected) {
          return res.status(403).json({
            error: 'Access to this event requires organizer approval.',
            requiresApproval: true
          });
        }
        return res.status(403).json({
          error: 'Your access token is not valid for this event.',
          requiresPassword: true
        });
      }

      req.event = event;
      req.eventAccess = decoded;
      next();
    } catch (error) {
      if (event.settings?.requireApproval && !event.isPasswordProtected) {
        return res.status(403).json({
          error: 'Access to this event requires organizer approval.',
          requiresApproval: true
        });
      }
      res.status(403).json({
        error: 'Your session for this event has expired. Please enter the password again.',
        requiresPassword: true
      });
    }
  } catch (error) {
    console.error('[PlanIt] verifyEventAccess error:', error?.message || error);
    res.status(500).json({ error: 'Something went wrong loading this event. Please try again.' });
  }
};

// Verify user is event organizer
const verifyOrganizer = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.body.eventId;

    // Guard: catch undefined/null before hitting the DB
    if (!eventId || eventId === 'undefined' || eventId === 'null') {
      return res.status(400).json({ error: 'No event ID was provided in this request. This is likely a frontend bug — please refresh and try again.' });
    }

    const event = await getCachedEvent(eventId); // ← was: Event.findById(eventId)

    if (!event) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const adminAccess = await resolveAdminEventAccess(req, event);
    if (adminAccess) {
      req.event = event;
      req.eventAccess = adminAccess;
      return next();
    }

    const token = req.headers.authorization?.split(' ')[1] ||
                  req.headers['x-event-token'] ||
                  req.cookies?.[`event_${eventId}`];

    if (!token) {
      return res.status(401).json({ error: 'You need to be logged in to do that. Please refresh and try again.' });
    }

    try {
      const decoded = jwt.verify(token, secrets.jwt);
      const username = decoded.username;

      if (!isEventToken(decoded, eventId)) {
        return res.status(403).json({ error: 'Only the event organizer can do that.' });
      }

      if (isStaleOrganizerToken(event, decoded)) {
        return res.status(401).json({
          error: 'Your organizer session was ended because the account password was reset. Please log in again.',
          sessionReset: true,
        });
      }

      const isOrganizerByJWT   = decoded.role === 'organizer';
      const participant        = event.participants.find(p => p.username === username);
      const isOrganizerByEvent = participant && participant.role === 'organizer';

      // SECURITY FIX: isOrganizerByName removed — it did not verify the JWT's
      // eventId matched the current event, allowing cross-event privilege escalation
      // (any organiser token for event A granted organiser access to event B, C, D…
      // as long as organizerName matched). isOrganizerByJWT + isOrganizerByEvent are
      // sufficient and do not have this flaw.

      // Enforce that the JWT was issued for THIS event (unless it's an admin override)
      const isAdminAccess = decoded.isAdminAccess === true;
      const tokenEventId  = decoded.eventId;
      const eventIdMatch  = isAdminAccess ||
                            tokenEventId === eventId ||
                            tokenEventId === eventId.toString();

      if (!eventIdMatch) {
        return res.status(403).json({ error: 'Only the event organizer can do that.' });
      }

      // The database decides. The token claim only counts for an organizer with no participant row. (Finding 17)
      const allowed = participant ? isOrganizerByEvent : isOrganizerByJWT && username === event.organizerName;
      if (!allowed) {
        return res.status(403).json({ error: 'Only the event organizer can do that.' });
      }

      req.event = event;
      req.eventAccess = decoded;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Your session has expired. Please refresh the page and log in again.' });
    }
  } catch (error) {
    console.error('[PlanIt] verifyOrganizer error:', error?.message || error);
    res.status(500).json({ error: 'Something went wrong checking your permissions. Please try again.' });
  }
};

// Verify admin access
// ─── IMPORTANT: now async — it checks Redis for session revocation. ───────────
// Suspended or deleted employees have a `revoked:emp:{id}` key in Redis.
// Any token issued BEFORE the revocation timestamp is rejected, even if the JWT
// signature is still valid. This closes the gap where a suspended employee's
// 24-hour token would otherwise continue to work until natural expiry.
const verifyAdmin = async (req, res, next) => {
  // req.query.token is accepted ONLY for SSE (EventSource) routes because the
  // browser EventSource API cannot send custom headers. On all other routes the
  // query param is ignored to prevent tokens appearing in server logs / Referer headers.
  const isSSE = req.headers.accept === 'text/event-stream';
  const token = req.headers.authorization?.split(' ')[1]
              || req.cookies.adminToken
              || (isSSE ? req.query.token : null);

  if (!token) {
    return res.status(401).json({ error: 'Admin login required.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secrets.jwt);
  } catch (error) {
    return res.status(401).json({ error: 'Admin session expired. Please log in again.' });
  }

  if (!decoded.isAdmin) {
    return res.status(403).json({ error: 'Your account does not have admin privileges.' });
  }

  // ── Restricted tokens (forcePasswordReset) must not access normal routes ──
  if (decoded.restricted) {
    return res.status(403).json({
      error: 'You must change your password before continuing.',
      forcePasswordReset: true,
    });
  }

  // ── Session revocation check (for employee tokens only) ───────────────────
  // Root admin (env-login) tokens have no employeeId — skip revocation check.
  if (decoded.isEmployee && decoded.employeeId) {
    try {
      const revokedAt = await redis.get(REVOCATION_KEY(decoded.employeeId));
      if (revokedAt) {
        const revokedTs  = parseInt(revokedAt, 10);
        const issuedAtMs = (decoded.iat || 0) * 1000; // JWT iat is in seconds
        if (issuedAtMs < revokedTs) {
          return res.status(401).json({
            error: 'Your session has been revoked. Please log in again.',
            revoked: true,
          });
        }
      }
    } catch (redisErr) {
      // Retry once after 100ms before deciding what to do — covers transient
      // network blips that resolve within a single request cycle.
      console.warn('[auth] Redis revocation check failed, retrying once:', redisErr.message);
      try {
        await new Promise(r => setTimeout(r, 100));
        const revokedAt = await redis.get(REVOCATION_KEY(decoded.employeeId));
        if (revokedAt) {
          const revokedTs  = parseInt(revokedAt, 10);
          const issuedAtMs = (decoded.iat || 0) * 1000;
          if (issuedAtMs < revokedTs) {
            return res.status(401).json({
              error: 'Your session has been revoked. Please log in again.',
              revoked: true,
            });
          }
        }
        // Retry succeeded — fall through to next()
      } catch (retryErr) {
        // Both attempts failed. Fail-open with a warning so a Redis outage
        // does not lock every employee out of the admin panel entirely.
        // Suspended/deleted employees will regain temporary access until Redis
        // recovers, which is acceptable — their JWT will expire within 24h anyway.
        console.error('[auth] Redis revocation check failed after retry (fail-OPEN):', retryErr.message);
      }
    }
  }

  // ── Fresh role / permissions / status (see loadEmployeeAccess) ─────────────
  if (decoded.isEmployee && decoded.employeeId) {
    try {
      const acc = await loadEmployeeAccess(decoded.employeeId);
      if (acc.missing || acc.status !== 'active') {
        return res.status(401).json({ error: 'Your account is no longer active. Please contact an administrator.', revoked: true });
      }
      decoded.role        = acc.role;
      decoded.permissions = acc.permissions;
      decoded.isDemo      = acc.isDemo;
      if (acc.name) decoded.name = acc.name;
    } catch (e) {
      console.error('[auth] employee access refresh failed (using token snapshot):', e.message);
    }
  }

  req.admin = decoded;
  // Runs here because router.use(demoGuard) executes before req.admin exists.
  if (decoded.isDemo) return demoGuard(req, res, next);
  next();
};

// Verify user is organizer OR check-in staff
// Used for check-in-only routes that staff should be able to access
const verifyCheckinAccess = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.body.eventId;

    if (!eventId || eventId === 'undefined' || eventId === 'null') {
      return res.status(400).json({ error: 'No event ID was provided in this request.' });
    }

    const event = await getCachedEvent(eventId);

    if (!event) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const adminAccess = await resolveAdminEventAccess(req, event);
    if (adminAccess) {
      req.event = event;
      req.eventAccess = adminAccess;
      return next();
    }

    const token = req.headers.authorization?.split(' ')[1] ||
                  req.headers['x-event-token'] ||
                  req.cookies?.[`event_${eventId}`];

    if (!token) {
      return res.status(401).json({ error: 'You need to be logged in to access this.' });
    }

    try {
      const decoded = jwt.verify(token, secrets.jwt);
      const role = decoded.role;

      if (decoded.type || decoded.isAdminAccess || (role !== 'organizer' && role !== 'staff')) {
        return res.status(403).json({ error: 'You need check-in staff or organizer access to do that.' });
      }

      // The token must have been issued for THIS event. Without this a staff PIN
      // (or organizer token) from event A could scan and check in guests at event B.
      if (String(decoded.eventId) !== String(eventId)) {
        return res.status(403).json({ error: 'Your check-in session is for a different event. Please log in again for this event.' });
      }

      if (isDemoted(event, decoded)) return res.status(403).json({ error: 'Your organizer access was removed.' });

      if (role === 'staff' && !(await isActiveStaff(decoded))) {
        return res.status(401).json({ error: 'This staff account was removed. Ask the organizer for access.' });
      }

      req.event = event;
      req.eventAccess = decoded;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Your session has expired. Please refresh the page.' });
    }
  } catch (error) {
    console.error('[PlanIt] verifyCheckinAccess error:', error?.message || error);
    res.status(500).json({ error: 'Something went wrong verifying your access. Please try again.' });
  }
};

// ─── requirePermission(perm) ──────────────────────────────────────────────────
// Middleware factory. Place AFTER verifyAdmin on any route that should be
// restricted to specific employees.
//
// Rules:
//   • super_admin always passes — they bypass every permission check.
//   • Non-employee root admin (ADMIN_USERNAME env login) always passes.
//   • Demo accounts always FAIL permission-gated routes (they are read-only
//     guests and should never reach destructive endpoints even if intercepted).
//   • Everyone else: the named flag must be true on req.admin.permissions.
//
// Usage:
//   router.delete('/events/:id', verifyAdmin, requirePermission('canDeleteEvents'), handler)
//
const requirePermission = (perm) => (req, res, next) => {
  const admin = req.admin;
  if (!admin) return res.status(401).json({ error: 'Not authenticated.' });

  // Root super-admin (env-var login) and employee super_admin pass everything
  if (isSuperAdmin(admin)) return next();

  // Demo accounts are never allowed past a permission gate
  if (admin.isDemo) {
    return res.status(403).json({
      error: 'Demo accounts cannot perform this action.',
      demo: true,
    });
  }

  // Check the named permission flag
  if (hasPerm(admin, perm)) return next();

  return res.status(403).json({
    error: `Your account does not have the '${perm}' permission required for this action.`,
    requiredPermission: perm,
  });
};

// Same as requirePermission, but any ONE of the listed flags is enough.
const requireAnyPermission = (...perms) => (req, res, next) => {
  const admin = req.admin;
  if (!admin) return res.status(401).json({ error: 'Not authenticated.' });
  if (isSuperAdmin(admin)) return next();
  if (admin.isDemo) return res.status(403).json({ error: 'Demo accounts cannot perform this action.', demo: true });
  if (perms.some((p) => hasPerm(admin, p))) return next();
  return res.status(403).json({
    error: `Your account does not have access to this. One of these permissions is required: ${perms.join(', ')}.`,
    requiredPermission: perms,
  });
};

// ─── requireSuperAdminRole ────────────────────────────────────────────────────
// Stricter than requirePermission — only the root env-login or an employee
// with role === 'super_admin' can pass. Used for /cc/* command-center routes
// and employee management.
const requireSuperAdminRole = (req, res, next) => {
  const admin = req.admin;
  if (!admin) return res.status(401).json({ error: 'Not authenticated.' });
  if (!admin.isEmployee && admin.isAdmin === true) return next(); // root login
  if (admin.role === 'super_admin') return next();
  return res.status(403).json({ error: 'Super-admin access required.' });
};

// ─── demoGuard ────────────────────────────────────────────────────────────────
// Mount this as a router-level middleware AFTER verifyAdmin, BEFORE any route
// handlers. It intercepts ALL state-mutating requests (POST/PATCH/PUT/DELETE)
// from demo accounts and returns a realistic-looking fake success response
// without touching the database.
//
// GET and HEAD requests pass through untouched so the demo sees real data.
//
// Certain paths are HARD-BLOCKED for demo (403, no fake success):
//   /cc/*           — command-center infrastructure controls
//   /maintenance    — toggling this would break the live site
//   /employees      — managing real employee accounts
//
const DEMO_HARD_BLOCK = ['/cc/', '/maintenance', '/employees'];

const demoGuard = (req, res, next) => {
  const admin = req.admin;
  if (!admin || !admin.isDemo) return next(); // not a demo account — pass through

  const method = req.method.toUpperCase();
  const path   = req.path;

  // Hard-block sensitive paths regardless of method
  const isHardBlocked = DEMO_HARD_BLOCK.some(prefix => path.startsWith(prefix));
  if (isHardBlocked) {
    return res.status(403).json({
      error: 'Demo accounts cannot access this section.',
      demo: true,
    });
  }

  // Pass through read-only requests
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();

  // Intercept all writes and return a convincing fake response
  console.log(`[demo] Intercepted ${method} ${path} from demo account "${admin.name || admin.email}"`);
  return res.status(200).json({
    ok: true,
    _demo: true,
    message: 'Demo mode: this action was simulated and has not been saved.',
    // Mirror back any IDs the frontend might need so UI state updates cleanly
    ...(req.body?.id  ? { id:  req.body.id  } : {}),
    ...(req.params?.id ? { id: req.params.id } : {}),
  });
};

module.exports = {
  isDemoted,
  isActiveStaff,
  canUseSocket,
  isEventToken,
  isStaleOrganizerToken,
  resolveAdminEventAccess,
  verifyToken,
  verifyEventAccess,
  verifyOrganizer,
  verifyCheckinAccess,
  verifyAdmin,
  resolveAdminEventAccess,
  requirePermission,
  requireAnyPermission,
  requireSuperAdminRole,
  loadEmployeeAccess,
  invalidateEmployeeAccess,
  demoGuard,
  revokeEmployeeSessions,
  clearEmployeeRevocation,
  invalidateEventCache,
};
