# PlanIt cryptography inventory

Last reviewed: 2026-12-04. Prepared in response to the NSA / ONCD / CISA post-quantum advisory of 2 December 2026.
Keep this file current: update it whenever a primitive, key, or data-retention rule changes.

## Summary

- PlanIt's own code uses **no public-key encryption or signatures**. It uses symmetric crypto (AES-256-GCM, HMAC-SHA256), hashing (SHA-256, bcrypt) and random tokens. Quantum computers (Shor's algorithm) threaten public-key algorithms such as RSA and elliptic curves. These primitives are not affected at the sizes used here.
- The public-key exposure is in **TLS**, which is terminated by the hosting and CDN providers, and in **Bitcoin's secp256k1**, which is fixed by the Bitcoin protocol.
- Event data is deleted 7 days after the event, which limits any "harvest now, decrypt later" window.
- The 2 Dec 2026 joint statement said recent research does "not present an immediate and widespread threat". The goal here is to be ready, not to rush a rewrite.

## Primitives in use

| Purpose | Algorithm | Where | Quantum impact | Action |
|---|---|---|---|---|
| Payment PII at rest (email, name, notes) | AES-256-GCM, random 96-bit IV, AAD bound to record, format `v1.<iv>.<tag>.<ct>` | `backend/services/payments/fieldCrypto.js` | None at 256-bit | Keep. `v1` prefix and `PAYMENTS_ENC_KEY_PREV` allow rotation. |
| GitHub tokens and TOTP secrets at rest | AES-256-GCM, format `v2:<iv>:<tag>:<ct>`, key = SHA-256 of a server secret | `backend/services/githubService.js` | None | Keep. Consider a random key instead of a hashed secret (see To do). |
| Session / auth tokens | JWT signed with HMAC-SHA256 (HS256), 24 h expiry | `backend/services/eventCreation.js`, `backend/middleware/auth.js` | None (symmetric) | Keep. Pin the algorithm in `jwt.verify` (`{ algorithms: ['HS256'] }`). |
| API response signing | HMAC-SHA256 over `path:body`, header `X-PlanIt-Sig` | `backend/keys.js`, `backend/middleware/responseSigning.js` | None | Keep. Add a version marker (see To do). |
| Service-to-service auth (mesh) | HMAC-SHA256 over `timestamp:caller`, header `X-Mesh-Token`, `X-Mesh-Version: 1` | `router/mesh.js`, `watchdog/mesh.js`, `backend/middleware/mesh.js` | None | Keep. Version header already exists. |
| Key derivation | HMAC-SHA256 of a master secret with a purpose label | `backend/keys.js` | None | Keep. |
| Passwords and recovery codes | bcrypt (cost 10 in most places, 12 in white-label portal) | `backend/services/eventCreation.js`, `backend/routes/wl-portal.js`, `backend/routes/whitelabel.js` | None (hash, not key exchange) | Raise cost to 12 over time. |
| Magic-link / reset tokens | 32 random bytes (base64url), stored as SHA-256, 60 min TTL | `backend/services/organizerMagicLink.js` | None | Keep. |
| Abuse limiting | HMAC-SHA256 of the IP, truncated, so IPs are not stored | `fieldCrypto.js` | None | Keep. |
| Bitcoin payments | secp256k1 (ECDSA) | `backend/services/payments/bitcoin.js` | **Affected in principle**, but defined by the Bitcoin network | Cannot change. Do not reuse addresses; keep funds swept promptly. |
| Non-security hashing | SHA-1 (cache keys, migration checks) | `backend/utils/rsvpPageMigration.js`, `backend/services/coverGenerator.js` | None | Optional: switch to SHA-256 for tidiness. |

## Transport (TLS) — the real post-quantum exposure

| Link | Terminated by | Status / action |
|---|---|---|
| Browser to frontend / API | Hosting provider or CDN | Confirm TLS 1.3 and hybrid post-quantum key exchange (`X25519MLKEM768`) is offered. In Chrome: DevTools > Security (or Connection details). Cloudflare enables it by default. |
