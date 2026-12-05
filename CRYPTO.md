# PlanIt Cryptographic Architecture, Threat Model & Post-Quantum Readiness Assessment

| | |
|---|---|
| **Document ID** | PLANIT-SEC-CRYPTO-001 |
| **Revision** | 1.0 (2026-12-04) |
| **Classification** | Public / repository documentation |
| **Owner** | PlanIt platform security |
| **Trigger** | NSA / ONCD / CISA joint post-quantum advisory of 2 December 2026 |
| **Review cadence** | On any primitive, key-management, or retention change; otherwise every 6 months |

> **Scope and honesty statement.** This is an internal engineering analysis derived from a static read of the repository. It is **not** a third-party audit, a formal verification, or a compliance certification. Every bound below is a standard result for the stated primitive under the stated assumptions; where the code could not confirm a fact (for example, data retention of specific collections) the item is marked **VERIFY**.

---

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [Notation and conventions](#2-notation-and-conventions)
3. [Adversary model](#3-adversary-model)
4. [Quantum risk framework (Mosca inequality)](#4-quantum-risk-framework-mosca-inequality)
5. [Primitive-by-primitive analysis](#5-primitive-by-primitive-analysis)
6. [Credential and secret entropy analysis](#6-credential-and-secret-entropy-analysis)
7. [Transport security and hybrid key establishment](#7-transport-security-and-hybrid-key-establishment)
8. [Asymmetric exposure: secp256k1](#8-asymmetric-exposure-secp256k1)
9. [Data lifetime and exposure window](#9-data-lifetime-and-exposure-window)
10. [Crypto-agility design](#10-crypto-agility-design)
11. [Findings and remediation register](#11-findings-and-remediation-register)
12. [Migration roadmap](#12-migration-roadmap)
13. [Assumptions, limitations, non-goals](#13-assumptions-limitations-non-goals)
14. [Glossary](#14-glossary)
15. [References](#15-references)

---

## 1. Executive summary

PlanIt's application layer is built almost entirely from **symmetric** and **hash-based** constructions:

$$
\mathcal{P}_{\text{app}} = \{\, \text{AES-256-GCM},\ \text{HMAC-SHA-256},\ \text{SHA-256},\ \text{bcrypt},\ \text{CSPRNG tokens} \,\}.
$$

None of these is broken by Shor's algorithm, because Shor targets the hidden-subgroup structure of factoring and discrete logarithms, which these primitives do not expose. Their quantum exposure is governed by Grover's quadratic speed-up, which at the parameter sizes used here leaves a comfortable margin:

$$
\text{Grover cost on a } k\text{-bit key} \approx 2^{k/2} \ \Longrightarrow\ k=256:\ 2^{128}\ \text{sequential oracle calls.}
$$

The **asymmetric** surface is *not* in PlanIt's own code. It sits in (a) TLS, terminated by hosting/CDN/database providers, and (b) Bitcoin's secp256k1, which is fixed by the Bitcoin protocol.

| Area | Verdict | Urgency |
|---|---|---|
| Symmetric encryption at rest | Quantum-resilient at 256-bit | None |
| MACs / JWT / response signing | Quantum-resilient (HMAC-SHA-256, 256-bit key) | None |
| Password hashing | Quantum-resilient; **classically weak for very short passwords** (§6) | Medium |
| Recovery codes | 80-bit entropy; adequate with online limits, below the 128-bit post-quantum target (§6) | Low |
| TLS key establishment | Provider-controlled; hybrid ML-KEM should be confirmed (§7) | Medium |
| Bitcoin payments | Protocol-bound ECDSA exposure (§8) | Low |
| Retention | 7-day deletion bounds the harvest window; backups must be confirmed (§9) | Medium |

The 2 December 2026 joint statement, as reported in the press, says recent research does not present an immediate and widespread threat to current cryptography; the guidance is to accelerate planned migration, not to rewrite systems. This document follows that posture: **inventory, agility, verification, then provider-led migration.**

---

## 2. Notation and conventions

| Symbol | Meaning |
|---|---|
| $\lambda$ | Security parameter (bits) |
| $\{0,1\}^n$ | Bit strings of length $n$ |
| $x \,\|\, y$ | Concatenation |
| $\oplus$ | Bitwise XOR |
| $E_K(\cdot)$ | Block cipher (AES) under key $K$ |
| $H(\cdot)$ | SHA-256, $H:\{0,1\}^{*}\to\{0,1\}^{256}$ |
| $\mathrm{HMAC}_K(m)$ | HMAC-SHA-256 |
| $\mathrm{GF}(2^{128})$ | Binary field used by GHASH |
| $q$ | Number of adversarial queries / protected messages |
| $\mathrm{Adv}^{\mathrm{X}}_{\Pi}(\mathcal{A})$ | Advantage of adversary $\mathcal{A}$ against property X of scheme $\Pi$ |
| $\mathcal{O}(\cdot)$ | Asymptotic upper bound |

Time quantities are in years unless stated.

---

## 3. Adversary model

We consider four adversary classes, ordered by capability.

| Class | Capabilities | Relevant to |
|---|---|---|
| $\mathcal{A}_{\text{net}}$ | Dolev–Yao network attacker: observes, injects, replays, reorders traffic | TLS, tokens, signatures |
| $\mathcal{A}_{\text{db}}$ | Obtains a **read-only copy** of stored data (backup leak, injection, insider) | Encryption at rest, hashes |
| $\mathcal{A}_{\text{hndl}}$ | *Harvest-now-decrypt-later*: records ciphertext/handshakes today, attacks them with future capability | TLS key exchange, long-lived data |
| $\mathcal{A}_{\text{cqrc}}$ | Cryptographically relevant quantum computer (CRQC) holder | Public-key primitives; Grover on symmetric |

**Out of scope:** endpoint compromise, malicious insiders with application secrets, side channels in third-party infrastructure, social engineering.

---

## 4. Quantum risk framework (Mosca inequality)

Let

* $X$ = **shelf life** of the data (how long it must remain confidential),
* $Y$ = **migration time** (how long PlanIt needs to deploy a safe replacement),
* $Z$ = **time until a CRQC exists** (unknown).

Mosca's inequality states that confidentiality is at risk against $\mathcal{A}_{\text{hndl}}$ whenever

$$
X + Y > Z .
$$

For PlanIt, event data has $X \approx 7\ \text{days} \approx 0.019\ \text{years}$ **if and only if** all copies (including backups, logs, and analytics) obey the same deletion rule. Taking a conservative migration time $Y = 1$ year,

$$
X + Y \approx 1.02\ \text{years}.
$$

The inequality therefore reduces to $Z < 1.02$ years, which no credible forecast supports, even under the accelerated timelines in the advisory. By contrast, any data with a multi-year shelf life (payment records kept for tax purposes, biometric templates if retained) has $X \gg 1$ and is the correct priority for hybrid post-quantum protection.

**Illustrative exposure score** (used to rank §11 findings, not a calibrated probability):

$$
R_i \;=\; s_i \cdot \Big(\tfrac{X_i + Y}{X_i + Y + Z_{\min}}\Big)\cdot e_i,
$$

where $s_i\in[0,1]$ is data sensitivity, $e_i\in[0,1]$ is the fraction of that data that crosses a quantum-vulnerable channel, and $Z_{\min}$ is a planning lower bound for CRQC arrival.

---

## 5. Primitive-by-primitive analysis

### 5.1 AES-256-GCM (payment PII; GitHub and TOTP secrets)

**Locations:** `backend/services/payments/fieldCrypto.js` (envelope `v1.<iv>.<tag>.<ct>`), `backend/services/githubService.js` (envelope `v2:<iv>:<tag>:<ct>`).

**Construction.** For key $K\in\{0,1\}^{256}$, 96-bit IV $N$, plaintext $P$ and associated data $A$:

$$
H_{\text{sub}} = E_K(0^{128}),\qquad J_0 = N \,\|\, 0^{31}1,
$$

$$
C_i = P_i \oplus E_K\big(\mathrm{inc}_{32}^{\,i}(J_0)\big),\quad i = 1,\dots,m,
$$

$$
T \;=\; E_K(J_0)\ \oplus\ \mathrm{GHASH}_{H_{\text{sub}}}(A, C).
$$

GHASH evaluates a polynomial over $\mathrm{GF}(2^{128})$ defined by the irreducible polynomial

$$
p(x) = x^{128} + x^{7} + x^{2} + x + 1,
$$

as

$$
\mathrm{GHASH}_{H}(A,C) = \sum_{i=1}^{\ell} X_i \cdot H^{\ell - i + 1}\ \ \text{in } \mathrm{GF}(2^{128}),
$$

with $X_i$ the 128-bit blocks of $A \,\|\, \mathrm{pad} \,\|\, C \,\|\, \mathrm{pad} \,\|\, \mathrm{len}(A)\,\|\,\mathrm{len}(C)$.

**Confidentiality (classical).** By the PRP/PRF switching lemma for a 128-bit block cipher,

$$
\big|\Pr[\mathcal{A}^{E_K}=1]-\Pr[\mathcal{A}^{\pi}=1]\big| \ \le\ \frac{q(q-1)}{2^{129}}\ +\ \mathrm{Adv}^{\mathrm{prp}}_{\mathrm{AES}}(\mathcal{A}),
$$

where $q$ is the number of 128-bit blocks encrypted under $K$.

**Random-IV collision bound.** With uniformly random 96-bit IVs, the probability that any IV repeats among $q$ messages under one key is

$$
\Pr[\text{IV collision}] \ \le\ \binom{q}{2}\,2^{-96}\ \approx\ \frac{q^{2}}{2^{97}}.
$$

Worked examples:

| Messages $q$ under one key | $\Pr[\text{IV collision}]$ |
|---|---|
| $10^{6}\ (\approx 2^{20})$ | $\approx 2^{40-97} = 2^{-57}$ |
| $10^{7}\ (\approx 2^{23.25})$ | $\approx 2^{-50.5}$ |
| $2^{32}$ (NIST limit for random IVs) | $\approx 2^{-33}$ |

A repeated IV under GCM leaks $P_1\oplus P_2$ and compromises the authentication key $H_{\text{sub}}$; hence rotation well before $2^{32}$ invocations per key is required. At PlanIt's volumes this is not a practical concern, but the bound should be monitored if the same key is reused for high-volume fields.

**Integrity.** With a 128-bit tag and $\ell$ authenticated blocks, the per-attempt forgery probability satisfies approximately

$$
\Pr[\text{forgery}] \ \lesssim\ \frac{\ell}{2^{128}},
$$

so $q_v$ verification attempts yield at most $q_v\,\ell\,/\,2^{128}$.

**Record binding (AAD).** `fieldCrypto.js` binds ciphertext to its record through $A$. Copying a value to another record changes $A$, hence $\mathrm{GHASH}$, hence $T$, and decryption fails with overwhelming probability $1-2^{-128}\ell$. This is the correct defence against *ciphertext relocation* by $\mathcal{A}_{\text{db}}$.

**Quantum.** Grover's algorithm finds a 256-bit key in

$$
\left\lfloor \tfrac{\pi}{4}\sqrt{2^{256}} \right\rfloor \approx 2^{127.65}
$$

*serial* oracle evaluations. Because Grover does not parallelize efficiently (splitting into $P$ machines yields only $\sqrt{P}$ speed-up), and each oracle call is a full reversible AES circuit, the practical cost is far higher than $2^{128}$ gate-equivalents. NIST treats AES-256 as Category 5.

**Verdict.** Quantum-resilient. No change required.

**Hardening (non-urgent).** `githubService.js` derives its key as $K=H(\text{secret})$. That is a *key derivation without salt or context*. If `secrets.db` is high-entropy this is sound, but a random per-purpose key with the same rotation approach as `fieldCrypto` (`*_PREV`) is cleaner (finding F-4).

---

### 5.2 HMAC-SHA-256 (response signing, mesh auth, key derivation, JWT HS256)

**Locations:** `backend/keys.js`, `backend/middleware/responseSigning.js`, `router/mesh.js`, `watchdog/mesh.js`, JWT creation in `eventCreation.js` and verification in `middleware/auth.js`.

**Construction.** With block size $B=64$ bytes:

$$
\mathrm{HMAC}_K(m)=H\Big(\big(K'\oplus \text{opad}\big)\ \Big\|\ H\big((K'\oplus \text{ipad})\,\|\,m\big)\Big),
$$

where $K'$ is $K$ padded (or hashed) to $B$ bytes, $\text{ipad}=\texttt{0x36}^{B}$ and $\text{opad}=\texttt{0x5c}^{B}$.

**PRF security.** If the SHA-256 compression function is a PRF, then HMAC is a PRF with

$$
\mathrm{Adv}^{\mathrm{prf}}_{\mathrm{HMAC}}(q,t)\ \le\ \mathrm{Adv}^{\mathrm{prf}}_{f}(q,t')\ +\ \frac{q^{2}}{2^{257}}\cdots,
$$

(Bellare 2006; the second term is the birthday term over the 256-bit chaining value), and as a MAC the forgery probability for a $t$-bit tag after $q_v$ verification queries is

$$
\Pr[\text{forgery}]\ \le\ \frac{q_v}{2^{t}}\ +\ \mathrm{Adv}^{\mathrm{prf}}.
$$

With $t=256$ (full tag; `signResponse` emits 64 hex characters) this is negligible.

**Key derivation (`deriveKey`).** The code computes

$$
K_p \;=\; \mathrm{HMAC}_{K_m}\big(\texttt{"planit::"}\,\|\,p\big),
$$

for a 256-bit master $K_m$ (validated as 64 hex characters) and a purpose label $p$ (`jwt-signing-secret`, `response-signing`, ...). This is a domain-separated PRF derivation equivalent in spirit to a single-block **HKDF-Expand** with output length equal to the hash length. Because $K_m$ is already uniform, the HKDF-Extract step is unnecessary. Distinct labels give computationally independent keys:

$$
\Big|\Pr[\mathcal{A}(K_{p_1},K_{p_2})=1]-\Pr[\mathcal{A}(U_{256},U_{256})=1]\Big|\ \le\ \mathrm{Adv}^{\mathrm{prf}}_{\mathrm{HMAC}} .
$$

**Quantum.**

| Attack | Classical | Quantum |
|---|---|---|
| Key recovery, $|K|=256$ | $2^{256}$ | $\approx 2^{128}$ (Grover) |
| Collision on SHA-256 | $2^{128}$ (birthday) | $\approx 2^{85.3}$ (BHT, theoretical; requires $\approx 2^{85}$ memory, widely regarded as not advantageous in practice) |
| Preimage on SHA-256 | $2^{256}$ | $\approx 2^{128}$ |

HMAC security does **not** rely on collision resistance of $H$, so the BHT figure is not an attack path against it.

**Verdict.** Quantum-resilient. **Pin the JWT algorithm** on verification (`{ algorithms: ['HS256'] }`) to prevent algorithm-confusion regressions.

**Truncation note.** The abuse-limiting hash in `fieldCrypto.js` truncates HMAC to 32 hex characters (128 bits). Collisions then occur after $\approx 2^{64}$ distinct inputs, irrelevant for per-IP counting.

---

### 5.3 SHA-256 and SHA-1

* **SHA-256** is used for token hashing at rest (magic links), spam fingerprinting and key derivation inputs. Preimage resistance $2^{256}$ classical / $2^{128}$ quantum.
* **SHA-1** appears only in non-security contexts (cache keys, migration comparisons). SHA-1 is collision-broken (the 2017 SHAttered attack, about $2^{63.1}$ operations), which is harmless for non-adversarial identifiers but should not be copied into new code. Optional tidy-up: migrate to SHA-256 (finding F-8).

---

### 5.4 bcrypt (passwords, recovery codes)

**Locations:** `eventCreation.js` (cost 10), `wl-portal.js` (cost 10 and 12), `whitelabel.js`.

**Construction.** bcrypt runs the Blowfish key schedule in an expensive "eksblowfish" mode. For cost parameter $c$:

$$
\text{work}(c)\ =\ 2^{c}\ \text{iterations of ExpandKey}(\text{salt})\ \text{and}\ \text{ExpandKey}(\text{key}),
$$

so cost 10 performs $2^{10}=1024$ and cost 12 performs $2^{12}=4096$ iterations. Output: 128-bit salt, 184-bit hash. Input is truncated at **72 bytes**.

**Offline guessing cost.** For a password distribution with guessing entropy $G$ (expected guesses until success) and bcrypt cost $c$:

$$
\mathbb{E}[\text{work}]\ =\ G\cdot 2^{c}\ \ \text{ExpandKey iterations}.
$$

**Quantum.** Grover gives $\approx\sqrt{N}$ guesses for a space of size $N$, but each guess is a deep sequential $2^{c}$-iteration circuit and the search does not parallelize, so bcrypt's cost parameter keeps its value against quantum adversaries. For realistic passwords the dominant issue is **classical** entropy, not quantum speed-up (§6).

**Verdict.** The algorithm is appropriate. The risk is **input entropy**, see §6 and finding F-2. Raise cost from 10 to 12 where latency permits ($\times 4$ work).

---

### 5.5 CSPRNG tokens

**Location:** `organizerMagicLink.js`: `crypto.randomBytes(32)` encoded base64url, stored as SHA-256, 60-minute lifetime, 60-second resend cooldown.

For a uniformly random 256-bit token, the probability that an attacker succeeds in $q$ online guesses is

$$
\Pr[\text{success}]\ \le\ \frac{q}{2^{256}}.
$$

Storing $H(\text{token})$ rather than the token is sound **because the token has 256 bits of min-entropy**: an offline preimage search costs $2^{256}$ classical / $2^{128}$ quantum, so no salt or slow hash is needed. Short TTL and single-use semantics further bound exposure.

**Verdict.** Quantum-resilient.

---

## 6. Credential and secret entropy analysis

Entropy of a uniformly random secret over an alphabet of size $a$ and length $n$ is

$$
H_{\min} \;=\; n\log_{2} a \quad\text{bits.}
$$

| Secret | Space | $H_{\min}$ | Classical guesses (avg.) | Grover queries |
|---|---|---|---|---|
| Master / derived keys | $2^{256}$ | 256 | $2^{255}$ | $\approx 2^{127.65}$ |
| Magic-link token | $2^{256}$ | 256 | $2^{255}$ | $\approx 2^{127.65}$ |
| Recovery code (5 × 2 random bytes) | $2^{80}$ | **80** | $2^{79}$ | $\approx 2^{39.65}$ |
| Password, 8 chars over 95 printable | $95^{8}\approx 6.63\times10^{15}$ | $\approx 52.6$ | $\approx 2^{51.6}$ | $\approx 2^{26.3}$ |
| Password, **4 chars** over 95 printable | $95^{4}\approx 8.15\times10^{7}$ | $\approx 26.3$ | $\approx 2^{25.3}$ | $\approx 2^{13.2}$ |

**Reading the table.**

1. **Recovery codes.** The generator emits five groups of `randomBytes(2)` in hex, i.e. $5\times16=80$ bits. Offline recovery after a hash leak costs about $2^{79}\cdot 2^{10}$ ExpandKey iterations classically, which is infeasible, and a Grover search needs about $2^{39.65}$ *deep sequential* bcrypt evaluations, which is also far beyond near-term capability. Online guessing is bounded by rate limits and the 365-day expiry. This is adequate today but sits **below the 128-bit post-quantum design target** (which asks for $\ge 2^{64}$ Grover iterations). Widening to 128 bits (8 groups of 4 bytes) costs nothing in security UX and removes the question (F-3).

2. **Short passwords.** The product documentation allows a minimum of **4 characters** on the web password-reset path (6 via the assistant). A uniformly random 4-character password has about $2^{26.3}$ possibilities. With bcrypt at cost 10, exhaustive offline search needs

$$
2^{26.3}\cdot 2^{10}\ \approx\ 2^{36.3}\ \text{ExpandKey iterations,}
$$

a trivial workload on commodity hardware. This is a **classical** weakness that no cryptographic parameter can repair; it needs a policy fix (F-2). Human-chosen passwords have far lower entropy than the uniform figure shown, so the real margin is smaller still.

---

## 7. Transport security and hybrid key establishment

### 7.1 Why TLS is the real post-quantum exposure

TLS 1.3 key establishment uses an (EC)DH exchange. A recorded handshake can be attacked later by Shor's algorithm on the elliptic-curve discrete logarithm, recovering the session key and the traffic protected by it. This is precisely $\mathcal{A}_{\text{hndl}}$. Symmetric record protection (AES-GCM / ChaCha20-Poly1305) is unaffected; only the **key agreement** is.

### 7.2 Hybrid construction

Modern deployments use a hybrid group such as **X25519MLKEM768**. The shared secret is the concatenation of two independent KEM/DH outputs, fed to the TLS 1.3 key schedule:

$$
\mathrm{ss}\ =\ \mathrm{ss}_{\mathrm{ML\text{-}KEM\text{-}768}}\ \|\ \mathrm{ss}_{\mathrm{X25519}},\qquad
\mathrm{HS}=\mathrm{HKDF\text{-}Extract}(\mathrm{ss}\ \ \text{as ECDHE input}).
$$

**Security argument.** The combined secret is indistinguishable from random if **at least one** component is secure:

$$
\mathrm{Adv}^{\mathrm{IND\text{-}CCA}}_{\mathrm{hybrid}}\ \le\ \min\Big(\mathrm{Adv}^{\mathrm{IND\text{-}CCA}}_{\mathrm{ML\text{-}KEM}},\ \mathrm{Adv}^{\mathrm{CDH}}_{\mathrm{X25519}}\Big)\ +\ \mathrm{negl}(\lambda).
$$

This is why hybrid mode is recommended during migration: a surprise weakness in either the lattice scheme or the classical curve does not by itself expose traffic.

### 7.3 ML-KEM-768 in one page

ML-KEM (FIPS 203) is a module-lattice KEM. Work takes place in the ring

$$
R_q=\mathbb{Z}_q[X]/(X^{256}+1),\qquad q=3329,
$$

with module rank $k=3$ for the 768 parameter set. Key generation samples a public matrix $\mathbf{A}\in R_q^{k\times k}$, a secret $\mathbf{s}\in R_q^{k}$ and a small error $\mathbf{e}\in R_q^{k}$, and publishes

$$
\mathbf{t}\;=\;\mathbf{A}\,\mathbf{s}+\mathbf{e}\pmod q .
$$

Recovering $\mathbf{s}$ from $(\mathbf{A},\mathbf{t})$ is the **Module Learning-With-Errors (M-LWE)** problem. Sizes: encapsulation key 1184 bytes, ciphertext 1088 bytes, shared secret 32 bytes. NIST targets security Category 3.

> **Status note.** The December 2026 advisory, as reported, concerns research relevant to module-lattice problems. Reported assessments from independent bodies state that the practical impact on the standardized schemes is currently small and that deployed systems are not threatened. This is exactly why the **hybrid** deployment above, rather than a lattice-only switch, is the recommended posture.

### 7.4 Link inventory

| Link | Terminated by | Action |
|---|---|---|
| Browser to frontend / API | Host / CDN | Confirm TLS 1.3 and hybrid group negotiation (`X25519MLKEM768`) in browser connection details. |
| Backend to MongoDB | Database provider | Confirm TLS 1.3 support; plan for hybrid when the provider and driver stack support it. |
| Backend to Redis | Redis provider | Same. |
| Backend to third-party APIs | Third parties | Outbound; depends on their edge. |
| Embeds (`/embed/*`, `embed.js`) | Frontend host | Public data only; normal TLS. |

---

## 8. Asymmetric exposure: secp256k1

**Location:** `backend/services/payments/bitcoin.js`.

Bitcoin authorizes spends with ECDSA over secp256k1,

$$
y^{2}=x^{3}+7 \pmod p,\qquad p = 2^{256}-2^{32}-977,
$$

whose security rests on the Elliptic Curve Discrete Logarithm Problem: given $Q=dG$, find $d$. Classical cost is about $\sqrt{\pi n/2}\approx 2^{128}$ group operations (Pollard's rho, $n\approx 2^{256}$). Shor's algorithm solves ECDLP in polynomial time on a CRQC; published resource estimates for an $n$-bit prime curve require about

$$
9n + 2\lceil\log_{2} n\rceil + 10\ \ \text{logical qubits}\ \ \Rightarrow\ \ 9\cdot256+16+10 = 2330
$$

logical qubits and $\mathcal{O}(n^{3}\log n)$ Toffoli gates (Roetteler–Naehrig–Svore–Lauter, 2017). This is far beyond any machine that exists today.

**Exposure window.** For address types that hide the public key behind a hash, $Q$ is revealed only when funds are spent; the relevant attack window is the time between broadcast and confirmation. Using a **fresh address per invoice** and **sweeping promptly** minimizes it. PlanIt cannot change the signature scheme; a Bitcoin-wide migration would have to come from the protocol.

---

## 9. Data lifetime and exposure window

| Data class | Retention | $X$ | Primary quantum-relevant channel | Status |
|---|---|---|---|---|
| Event data (guests, check-ins, chat, files) | Deleted 7 days after event | $\approx 0.02$ y | TLS | Low risk |
| Backups / snapshots of the above | **VERIFY** (provider default may exceed 7 days) | unknown | n/a (encrypted at rest only by provider) | **Confirm** |
| Payment PII | **VERIFY** | possibly years | TLS capture of original request | Encrypted at rest (AES-256-GCM) |
| Face-ticket / biometric data | **VERIFY** | possibly years | TLS | Highest sensitivity; confirm deletion with event |
| Recovery-code hashes | 365 days | 1 y | none (hash only) | Low |
| Logs / analytics | **VERIFY** | unknown | TLS | Confirm no PII |

The 7-day rule is a **strong** mitigation, but it is only as strong as the weakest copy. Backups, replicas, log sinks and analytics exports must obey the same lifetime for the bound $X\approx 0.02$ y in §4 to hold.

---

## 10. Crypto-agility design

**Goal.** Replace any primitive without a flag-day migration or a lossy data rewrite.

**Versioned envelope.** Every stored ciphertext and every signature carries a version tag $v$:

$$
\mathsf{Env}\;=\;(\,v\ \|\ N\ \|\ T\ \|\ C\,),\qquad
\mathrm{Dec}(\mathsf{Env})=\begin{cases}\mathrm{Dec}_{v_1}(\cdot) & v=v_1\\ \mathrm{Dec}_{v_2}(\cdot) & v=v_2\\ \bot & \text{otherwise.}\end{cases}
$$

`fieldCrypto.js` already follows this pattern (`v1.`), and `githubService.js` uses `v2:`. New writes use the newest version; old versions remain readable until lazily re-encrypted.

**Dual-key rotation.** With current key $K_{\text{cur}}$ and previous key $K_{\text{prev}}$, decryption tries $K_{\text{cur}}$ then $K_{\text{prev}}$; writes use $K_{\text{cur}}$. Rotation completes when no record decrypts under $K_{\text{prev}}$.

**Re-encryption throughput.** For $N_r$ records and a background job of rate $\rho$ records/s, rotation completes in

$$
t_{\text{rotate}}\ =\ \frac{N_r}{\rho},
$$

e.g. $N_r=10^{6},\ \rho=200\ \Rightarrow\ t=5000\ \text{s}\approx 1.4\ \text{h}$.

**Signature versioning.** Add an explicit algorithm label to `X-PlanIt-Sig` (for example a companion `X-PlanIt-Sig-Alg: hmac-sha256-v1`) so verifiers can support two schemes during a transition. The mesh protocol already carries `X-Mesh-Version`.

---

## 11. Findings and remediation register

| ID | Finding | Severity | Effort | Recommendation |
|---|---|---|---|---|
| F-1 | JWT verification does not pin the algorithm | Low | XS | `jwt.verify(token, secret, { algorithms: ['HS256'] })` |
| F-2 | Minimum password length of 4 on a reset path (about $2^{26}$ search space) | **Medium** | S | Enforce a higher minimum (for example 10) and block common passwords; keep bcrypt |
| F-3 | Recovery codes carry 80 bits | Low | S | Move to 128 bits (8 groups of 4 bytes) for new codes; keep accepting old ones |
| F-4 | GitHub/TOTP key derived as $H(\text{secret})$ with no rotation | Low | M | New `v3` envelope with a random key and a `*_PREV` rotation path |
| F-5 | Hybrid PQ TLS at the edge unconfirmed | Medium | XS | Verify in browser connection details; record result and date here |
| F-6 | Backup, log and analytics retention unconfirmed | **Medium** | S | Document and, if needed, align to the 7-day rule |
| F-7 | Payment PII and face-data retention unconfirmed | Medium | S | Confirm and document |
| F-8 | SHA-1 in non-security paths | Info | XS | Replace with SHA-256 opportunistically |
| F-9 | bcrypt cost 10 in several paths | Low | XS | Raise to 12 where latency permits |
| F-10 | Open dependency advisories (see repository security tab) | **Medium** | S | Apply tested lockfile updates; do not use `npm audit fix --force` |

Severity reflects likelihood and impact within PlanIt's threat model, not CVSS.

---

## 12. Migration roadmap

| Phase | Window | Objective | Exit criterion |
|---|---|---|---|
| **P0: Inventory** | Now | This document; confirm retention and edge TLS (F-5, F-6, F-7) | All **VERIFY** rows resolved |
| **P1: Hygiene** | 0 to 3 months | F-1, F-2, F-3, F-9, F-10 | Items closed and tested |
| **P2: Agility** | 3 to 9 months | F-4, signature versioning, rotation tooling | A key or algorithm swap rehearsed in staging |
| **P3: Provider-led PQ** | 2027 onward | Adopt hybrid TLS to databases and internal links as providers ship support | Hybrid group negotiated on every external link |
| **P4: Re-baseline** | Every 6 months | Re-read advisories and standards; update this file | Revision bump |

**Principle:** adopt ML-KEM and ML-DSA **only through platform and library support, in hybrid mode**. PlanIt does not implement post-quantum primitives itself.

---

## 13. Assumptions, limitations, non-goals

* Bounds assume uniformly random keys and IVs from the operating-system CSPRNG, and correct use of the Node.js `crypto` module.
* Hybrid security claims assume at least one component remains unbroken.
* Resource estimates for quantum attacks are published *lower bounds on the attacker's work*, not forecasts of capability.
* This analysis does not cover application-logic flaws, access control, or infrastructure configuration beyond cryptography.
* No claim of FIPS validation, SOC 2, ISO 27001, or any formal certification is made or implied.

---

## 14. Glossary

| Term | Meaning |
|---|---|
| **AEAD** | Authenticated Encryption with Associated Data (confidentiality plus integrity) |
| **CRQC** | Cryptographically relevant quantum computer |
| **GHASH** | Polynomial hash over $\mathrm{GF}(2^{128})$ used inside GCM |
| **Grover** | Quantum search giving a quadratic speed-up, about $\sqrt{N}$ queries |
| **HKDF** | HMAC-based key derivation function (RFC 5869) |
| **HNDL** | Harvest now, decrypt later |
| **KEM** | Key-encapsulation mechanism |
| **ML-KEM** | Module-lattice KEM standardized as FIPS 203 |
| **ML-DSA** | Module-lattice signature scheme standardized as FIPS 204 |
| **M-LWE** | Module Learning With Errors, the hard problem behind ML-KEM |
| **PRF / PRP** | Pseudorandom function / permutation |
| **Shor** | Quantum algorithm solving factoring and discrete logarithms in polynomial time |

---

## 15. References

1. NIST FIPS 203, *Module-Lattice-Based Key-Encapsulation Mechanism Standard* (2024).
2. NIST FIPS 204, *Module-Lattice-Based Digital Signature Standard* (2024).
3. NIST FIPS 205, *Stateless Hash-Based Digital Signature Standard* (2024).
4. NIST SP 800-38D, *Recommendation for GCM and GMAC* (2007).
5. RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*; RFC 5869, *HKDF*; RFC 8446, *TLS 1.3*.
6. M. Bellare, *New Proofs for NMAC and HMAC: Security without Collision-Resistance* (CRYPTO 2006).
7. M. Roetteler, M. Naehrig, K. Svore, K. Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms* (ASIACRYPT 2017).
8. L. Grover, *A Fast Quantum Mechanical Algorithm for Database Search* (STOC 1996); P. Shor, *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer* (1997).
9. M. Mosca, *Cybersecurity in an Era with Quantum Computers: Will We Be Ready?* (2015).
10. N. Provos, D. Mazières, *A Future-Adaptable Password Scheme* (USENIX 1999).
11. NSA / ONCD / CISA joint statement on post-quantum cryptography migration, 2 December 2026 (as reported in press coverage).
