# A Comprehensive Treatise on Cryptography, with an Applied Analysis of the PlanIt Platform

| | |
|---|---|
| **Document ID** | PLANIT-SEC-CRYPTO-002 |
| **Revision** | 2.1 (2026-12-04) |
| **Supersedes** | PLANIT-SEC-CRYPTO-001 (PlanIt-specific post-quantum assessment, retained in condensed form in Part VIII) |
| **Classification** | Public repository documentation |
| **Audience** | Security engineers, applied cryptographers, auditors, and technically inclined contributors |
| **Review cadence** | On any primitive, key-management, or retention change; otherwise every six months |

> **Scope and honesty statement.** This document is an expository and analytical work. Parts I through VII are a general treatment of cryptographic science and engineering. Part VIII applies that apparatus to the PlanIt codebase on the basis of a static reading of the repository. It is **not** a third-party audit, a formal verification, or a compliance certification. Every quantitative bound is a standard result for the stated primitive under the stated assumptions. Where the code could not confirm an operational fact, the item is marked **VERIFY**.

---

## Abstract

Cryptography is the discipline that converts computational asymmetry into security guarantees. A defender who can perform an operation in time $`\mathrm{poly}(\lambda)`$ forces an adversary to expend time $`2^{\Omega(\lambda)}`$, or to solve a problem believed to be intractable, in order to violate a stated property. This treatise develops that idea from first principles. It begins with the epistemology of the field and the algebraic substrate on which it rests (Part I), proceeds through the symmetric toolkit of block ciphers, authenticated encryption, hash functions, message authentication, key derivation and randomness (Part II), then through the public-key apparatus built on factoring, discrete logarithms, elliptic curves and bilinear pairings (Part III). Part IV treats the advanced constructions that define the modern frontier: zero-knowledge proofs, secure multiparty computation and homomorphic encryption. Part V assembles these into protocols (authenticated key exchange, TLS 1.3, the Signal protocol, and authentication mechanisms). Part VI catalogues the implementation pathologies that have historically undone mathematically sound designs. Part VII treats quantum cryptanalysis and the post-quantum migration. Part VIII applies the entire apparatus to PlanIt. This revision extends the treatise with Parts IX through XIII, covering deep cryptanalysis, operational key custody, compliance, advanced protocols, and an expanded PlanIt security review, followed by worked examples and reference appendices.

The unifying thesis is that **security is a relation between a construction, an adversary model, and a computational hardness assumption, and never a property of a construction alone.** Every claim in this document is therefore stated with its adversary and its assumption made explicit.

---

## Table of contents

**Part I. Foundations**
1. [Introduction and Taxonomy](#1-introduction-and-taxonomy)
2. [Mathematical Preliminaries](#2-mathematical-preliminaries)
3. [Information-Theoretic Security](#3-information-theoretic-security)
4. [Provable Security and the Reductionist Methodology](#4-provable-security-and-the-reductionist-methodology)

**Part II. Symmetric Cryptography**

5. [Block Ciphers](#5-block-ciphers)
6. [Modes of Operation and Authenticated Encryption](#6-modes-of-operation-and-authenticated-encryption)
7. [Stream Ciphers](#7-stream-ciphers)
8. [Cryptographic Hash Functions](#8-cryptographic-hash-functions)
9. [Message Authentication and Key Derivation](#9-message-authentication-and-key-derivation)
10. [Password Hashing and Memory-Hard Functions](#10-password-hashing-and-memory-hard-functions)
11. [Randomness and Entropy](#11-randomness-and-entropy)

**Part III. Public-Key Cryptography**

12. [Integer Factorization and the RSA Family](#12-integer-factorization-and-the-rsa-family)
13. [Discrete Logarithms and Finite-Field Protocols](#13-discrete-logarithms-and-finite-field-protocols)
14. [Elliptic Curve Cryptography](#14-elliptic-curve-cryptography)
15. [Pairing-Based Cryptography](#15-pairing-based-cryptography)

**Part IV. Advanced Constructions**

16. [Zero-Knowledge Proofs and Commitments](#16-zero-knowledge-proofs-and-commitments)
17. [Secure Computation and Homomorphic Encryption](#17-secure-computation-and-homomorphic-encryption)

**Part V. Protocols**

18. [Authenticated Key Exchange and Public-Key Infrastructure](#18-authenticated-key-exchange-and-public-key-infrastructure)
19. [Transport Layer Security 1.3](#19-transport-layer-security-13)
20. [Messaging Protocols and Ratcheting](#20-messaging-protocols-and-ratcheting)
21. [Authentication Mechanisms](#21-authentication-mechanisms)

**Part VI. Adversarial Engineering**

22. [Side Channels and Implementation Pathologies](#22-side-channels-and-implementation-pathologies)

**Part VII. The Quantum Horizon**

23. [Quantum Cryptanalysis](#23-quantum-cryptanalysis)
24. [Post-Quantum Cryptography](#24-post-quantum-cryptography)

**Part VIII. PlanIt**

25. [PlanIt Architecture Mapped onto the Theory](#25-planit-architecture-mapped-onto-the-theory)
26. [Quantitative Analysis of PlanIt Primitives](#26-quantitative-analysis-of-planit-primitives)
27. [Findings Register and Migration Roadmap](#27-findings-register-and-migration-roadmap)
28. [Assumptions, Limitations and Non-Goals](#28-assumptions-limitations-and-non-goals)

**Part IX. Deep Cryptanalysis**

29. [Lattice Reduction and Modern Lattice Cryptanalysis](#29-lattice-reduction-and-modern-lattice-cryptanalysis)
30. [Integer and Discrete-Log Cryptanalysis](#30-integer-and-discrete-log-cryptanalysis)
31. [Differential, Linear, Integral, Boomerang, and Impossible-Differential Cryptanalysis](#31-differential-linear-integral-boomerang-and-impossible-differential-cryptanalysis)
32. [Algebraic Cryptanalysis, Groebner Bases, and Cube Attacks](#32-algebraic-cryptanalysis-groebner-bases-and-cube-attacks)
33. [Birthday, Multicollision, and Herding Attacks](#33-birthday-multicollision-and-herding-attacks)
34. [Coppersmith's Method and the Hidden Number Problem](#34-coppersmiths-method-and-the-hidden-number-problem)

**Part X. Hardware, Key Management, and Operations**

35. [Hardware Roots of Trust and Key Custody](#35-hardware-roots-of-trust-and-key-custody)
36. [KMS Architecture, Envelope Encryption, and Cryptoperiods](#36-kms-architecture-envelope-encryption-and-cryptoperiods)
37. [Secrets Management and Certificate Lifecycle Automation](#37-secrets-management-and-certificate-lifecycle-automation)
38. [Randomness Assessment, Statistical Tests, and Entropy Health](#38-randomness-assessment-statistical-tests-and-entropy-health)
39. [Constant-Time Engineering in JavaScript and C](#39-constant-time-engineering-in-javascript-and-c)

**Part XI. Standards, Compliance, and Law**

40. [FIPS 140-3, Common Criteria, SOC 2, and ISO 27001](#40-fips-140-3-common-criteria-soc-2-and-iso-27001)
41. [Export Controls, Key Escrow, and the Crypto Wars](#41-export-controls-key-escrow-and-the-crypto-wars)
42. [Cryptographic Bill of Materials and Crypto-Agility Maturity](#42-cryptographic-bill-of-materials-and-crypto-agility-maturity)

**Part XII. Extended Primitives and Protocols**

43. [Threshold Cryptography: FROST, Threshold ECDSA, and Distributed Key Generation](#43-threshold-cryptography-frost-threshold-ecdsa-and-distributed-key-generation)
44. [Private Information Retrieval, Private Set Intersection, and Oblivious RAM](#44-private-information-retrieval-private-set-intersection-and-oblivious-ram)
45. [Searchable, Structure-Preserving, and Order-Revealing Encryption](#45-searchable-structure-preserving-and-order-revealing-encryption)
46. [Blockchain Cryptography: Merkle-Patricia Tries, HD Wallets, Taproot, MuSig2, and HTLCs](#46-blockchain-cryptography-merkle-patricia-tries-hd-wallets-taproot-musig2-and-htlcs)
47. [Authenticated Data Structures, Transparency Logs, and Key Transparency](#47-authenticated-data-structures-transparency-logs-and-key-transparency)
48. [Anonymous Credentials, Blind Signatures, Group Signatures, and Ring Signatures](#48-anonymous-credentials-blind-signatures-group-signatures-and-ring-signatures)
49. [Format-Preserving, Tweakable, Wide-Block Encryption, and Disk Encryption](#49-format-preserving-tweakable-wide-block-encryption-and-disk-encryption)
50. [Lightweight Cryptography and White-Box Cryptography](#50-lightweight-cryptography-and-white-box-cryptography)
51. [Quantum Error Correction, Migration Case Studies, and QKD Protocols](#51-quantum-error-correction-migration-case-studies-and-qkd-protocols)

**Part XIII. PlanIt Extended Security Analysis**

52. [Formal Threat Model for PlanIt Subsystems](#52-formal-threat-model-for-planit-subsystems)
53. [Per-File Cryptographic Review Tables](#53-per-file-cryptographic-review-tables)
54. [Key Rotation Runbooks and Quantitative Downtime Analysis](#54-key-rotation-runbooks-and-quantitative-downtime-analysis)
55. [Cryptographic Test Plan](#55-cryptographic-test-plan)
56. [Recommended Code Patches for Findings F-1 to F-15](#56-recommended-code-patches-for-findings-f-1-to-f-15)

**Appendices**
- [Appendix A. Notation](#appendix-a-notation)
- [Appendix B. Security Level Equivalences](#appendix-b-security-level-equivalences)
- [Appendix C. Glossary](#appendix-c-glossary)
- [Appendix D. Bibliography](#appendix-d-bibliography)
- [Appendix E. Worked Cryptographic Examples](#appendix-e-worked-cryptographic-examples)
- [Appendix F. Formula and Bound Cheat Sheet](#appendix-f-formula-and-bound-cheat-sheet)
- [Appendix G. Selected Attack and Standardization Timeline, 1976 to 2026](#appendix-g-selected-attack-and-standardization-timeline-1976-to-2026)
- [Appendix H. Expanded Glossary](#appendix-h-expanded-glossary)

---

# Part I. Foundations

## 1. Introduction and Taxonomy

### 1.1 The four canonical objectives

Classical treatments enumerate four objectives that a cryptographic system may pursue. They are conceptually orthogonal, and conflating them is the origin of a remarkable fraction of real-world failures.

| Objective | Informal statement | Formal counterpart | Canonical primitive |
|---|---|---|---|
| **Confidentiality** | Only authorized parties learn the content of a message | Semantic security, IND-CPA, IND-CCA2 | Encryption schemes |
| **Integrity** | Unauthorized modification is detectable | Unforgeability, INT-CTXT | MACs, AEAD |
| **Authenticity** | The origin of a message is verifiable | EUF-CMA | MACs, digital signatures |
| **Non-repudiation** | An originator cannot credibly deny authorship | Public verifiability of a signature | Digital signatures with trusted timestamps |

Two further objectives appear in modern practice: **forward secrecy** (compromise of long-term keys does not expose past sessions) and **post-compromise security** (a session heals after a transient key exposure). Both are properties of protocols rather than of primitives.

### 1.2 Historical trajectory

The history of the discipline is a sequence of paradigm shifts, each triggered by the collapse of an overly optimistic assumption.

1. **Classical era (antiquity to 1900).** Monoalphabetic substitution (the Caesar shift $`c = m + 3 \bmod 26`$), polyalphabetic substitution (Vigenere), and transposition. The Kasiski examination and the index of coincidence $`\mathrm{IC} = \sum_i f_i(f_i-1)/(N(N-1))`$ dismantled polyalphabetic systems by exploiting statistical regularities of natural language.
2. **Mechanical era (1900 to 1945).** Rotor machines such as Enigma implemented extraordinarily large key spaces but were defeated through operator error, structural weaknesses (a letter never encrypts to itself) and industrial-scale cryptanalysis.
3. **Information-theoretic era (1945 to 1976).** Shannon's *Communication Theory of Secrecy Systems* (1949) established the vocabulary of perfect secrecy, confusion and diffusion.
4. **Public-key revolution (1976 to 1985).** Diffie and Hellman introduced the notion of key agreement over a public channel (1976). Rivest, Shamir and Adleman supplied a trapdoor permutation (1977). Goldwasser and Micali formalized semantic security (1982), and the reductionist paradigm was born.
5. **Provable-security era (1985 to present).** Random oracles (Bellare and Rogaway, 1993), authenticated encryption, universal composability (Canetti, 2001), and systematic game-based proofs.
6. **Post-quantum era (1994 onward, operational since 2016).** Shor's algorithm (1994) rendered factoring and discrete logarithms polynomial on a quantum computer. NIST standardized ML-KEM, ML-DSA and SLH-DSA in 2024.

### 1.3 Kerckhoffs's principle and the doctrine of open design

Kerckhoffs (1883) stated that a cryptosystem must remain secure even if everything about it, except the key, is public knowledge. Formally, the adversary is granted full descriptions of the algorithms $`(\mathsf{Gen}, \mathsf{Enc}, \mathsf{Dec})`$ and is denied only the coin tosses of $`\mathsf{Gen}`$. The doctrine has three engineering corollaries:

- **Secrets should be small and replaceable.** A 256-bit key is rotatable; an algorithm embedded in firmware is not.
- **Public scrutiny is a security mechanism.** The AES and SHA-3 competitions subjected candidates to years of adversarial review.
- **Obscurity is not a substitute for entropy.** It may be layered atop sound design but never beneath it.

### 1.4 Taxonomy of primitives

| Family | Keys | Representative objects | Typical hardness basis |
|---|---|---|---|
| Symmetric encryption | One shared key | AES, ChaCha20 | Pseudorandomness of a permutation or stream |
| Hash functions | None | SHA-256, SHA-3, BLAKE3 | Collision, preimage, second-preimage resistance |
| MACs and PRFs | One shared key | HMAC, CMAC, KMAC | PRF security of an underlying compression function or cipher |
| Public-key encryption / KEM | Key pair | RSA-OAEP, ECIES, ML-KEM | Factoring, DLP, LWE |
| Digital signatures | Key pair | RSA-PSS, ECDSA, Ed25519, ML-DSA | Factoring, ECDLP, SIS and LWE |
| Interactive proofs | Statement and witness | Sigma protocols, SNARKs | Knowledge soundness under algebraic assumptions |

> **Relation to PlanIt.** PlanIt's own code relies almost exclusively on the first three rows of the table above (symmetric encryption, hash functions, and MACs and PRFs), instantiated as AES-256-GCM, HMAC-SHA-256, SHA-256 and bcrypt. Its public-key surface is inherited: TLS at the hosting edge and secp256k1 within the Bitcoin protocol. Part VIII develops this observation quantitatively.

---

## 2. Mathematical Preliminaries

### 2.1 Asymptotic conventions and negligibility

A function $`\varepsilon:\mathbb{N}\to\mathbb{R}_{\ge 0}`$ is **negligible** if for every polynomial $`p`$ there exists $`N`$ such that $`\varepsilon(\lambda) < 1/p(\lambda)`$ for all $`\lambda > N`$. We write $`\varepsilon = \mathrm{negl}(\lambda)`$. Negligible functions are closed under addition and under multiplication by any polynomial, which is precisely what makes the notion robust under composition of reductions.

An algorithm is **efficient** if it is a probabilistic polynomial-time (PPT) Turing machine in the security parameter $`\lambda`$, supplied as $`1^\lambda`$.

### 2.2 Modular arithmetic and the ring $`\mathbb{Z}_n`$

For $`n \ge 2`$ the set $`\mathbb{Z}_n = \lbrace 0,1,\dots,n-1\rbrace`$ with addition and multiplication modulo $`n`$ forms a commutative ring. The **group of units** is

```math
\mathbb{Z}_n^{*} = \{\, a \in \mathbb{Z}_n : \gcd(a,n) = 1 \,\}, \qquad \lvert \mathbb{Z}_n^{*} \rvert = \varphi(n) = n \prod_{p \mid n}\left(1 - \frac{1}{p}\right).
```

**Euler's theorem.** For $`a \in \mathbb{Z}_n^{*}`$, $`a^{\varphi(n)} \equiv 1 \pmod n`$. For prime $`p`$ this specializes to Fermat's little theorem, $`a^{p-1} \equiv 1 \pmod p`$.

**Chinese Remainder Theorem.** If $`n = n_1 n_2 \cdots n_k`$ with pairwise coprime factors, the map

```math
\mathbb{Z}_n \;\xrightarrow{\ \sim\ }\; \mathbb{Z}_{n_1} \times \cdots \times \mathbb{Z}_{n_k}, \qquad x \mapsto (x \bmod n_1, \dots, x \bmod n_k)
```

is a ring isomorphism. The inverse is computed by $`x = \sum_i a_i N_i (N_i^{-1} \bmod n_i) \bmod n`$ with $`N_i = n/n_i`$. CRT underlies fast RSA decryption, Garner's algorithm, and, adversarially, the Bellcore fault attack of Section 22.

**Extended Euclidean algorithm.** For integers $`a,b`$ it computes $`u,v`$ with $`ua + vb = \gcd(a,b)`$ in $`\mathcal{O}(\log^2 \max(a,b))`$ bit operations, yielding modular inverses.

### 2.3 Algebraic structures

- A **group** $`(G,\cdot)`$ has closure, associativity, an identity and inverses. A group of order $`n`$ is **cyclic** if it is generated by a single element $`g`$, giving $`G \cong \mathbb{Z}_n`$.
- **Lagrange's theorem** states that the order of any subgroup divides $`\lvert G \rvert`$. Consequently $`\mathrm{ord}(g) \mid \lvert G \rvert`$ for every $`g\in G`$.
- A **finite field** $`\mathbb{F}_q`$ exists iff $`q = p^k`$ for a prime $`p`$. Its multiplicative group $`\mathbb{F}_q^{*}`$ is cyclic of order $`q-1`$.
- **Extension fields** are constructed as $`\mathbb{F}_{p^k} \cong \mathbb{F}_p[X]/(f(X))`$ for an irreducible $`f`$ of degree $`k`$. AES operates in $`\mathbb{F}_{2^8} = \mathbb{F}_2[X]/(X^8+X^4+X^3+X+1)`$, and GCM in $`\mathbb{F}_{2^{128}} = \mathbb{F}_2[X]/(X^{128}+X^7+X^2+X+1)`$.

**Quadratic residuosity.** For an odd prime $`p`$ the Legendre symbol $`\left(\tfrac{a}{p}\right) \equiv a^{(p-1)/2} \pmod p`$ equals $`+1`$ for residues, $`-1`$ for non-residues. The Jacobi symbol extends this to composite moduli and is efficiently computable without the factorization, whereas deciding residuosity modulo $`n=pq`$ is the believed-hard **Quadratic Residuosity Problem** that underlies Goldwasser-Micali encryption.

### 2.4 Probability tools used throughout

**Union bound.** $`\Pr[\bigcup_i A_i] \le \sum_i \Pr[A_i]`$. Nearly every concrete security bound is a union bound over bad events.

**Birthday bound.** Drawing $`q`$ samples uniformly from a set of size $`N`$, the probability of at least one collision satisfies

```math
\Pr[\mathsf{coll}] \;\le\; \binom{q}{2}\frac{1}{N} \;=\; \frac{q(q-1)}{2N}, \qquad \Pr[\mathsf{coll}] \;\ge\; 1 - e^{-q(q-1)/2N}.
```

A collision occurs with probability $`1/2`$ after approximately $`q \approx 1.1774\sqrt{N}`$ draws. For $`N=2^{n}`$ this is $`\approx 2^{n/2}`$, which is why an $`n`$-bit hash offers only $`n/2`$ bits of collision resistance.

**Statistical distance.** For distributions $`X,Y`$ over a finite set $`\mathcal{S}`$,

```math
\Delta(X,Y) = \tfrac{1}{2}\sum_{s\in\mathcal{S}} \bigl\lvert \Pr[X=s] - \Pr[Y=s]\bigr\rvert .
```

Any (even unbounded) distinguisher has advantage at most $`\Delta(X,Y)`$.

**Computational indistinguishability.** Ensembles $`\lbrace X_\lambda\rbrace`$ and $`\lbrace Y_\lambda\rbrace`$ are computationally indistinguishable, written $`X \approx_c Y`$, if for every PPT distinguisher $`\mathcal{D}`$

```math
\bigl\lvert \Pr[\mathcal{D}(X_\lambda)=1] - \Pr[\mathcal{D}(Y_\lambda)=1] \bigr\rvert = \mathrm{negl}(\lambda).
```

### 2.5 One-way functions and the hardness hierarchy

A function $`f:\lbrace 0,1\rbrace ^* \to \lbrace 0,1\rbrace ^*`$ is **one-way** if it is computable in polynomial time yet, for every PPT inverter $`\mathcal{A}`$,

```math
\Pr_{x \leftarrow \{0,1\}^\lambda}\bigl[f(\mathcal{A}(1^\lambda, f(x))) = f(x)\bigr] = \mathrm{negl}(\lambda).
```

The existence of one-way functions implies $`\mathrm{P} \neq \mathrm{NP}`$, so the hypothesis is unconditional-proof-resistant with present mathematics. It is nonetheless **necessary and sufficient** for private-key cryptography: pseudorandom generators (Hastad, Impagliazzo, Levin, Luby), pseudorandom functions (Goldreich, Goldwasser, Micali) and pseudorandom permutations (Luby and Rackoff) are all constructible from it. Public-key encryption seems to demand stronger, structured assumptions (trapdoor functions or lattice problems).

The principal structured assumptions used in practice are collected below, ordered roughly by decreasing strength of the problem (a reduction arrow $`A \Rightarrow B`$ means that solving $`A`$ solves $`B`$).

| Assumption | Statement | Used by |
|---|---|---|
| **Factoring** | Given $`n=pq`$, find $`p,q`$ | Rabin, RSA (via RSA problem) |
| **RSA problem** | Given $`(n,e,c)`$, find $`m`$ with $`m^e \equiv c`$ | RSA |
| **DLP** | Given $`(g, g^x)`$, find $`x`$ | DSA, Schnorr |
| **CDH** | Given $`(g, g^a, g^b)`$, compute $`g^{ab}`$ | Diffie-Hellman |
| **DDH** | Distinguish $`(g^a,g^b,g^{ab})`$ from $`(g^a,g^b,g^c)`$ | ElGamal IND-CPA |
| **ECDLP** | DLP in an elliptic curve group | ECDH, ECDSA, EdDSA |
| **LWE / M-LWE** | Distinguish $`(\mathbf{A},\mathbf{As}+\mathbf{e})`$ from uniform | ML-KEM, ML-DSA |
| **SIS / M-SIS** | Find short $`\mathbf{x}\neq 0`$ with $`\mathbf{Ax}=0 \bmod q`$ | Lattice signatures |

The chain $`\mathrm{DLP} \Leftarrow \mathrm{CDH} \Leftarrow \mathrm{DDH}`$ (in terms of what is solved) shows that DDH is the strongest assumption of the three.

### 2.6 Computational complexity of the key algorithms

| Operation | Complexity (bit operations) |
|---|---|
| Schoolbook multiplication of $`k`$-bit integers | $`\mathcal{O}(k^2)`$ |
| Karatsuba | $`\mathcal{O}(k^{\log_2 3})`$ |
| Modular exponentiation $`a^e \bmod n`$, square-and-multiply | $`\mathcal{O}(k^3)`$ schoolbook |
| Primality, Miller-Rabin with $`t`$ rounds | $`\mathcal{O}(t k^3)`$, error $`\le 4^{-t}`$ |
| Primality, AKS (deterministic) | $`\tilde{\mathcal{O}}(k^{6})`$ |
| Generic DLP in group of order $`n`$ (BSGS, Pollard rho) | $`\mathcal{O}(\sqrt{n})`$ |
| Factoring by the General Number Field Sieve | $`L_n[\tfrac13,\, (64/9)^{1/3}]`$ |

where the subexponential function is defined as

```math
L_n[\alpha, c] = \exp\!\Bigl((c+o(1))\,(\ln n)^{\alpha}\,(\ln\ln n)^{1-\alpha}\Bigr).
```

---

## 3. Information-Theoretic Security

Information-theoretic (unconditional) security makes no assumption about adversarial computation. It is achievable but, as Shannon proved, only at a prohibitive key-management cost.

### 3.1 Entropy measures

For a discrete random variable $`X`$ with mass function $`p`$:

```math
H(X) = -\sum_x p(x)\log_2 p(x), \qquad
H_\infty(X) = -\log_2 \max_x p(x), \qquad
G(X) = \sum_{i\ge 1} i\, p_{(i)} .
```

These are Shannon entropy, **min-entropy**, and **guessing entropy** (with probabilities sorted so that $`p_{(1)}\ge p_{(2)}\ge\cdots`$). They satisfy $`H_\infty(X) \le H(X) \le \log_2\lvert \mathcal{X}\rvert`$. Cryptographic security is governed by **min-entropy**, because an adversary guesses the most likely value first. Massey's inequality relates guessing to Shannon entropy when $`H(X)\ge 2`$:

```math
G(X) \;\ge\; 2^{H(X)-2} + 1.
```

For a uniformly random string over an alphabet of size $`a`$ and length $`n`$, all three measures coincide at $`n\log_2 a`$ bits (with $`G = (a^n+1)/2`$).

### 3.2 Perfect secrecy

An encryption scheme $`(\mathsf{Gen},\mathsf{Enc},\mathsf{Dec})`$ over message space $`\mathcal{M}`$ has **perfect secrecy** if for every distribution on $`\mathcal{M}`$, every $`m \in\mathcal{M}`$ and every ciphertext $`c`$ with $`\Pr[C=c]>0`$,

```math
\Pr[M=m \mid C=c] = \Pr[M=m].
```

Equivalently, $`I(M;C)=0`$, i.e. the mutual information vanishes.

**Theorem (Shannon, 1949).** Perfect secrecy implies $`\lvert\mathcal{K}\rvert \ge \lvert\mathcal{M}\rvert`$.

*Proof sketch.* Fix a ciphertext $`c`$ with positive probability and let $`\mathcal{M}(c)=\lbrace \mathsf{Dec}_k(c):k\in\mathcal{K}\rbrace`$. If $`\lvert\mathcal{K}\rvert<\lvert\mathcal{M}\rvert`$ then $`\lvert\mathcal{M}(c)\rvert<\lvert\mathcal{M}\rvert`$, so some $`m'\notin\mathcal{M}(c)`$ has $`\Pr[M=m'\mid C=c]=0\neq\Pr[M=m']`$, a contradiction. $`\square`$

### 3.3 The one-time pad

For $`\mathcal{M}=\mathcal{K}=\mathcal{C}=\lbrace 0,1\rbrace ^\ell`$ define $`\mathsf{Enc}_k(m)=m\oplus k`$. For any $`m,c`$ exactly one key ($`k=m\oplus c`$) maps $`m`$ to $`c`$, so

```math
\Pr[C=c\mid M=m] = \Pr[K=m\oplus c] = 2^{-\ell},
```

independent of $`m`$. The scheme is perfectly secret. Its limitations are structural: the key must be as long as the message, uniformly random, and used **once**. Reuse yields $`c_1\oplus c_2=m_1\oplus m_2`$, the exact failure mode exploited in the Venona decrypts and, in a modern guise, in nonce reuse for stream-cipher-based AEAD.

### 3.4 Unicity distance

Shannon quantified how much ciphertext an adversary requires before the key is, in principle, uniquely determined. With key entropy $`H(K)`$ and per-character language redundancy $`D=\log_2\lvert\Sigma\rvert - H_L`$,

```math
U \;=\; \frac{H(K)}{D}.
```

For a monoalphabetic substitution over English ($`\lvert\Sigma\rvert=26`$, $`H_L\approx 1.5`$ bits/char so $`D\approx 3.2`$), $`H(K)=\log_2(26!)\approx 88.4`$ bits, hence $`U\approx 27.6`$ characters. This explains why short cryptograms are ambiguous and longer ones are trivially solved, and it illustrates the broader lesson that **a large key space does not imply security when the plaintext is redundant**.

### 3.5 Randomness extraction and the leftover hash lemma

Real entropy sources are imperfect. A **strong randomness extractor** converts a weak source into near-uniform bits. Let $`\mathcal{H}`$ be a 2-universal family of hash functions $`h:\lbrace 0,1\rbrace ^n\to\lbrace 0,1\rbrace ^m`$, i.e. $`\Pr_{h}[h(x)=h(x')]\le 2^{-m}`$ for $`x\neq x'`$.

**Leftover Hash Lemma.** If $`H_\infty(X)\ge k`$ then

```math
\Delta\bigl((h, h(X)),\ (h, U_m)\bigr) \;\le\; \tfrac12\sqrt{2^{\,m-k}} .
```

Choosing $`m = k - 2\log_2(1/\varepsilon)`$ guarantees statistical distance at most $`\varepsilon/2`$. This is the theoretical justification for the *Extract* step of HKDF and for conditioning raw hardware entropy through a hash before use.

### 3.6 Secret sharing

Shamir's $`(t,n)`$ threshold scheme embeds a secret $`s\in\mathbb{F}_p`$ in a random polynomial of degree $`t-1`$:

```math
f(x) = s + a_1x + \cdots + a_{t-1}x^{t-1}, \qquad a_i \xleftarrow{R}\mathbb{F}_p,
```

and issues shares $`(x_i, f(x_i))`$ for distinct nonzero $`x_i`$. Any $`t`$ shares recover $`s`$ by Lagrange interpolation,

```math
s = f(0) = \sum_{i\in S} y_i \prod_{\substack{j\in S\\ j\neq i}} \frac{x_j}{x_j - x_i} \pmod p,
```

whereas any $`t-1`$ shares are statistically independent of $`s`$ (each candidate secret is consistent with exactly one completion polynomial). The scheme is perfectly secret, linear, and homomorphic under share addition, properties exploited by threshold signatures and multiparty computation.

### 3.7 Unconditionally secure authentication

Wegman and Carter (1981) showed that authentication also admits an information-theoretic treatment. With an $`\varepsilon`$-almost-strongly-universal family $`\lbrace h_k\rbrace`$ and a one-time pad $`r`$ for the tag,

```math
\tau = h_k(m)\oplus r
```

is forgery-resistant with probability at most $`\varepsilon`$ against even a computationally unbounded adversary, provided $`(k,r)`$ is used once. **Poly1305 and GMAC are direct descendants**: they instantiate $`h_k`$ as polynomial evaluation over a large field and derive $`r`$ from a block cipher or stream cipher, trading unconditional security for key reuse under a computational assumption.

---

## 4. Provable Security and the Reductionist Methodology

### 4.1 The reductionist paradigm

Modern cryptography replaces the question *"is this scheme secure?"* with *"is this scheme at least as hard to break as a well-studied problem $`\Pi`$?"* A **security reduction** transforms any adversary $`\mathcal{A}`$ against scheme $`S`$ into an algorithm $`\mathcal{B}`$ against problem $`\Pi`$ such that

```math
\mathrm{Adv}^{\Pi}(\mathcal{B}) \;\ge\; \frac{1}{\ell}\,\mathrm{Adv}^{S}(\mathcal{A}) - \delta,
```

with $`\mathcal{B}`$'s running time $`t' \approx t + \mathrm{poly}`$. The factor $`\ell`$ is the **tightness loss**. A reduction with large $`\ell`$ is formally valid but forces larger parameters to compensate, a phenomenon that explains certain disagreements between theoretical and recommended key sizes.

### 4.2 Security games

Properties are defined by experiments played between a challenger and an adversary. The two most consequential are:

**IND-CPA.** The challenger samples $`k\leftarrow\mathsf{Gen}`$ and a bit $`b\xleftarrow{R}\lbrace 0,1\rbrace`$. The adversary submits pairs $`(m_0,m_1)`$ of equal length, receives $`\mathsf{Enc}_k(m_b)`$, may repeat, and outputs a guess $`b'`$. The advantage is

```math
\mathrm{Adv}^{\text{ind-cpa}}_\Pi(\mathcal{A}) = \Bigl\lvert \Pr[b'=b] - \tfrac12 \Bigr\rvert \cdot 2 .
```

**IND-CCA2.** As above, with additional access to a decryption oracle on any ciphertext except the challenge. This is the standard target for modern encryption because it captures active attackers and rules out malleability.

**EUF-CMA.** For signatures and MACs: after adaptively obtaining tags on messages of its choice, the adversary must output a valid tag for a **new** message. The strong variant (**sEUF-CMA**) additionally forbids a new tag on an old message.

**Authenticated encryption** is characterized by the conjunction IND-CPA $`\wedge`$ INT-CTXT (ciphertext integrity), which implies IND-CCA2.

### 4.3 PRFs, PRPs and the switching lemma

A **pseudorandom function** family $`\lbrace F_k\rbrace`$ is secure if no efficient adversary distinguishes $`F_k`$ from a uniformly random function $`f`$:

```math
\mathrm{Adv}^{\text{prf}}_F(\mathcal{A}) = \Bigl\lvert \Pr[\mathcal{A}^{F_k}=1] - \Pr[\mathcal{A}^{f}=1]\Bigr\rvert .
```

A **pseudorandom permutation** replaces $`f`$ by a random permutation $`\pi`$. A block cipher is modelled as a PRP. The **PRP/PRF switching lemma** bounds the cost of treating a PRP as a PRF: for an $`n`$-bit block and $`q`$ queries,

```math
\bigl\lvert \Pr[\mathcal{A}^{\pi}=1]-\Pr[\mathcal{A}^{f}=1]\bigr\rvert \;\le\; \frac{q(q-1)}{2^{n+1}} .
```

This is the origin of the **birthday-bound limit** on all block-cipher modes: with $`n=128`$, security erodes meaningfully only near $`q\approx 2^{64}`$ blocks, whereas with $`n=64`$ (3DES, Blowfish) it erodes near $`2^{32}`$ blocks, which is the Sweet32 attack.

### 4.4 Hybrid arguments

To prove $`X_0\approx_c X_m`$ it suffices to exhibit a chain $`X_0\approx_c X_1\approx_c\cdots\approx_c X_m`$, whence

```math
\mathrm{Adv}(X_0,X_m) \;\le\; \sum_{i=1}^{m}\mathrm{Adv}(X_{i-1},X_i).
```

The hybrid argument is the workhorse for proving that multi-message security follows from single-message security, at a loss of a factor $`m`$. Its *concrete* consequence is that using one key for $`2^{40}`$ messages costs forty bits of security margin in the worst case.

### 4.5 Idealized models

| Model | Idealization | Strength | Criticism |
|---|---|---|---|
| **Standard model** | No idealization | Strongest guarantee | Efficient constructions are often unavailable |
| **Random Oracle Model (ROM)** | $`H`$ is a truly random function accessible by oracle | Enables tight, efficient proofs (OAEP, PSS, Fiat-Shamir) | Canetti, Goldreich and Halevi (1998) exhibit contrived schemes secure in ROM and insecure under every instantiation |
| **Ideal Cipher Model** | $`E_k`$ is an independent random permutation per key | Analysis of Even-Mansour, hash constructions | Same style of criticism |
| **Generic Group Model** | Group elements are opaque handles | Lower bounds of $`\Omega(\sqrt{n})`$ for DLP | Real groups have structure (index calculus on $`\mathbb{F}_p^*`$) |
| **Algebraic Group Model** | Adversary outputs group elements with explicit representations | Proofs for SNARKs, BLS | Stronger than generic group model assumptions |

In practice, ROM proofs are widely accepted heuristics: a scheme provably secure in ROM and instantiated with a well-designed hash has, to date, never been broken solely through the instantiation.

### 4.6 Universal composability

The **UC framework** (Canetti, 2001) defines security by indistinguishability between a real protocol execution and an interaction with an *ideal functionality* $`\mathcal{F}`$, in the presence of an environment $`\mathcal{Z}`$ that orchestrates everything. A protocol $`\pi`$ UC-realizes $`\mathcal{F}`$ if for every real adversary $`\mathcal{A}`$ there exists a simulator $`\mathcal{S}`$ with

```math
\mathrm{EXEC}_{\pi,\mathcal{A},\mathcal{Z}} \;\approx_c\; \mathrm{EXEC}_{\mathcal{F},\mathcal{S},\mathcal{Z}} \quad \text{for all PPT } \mathcal{Z}.
```

The **composition theorem** then guarantees that a UC-secure subprotocol can be substituted for its ideal functionality inside a larger protocol without loss. This is the formal justification for modular protocol design and, equally, a warning: **security proofs for primitives do not compose automatically into secure protocols** unless the composition is itself analysed.

### 4.7 Concrete versus asymptotic security

Asymptotic statements ("negligible in $`\lambda`$") do not prescribe parameters. Engineering requires **concrete bounds** of the form

```math
\mathrm{Adv}(\mathcal{A}) \;\le\; \frac{t}{2^{\lambda}} + \frac{q^2}{2^{n}} + \cdots,
```

where $`t`$ is adversarial work and $`q`$ the number of oracle queries. The standard convention defines a primitive to have **$`\lambda`$ bits of security** if the best known attack requires $`\approx 2^{\lambda}`$ elementary operations. Appendix B tabulates equivalences across families.

> **Relation to PlanIt.** Concrete security is how PlanIt's AES-256-GCM usage is judged in Section 26. The relevant bound is the random-IV collision probability $`q^2/2^{97}`$ (96-bit IVs) derived from the birthday inequality of Section 2.4, together with the switching-lemma term above.

---

# Part II. Symmetric Cryptography

## 5. Block Ciphers

### 5.1 Definition and design philosophy

A **block cipher** is a keyed family of permutations $`E:\lbrace 0,1\rbrace ^{\kappa}\times\lbrace 0,1\rbrace ^{n}\to\lbrace 0,1\rbrace ^{n}`$ such that each $`E_K=E(K,\cdot)`$ is a bijection with efficiently computable inverse $`E_K^{-1}`$. Shannon's heuristics of **confusion** (a complex relationship between key and ciphertext) and **diffusion** (dissipation of plaintext statistics across the ciphertext) govern all practical designs, which iterate a *round function* $`R`$ with independent *round keys* $`K_1,\dots,K_r`$ derived by a key schedule:

```math
E_K(P) = R_{K_r}\circ R_{K_{r-1}}\circ\cdots\circ R_{K_1}(P).
```

Two structural templates dominate.

**Feistel networks.** The state is split into halves $`(L_i,R_i)`$ and updated by

```math
L_{i} = R_{i-1}, \qquad R_{i} = L_{i-1}\oplus F(R_{i-1},K_i).
```

Invertibility holds for *arbitrary* $`F`$, since $`L_{i-1}=R_i\oplus F(L_i,K_i)`$. Luby and Rackoff proved that three rounds with independent random round functions yield a secure PRP against chosen-plaintext adversaries, and four rounds yield a strong PRP secure against chosen-ciphertext adversaries. DES, Blowfish and Camellia are Feistel designs.

**Substitution-permutation networks (SPN).** Each round applies a layer of nonlinear substitution boxes followed by a linear diffusion layer and key addition. SPNs are inherently parallel and underlie AES.

### 5.2 The Data Encryption Standard

DES has a 64-bit block, 56-bit key and 16 Feistel rounds with an expansion, eight 6-to-4-bit S-boxes and a permutation inside $`F`$. Its principal liabilities are quantitative:

- **Key size.** Exhaustive search costs $`2^{55}`$ expected trials, practical since the late 1990s.
- **Block size.** With $`n=64`$ the birthday bound reaches $`2^{32}`$ blocks (about 32 GiB), enabling the *Sweet32* plaintext-recovery attack against CBC.
- **Meet-in-the-middle on double encryption.** For $`E_{K_2}(E_{K_1}(P))`$ the adversary tabulates $`E_{k}(P)`$ for all $`k`$ and matches against $`E^{-1}_{k'}(C)`$. Time $`\approx 2^{\kappa}`$ and memory $`\approx 2^{\kappa}`$ replace the naive $`2^{2\kappa}`$, so 2DES offers only about 57 bits. Triple DES (EDE) retains an effective strength of $`2^{112}`$ at best, and is deprecated.

### 5.3 The Advanced Encryption Standard

AES (Rijndael, Daemen and Rijmen) is an SPN with block size $`n=128`$ and key size $`\kappa\in\lbrace 128,192,256\rbrace`$ giving $`r\in\lbrace 10,12,14\rbrace`$ rounds. The 16-byte state is a $`4\times4`$ matrix over $`\mathbb{F}_{2^8}=\mathbb{F}_2[X]/(X^8+X^4+X^3+X+1)`$. One round comprises four operations.

**SubBytes.** Each byte $`x`$ is replaced by

```math
S(x) = A\cdot x^{-1} \oplus \mathtt{0x63}, \qquad x^{-1}:=x^{254}\ \text{in}\ \mathbb{F}_{2^8}\ (0^{-1}:=0),
```

where $`A`$ is a fixed $`8\times8`$ circulant matrix over $`\mathbb{F}_2`$. The field-inversion core was chosen for its optimal resistance to differential and linear attacks: the maximum differential probability is $`4/256=2^{-6}`$ and the maximum absolute linear correlation is $`2^{-3}`$.

**ShiftRows.** Row $`i`$ of the state is cyclically rotated left by $`i`$ positions, ensuring that the four bytes of a column are spread across four distinct columns after one round.

**MixColumns.** Each column $`(s_0,s_1,s_2,s_3)^{\top}`$ is multiplied by a fixed Maximum Distance Separable (MDS) matrix:

```math
\begin{pmatrix} s_0'\\ s_1'\\ s_2'\\ s_3' \end{pmatrix}
=
\begin{pmatrix}
2 & 3 & 1 & 1\\
1 & 2 & 3 & 1\\
1 & 1 & 2 & 3\\
3 & 1 & 1 & 2
\end{pmatrix}
\begin{pmatrix} s_0\\ s_1\\ s_2\\ s_3 \end{pmatrix}
\quad\text{over }\mathbb{F}_{2^8}.
```

The MDS property gives a **branch number** of 5: the sum of active bytes at the input and output of MixColumns is at least five whenever the input is nonzero.

**AddRoundKey.** The state is XORed with the round key.

**Key schedule.** Words $`w_i\in\mathbb{F}_2^{32}`$ are produced by $`w_i = w_{i-N_k}\oplus T(w_{i-1})`$ at positions divisible by $`N_k`$ (where $`T=\mathrm{SubWord}\circ\mathrm{RotWord}\ \oplus\ \mathrm{Rcon}_{i/N_k}`$ and $`\mathrm{Rcon}_j = X^{\,j-1}\in\mathbb{F}_{2^8}`$), and by $`w_i=w_{i-N_k}\oplus w_{i-1}`$ otherwise.

**Wide-trail strategy.** The branch number bound implies that any four-round trail contains at least $`25`$ active S-boxes. Combining with the S-box bounds yields

```math
\mathrm{DP}_{\max}^{(4\text{ rounds})} \le (2^{-6})^{25} = 2^{-150},
\qquad
\lvert \mathrm{LC}\rvert_{\max}^{(4\text{ rounds})}\le (2^{-3})^{25} = 2^{-75},
```

which is why AES is provably resistant to classical differential and linear cryptanalysis already after a small number of rounds. The best published single-key attacks (biclique, Bogdanov, Khovratovich and Rechberger, 2011) reduce the complexity of full AES-256 only marginally (to about $`2^{254.4}`$), which is of no practical relevance.

### 5.4 Cryptanalytic techniques

| Technique | Principle | Data requirement |
|---|---|---|
| **Exhaustive search** | Enumerate $`2^{\kappa}`$ keys | Negligible |
| **Differential** (Biham-Shamir) | Track $`\Pr[\Delta_{\text{out}}\mid\Delta_{\text{in}}]`$ through rounds | DES: $`\approx 2^{47}`$ chosen plaintexts |
| **Linear** (Matsui) | Exploit biased parity relations $`\bigoplus_i P_i\oplus\bigoplus_j C_j = \bigoplus_k K_k`$ with bias $`\varepsilon`$ | DES: $`\approx 2^{43}`$ known plaintexts, data $`\propto \varepsilon^{-2}`$ |
| **Integral / Square** | Track balanced multisets | Few rounds |
| **Related-key** | Exploit structured key relations | Not relevant to correctly used keys |
| **Algebraic** | Solve multivariate quadratic systems | Not effective on full AES |

> **Relation to PlanIt.** PlanIt uses AES with a 256-bit key through Node's OpenSSL-backed `crypto.createCipheriv('aes-256-gcm', ...)`. The mathematical content above is therefore *inherited without reimplementation*, which is the single most important cryptographic engineering decision a product team can make.

---

## 6. Modes of Operation and Authenticated Encryption

A block cipher encrypts exactly one block. A **mode of operation** extends it to messages of arbitrary length and endows it with a security notion. The choice of mode, far more than the choice of cipher, determines real-world security.

### 6.1 Classical confidentiality-only modes

| Mode | Equation | Principal pathologies |
|---|---|---|
| **ECB** | $`C_i=E_K(P_i)`$ | Deterministic: equal blocks leak equality (the "ECB penguin"). Never IND-CPA. |
| **CBC** | $`C_i=E_K(P_i\oplus C_{i-1}),\ C_0=\mathrm{IV}`$ | Requires unpredictable IV. Malleable. Padding-oracle attacks (Vaudenay, 2002). Birthday-bound $`\approx \sigma^2/2^{n}`$ in $`\sigma`$ blocks. |
| **CTR** | $`C_i=P_i\oplus E_K(N\,\Vert\, i)`$ | Nonce reuse is catastrophic: $`C\oplus C'=P\oplus P'`$. Malleable at bit level. |
| **CFB / OFB** | Feedback of ciphertext / keystream | Largely superseded. |
| **XTS** | $`C_i = E_K(P_i\oplus T_i)\oplus T_i,\ T_i=E_{K'}(\text{sector})\cdot\alpha^i`$ | Narrow-block tweakable mode for disks. No authentication. |

All of the above provide **no integrity**. Applying them without a MAC is the defining anti-pattern of historical cryptographic engineering.

### 6.2 The generic composition problem

Bellare and Namprempre (2000) analysed three ways of combining an encryption scheme $`\mathsf{Enc}`$ with a MAC $`\mathsf{Mac}`$:

| Composition | Construction | Verdict |
|---|---|---|
| Encrypt-and-MAC | $`\mathsf{Enc}(m)\,\Vert\,\mathsf{Mac}(m)`$ | Insecure in general (tag may leak plaintext, as in early SSH). |
| MAC-then-Encrypt | $`\mathsf{Enc}(m\,\Vert\,\mathsf{Mac}(m))`$ | Fragile; enables padding-oracle classes (TLS 1.0 to 1.2 CBC suites). |
| **Encrypt-then-MAC** | $`c=\mathsf{Enc}(m),\ \mathsf{Mac}(c)`$ | **Generically secure** (IND-CCA2 and INT-CTXT). |

### 6.3 Authenticated Encryption with Associated Data (AEAD)

An AEAD scheme is a pair $`(\mathsf{Enc},\mathsf{Dec})`$ with the syntax

```math
(C,T)=\mathsf{Enc}_K(N,A,P),\qquad P\ \text{or}\ \bot=\mathsf{Dec}_K(N,A,C,T),
```

where $`N`$ is a nonce and $`A`$ is **associated data**: information authenticated but not encrypted (headers, record identifiers). Security is the conjunction of IND-CPA (with nonce-respecting adversaries) and INT-CTXT. Modern standardized AEADs include AES-GCM, ChaCha20-Poly1305, AES-CCM, OCB3 and the nonce-misuse-resistant AES-GCM-SIV.

### 6.4 Galois/Counter Mode in full

For key $`K\in\lbrace 0,1\rbrace ^{256}`$, 96-bit nonce $`N`$, associated data $`A`$ and plaintext $`P=P_1\Vert\cdots\Vert P_m`$:

```math
H = E_K(0^{128}), \qquad J_0 = N\,\Vert\,0^{31}1, \qquad C_i = P_i\oplus E_K\bigl(\mathrm{inc}_{32}^{\,i}(J_0)\bigr).
```

Authentication evaluates a polynomial in the secret point $`H`$ over $`\mathbb{F}_{2^{128}}=\mathbb{F}_2[X]/(X^{128}+X^7+X^2+X+1)`$:

```math
\mathrm{GHASH}_H(A,C)=\sum_{i=1}^{\ell} X_i\cdot H^{\ell-i+1}, \qquad T = E_K(J_0)\oplus \mathrm{GHASH}_H(A,C),
```

where $`X_1,\dots,X_\ell`$ are the 128-bit blocks of $`A\Vert\mathrm{pad}\Vert C\Vert\mathrm{pad}\Vert[\lvert A\rvert]_{64}\Vert[\lvert C\rvert]_{64}`$. When the IV is not 96 bits, $`J_0`$ is instead defined as $`\mathrm{GHASH}_H(\mathrm{IV}\,\Vert\,\mathrm{pad}\,\Vert\,[\lvert\mathrm{IV}\rvert]_{128})`$.

**Concrete security (McGrew and Viega; Iwata, Ohashi, Minematsu).** For an adversary making $`q_e`$ encryption queries and $`q_v`$ forgery attempts, with $`\sigma`$ total blocks and $`\ell`$ the maximum message length in blocks,

```math
\mathrm{Adv}^{\text{ind-cpa}}_{\text{GCM}}\ \lesssim\ \frac{\sigma^2}{2^{129}}+\mathrm{Adv}^{\text{prp}}_{E},\qquad
\mathrm{Adv}^{\text{auth}}_{\text{GCM}}\ \lesssim\ \frac{q_v\,\ell}{2^{128}}+\mathrm{Adv}^{\text{prp}}_{E}.
```

**Nonce misuse.** If a nonce repeats under one key, two consequences follow. First, $`C\oplus C'=P\oplus P'`$ leaks plaintext relationships. Second, the forgery polynomial $`\mathrm{GHASH}`$ difference has $`H`$ as a root, so $`H`$ is recoverable by factoring a degree-$`\ell`$ polynomial over $`\mathbb{F}_{2^{128}}`$ (Joux's "forbidden attack"), after which arbitrary forgeries are possible. NIST SP 800-38D therefore limits random 96-bit IV usage to $`2^{32}`$ invocations per key, giving collision probability

```math
\Pr[\text{IV collision}]\ \le\ \binom{2^{32}}{2}2^{-96}\ \approx\ 2^{-33}.
```

### 6.5 ChaCha20-Poly1305 and misuse-resistant designs

ChaCha20-Poly1305 (RFC 8439) pairs a 256-bit-key stream cipher (Section 7) with a one-time authenticator. Its principal virtue is constant-time performance on hardware lacking AES acceleration. **AES-GCM-SIV** (RFC 8452) derives a synthetic IV from the message through a POLYVAL hash, so a nonce repetition leaks only the equality of identical $`(A,P)`$ pairs rather than collapsing authentication. This is the **deterministic AEAD** security notion (DAE, Rogaway and Shrimpton, 2006) generalized to nonce-misuse resistance.

### 6.6 Key wrapping, deterministic encryption and format preservation

- **Key wrap** (AES-KW, AES-KWP) provides deterministic authenticated encryption for key material, where nonce management would be a liability.
- **Format-preserving encryption** (FF1, FF3-1) encrypts, say, a 16-digit number to a 16-digit number. It leaks equality for fixed tweaks and carries domain-size restrictions, so it should be employed only where schema constraints demand it.
- **Blind indices.** Deterministic keyed hashing $`\mathrm{HMAC}_{K_{\text{idx}}}(x)`$ enables equality search over encrypted fields at the price of leaking equality patterns.

> **Relation to PlanIt.** `backend/services/payments/fieldCrypto.js` is a textbook AEAD deployment: 96-bit random IV, 128-bit tag, and a record identifier bound through the associated data $`A`$. `backend/models/PlatformAnalytics.js` uses a blind-index construction in precisely the sense above. Both are analysed quantitatively in Section 26.

---

## 7. Stream Ciphers

A **stream cipher** expands a short key (and nonce) into a long keystream $`Z`$ and encrypts by $`C=P\oplus Z`$. Its security notion is that $`Z`$ be computationally indistinguishable from uniform bits, i.e. that the generator be a **pseudorandom generator** (PRG).

### 7.1 Linear feedback shift registers

An LFSR of length $`L`$ with connection polynomial $`c(X)=1+c_1X+\cdots+c_LX^L`$ produces $`s_{t}=\bigoplus_{i=1}^{L}c_i s_{t-i}`$. With a primitive connection polynomial the period is $`2^L-1`$. LFSRs are **linearly predictable**: the Berlekamp-Massey algorithm recovers the entire register from $`2L`$ output bits in $`\mathcal{O}(L^2)`$ operations. Secure designs must therefore inject nonlinearity (filter generators, combiners, NLFSRs), though correlation attacks (Siegenthaler) and algebraic attacks have broken many such designs (A5/1, E0, Crypto1).

### 7.2 RC4 and its legacy

RC4 maintains a 256-byte permutation. The first output bytes are statistically biased (Mantin and Shamir: $`\Pr[Z_2=0]\approx 2/256`$, twice the uniform value), and the Fluhrer-Mantin-Shamir attack destroyed WEP. RC4 was prohibited in TLS in 2015 (RFC 7465).

### 7.3 ChaCha20

ChaCha20 (Bernstein, 2008) is an **ARX** design (addition, rotation, XOR), which yields inherently constant-time implementations. The 512-bit state is a $`4\times4`$ matrix of 32-bit words: four constants, eight key words, a block counter and a nonce. The quarter-round on words $`(a,b,c,d)`$ is

```math
\begin{aligned}
a &\leftarrow a+b, & d &\leftarrow (d\oplus a)\lll 16,\\
c &\leftarrow c+d, & b &\leftarrow (b\oplus c)\lll 12,\\
a &\leftarrow a+b, & d &\leftarrow (d\oplus a)\lll 8,\\
c &\leftarrow c+d, & b &\leftarrow (b\oplus c)\lll 7.
\end{aligned}
```

Twenty rounds consist of ten *double rounds* alternating column and diagonal quarter-rounds; the keystream block is the final state added word-wise to the initial state (the feed-forward that renders the transform non-invertible).

### 7.4 Poly1305

Poly1305 is a Wegman-Carter authenticator over the prime field $`\mathbb{F}_p`$, $`p=2^{130}-5`$. Given a clamped 128-bit evaluation point $`r`$ and pad $`s`$, message blocks $`c_1,\dots,c_q`$ (each with a $`2^{8\cdot\text{len}}`$ marker bit appended) yield

```math
\tau = \Bigl(\sum_{i=1}^{q} c_i\, r^{\,q-i+1}\bmod p\Bigr)+s \pmod{2^{128}}.
```

The forgery probability for a message of $`q`$ blocks is at most $`8q/2^{106}`$ per attempt, and $`(r,s)`$ **must be unique per message**. This is guaranteed in ChaCha20-Poly1305 by deriving $`(r,s)`$ from the first keystream block (counter $`0`$) under a fresh nonce.

---

## 8. Cryptographic Hash Functions

### 8.1 Security properties

A hash $`H:\lbrace 0,1\rbrace ^*\to\lbrace 0,1\rbrace ^n`$ should satisfy, with the best generic attack costs shown:

| Property | Requirement | Generic classical cost | Generic quantum cost |
|---|---|---|---|
| **Preimage resistance** | Given $`y`$, finding $`x`$ with $`H(x)=y`$ is hard | $`2^{n}`$ | $`2^{n/2}`$ (Grover) |
| **Second-preimage resistance** | Given $`x`$, finding $`x'\neq x`$ with $`H(x)=H(x')`$ is hard | $`2^{n}`$ | $`2^{n/2}`$ |
| **Collision resistance** | Finding any $`x\neq x'`$ with $`H(x)=H(x')`$ is hard | $`2^{n/2}`$ (birthday) | $`2^{n/3}`$ (Brassard-Hoyer-Tapp, with large memory) |

Collision resistance implies second-preimage resistance, which in turn implies preimage resistance *for functions with sufficient compression*. The converse implications fail.

### 8.2 Merkle-Damgard construction

Pad the message $`M`$ with a single $`1`$ bit, zeros, and a 64- or 128-bit encoding of $`\lvert M\rvert`$ (**Merkle-Damgard strengthening**). Split into blocks $`M_1,\dots,M_k`$ and iterate a compression function $`f`$:

```math
h_0=\mathrm{IV},\qquad h_i=f(h_{i-1},M_i),\qquad H(M)=h_k.
```

**Theorem (Merkle; Damgard).** If $`f`$ is collision resistant then $`H`$ is collision resistant.

**Structural weaknesses.**
- **Length extension.** Given $`H(M)`$ and $`\lvert M\rvert`$ but not $`M`$, one may compute $`H(M\,\Vert\,\mathrm{pad}\,\Vert\,M')`$ by resuming iteration from $`h_k`$. Hence the naive MAC $`H(K\Vert M)`$ is forgeable, which motivated HMAC.
- **Multicollisions (Joux, 2004).** Finding $`2^{t}`$ colliding messages costs only $`t\cdot 2^{n/2}`$, undermining the cascade $`H_1\Vert H_2`$ as a means of amplifying security.

### 8.3 SHA-2

SHA-256 processes 512-bit blocks through 64 rounds over eight 32-bit words $`(a,b,\dots,h)`$. With schedule words $`W_t`$ and round constants $`K_t`$:

```math
\begin{aligned}
T_1 &= h + \Sigma_1(e) + \mathrm{Ch}(e,f,g) + K_t + W_t,\\
T_2 &= \Sigma_0(a)+\mathrm{Maj}(a,b,c),
\end{aligned}
```

with

```math
\mathrm{Ch}(x,y,z)=(x\wedge y)\oplus(\lnot x\wedge z),\quad
\mathrm{Maj}(x,y,z)=(x\wedge y)\oplus(x\wedge z)\oplus(y\wedge z),
```

```math
\Sigma_0(x)=\mathrm{ROTR}^{2}(x)\oplus\mathrm{ROTR}^{13}(x)\oplus\mathrm{ROTR}^{22}(x),\quad
\Sigma_1(x)=\mathrm{ROTR}^{6}(x)\oplus\mathrm{ROTR}^{11}(x)\oplus\mathrm{ROTR}^{25}(x).
```

SHA-256 offers $`128`$ bits of collision resistance. SHA-512/256 and SHA-384 are *truncated-output* variants that, by hiding part of the chaining value, **are immune to length extension**.

### 8.4 SHA-3 and the sponge construction

Keccak (Bertoni, Daemen, Peeters, Van Assche) abandons Merkle-Damgard in favour of a **sponge** operating on a permutation $`f`$ of $`b=r+c`$ bits, where $`r`$ is the **rate** and $`c`$ the **capacity**. The *absorbing* phase XORs $`r`$-bit message blocks into the state and applies $`f`$; the *squeezing* phase extracts $`r`$ bits at a time. For the standardized SHA3-256, $`b=1600`$, $`r=1088`$, $`c=512`$ and $`f=\text{Keccak-}f[1600]`$.

**Security (flat sponge claim).** Against generic attacks,

```math
\text{collision resistance}\ \approx\ 2^{\min(n/2,\ c/2)},\qquad
\text{preimage resistance}\ \approx\ 2^{\min(n,\ c/2)},
```

and indifferentiability from a random oracle holds up to roughly $`q^2/2^{c+1}`$ queries. Because the capacity is never output, **length extension is structurally impossible**. The same permutation yields the extendable-output functions SHAKE128 and SHAKE256, and keyed constructions KMAC and cSHAKE.

### 8.5 Other modern designs

**BLAKE2 and BLAKE3** are ARX designs derived from ChaCha, optimized for speed. BLAKE3 organizes input into a Merkle tree, permitting unbounded parallelism and incremental verification.

### 8.6 Merkle trees and authenticated data structures

For leaves $`\ell_1,\dots,\ell_{2^d}`$ define node values $`v_{i}^{(0)}=H(0x00\Vert\ell_i)`$ and $`v^{(j+1)}_i=H(0x01\Vert v^{(j)}_{2i-1}\Vert v^{(j)}_{2i})`$ (domain separation between leaves and interior nodes forecloses second-preimage attacks on the tree). The root commits to all leaves, and a membership proof is the $`d`$ sibling hashes along the root path, of size $`\mathcal{O}(\log N)`$. Merkle trees underlie certificate transparency, Bitcoin's block headers, and hash-based signatures.

### 8.7 Broken and deprecated functions

| Function | Collision cost | Status |
|---|---|---|
| MD5 | Seconds (Wang, 2004; chosen-prefix by Stevens et al.) | Broken. Used in the forged-CA-certificate attack of 2008. |
| SHA-1 | $`\approx 2^{63.1}`$ (SHAttered, 2017); chosen-prefix $`\approx 2^{63.4}`$ (Leurent and Peyrin, 2019) | Broken for collision resistance. Acceptable only for non-adversarial identifiers. |

---

## 9. Message Authentication and Key Derivation

### 9.1 HMAC

With block size $`B`$ (64 bytes for SHA-256), $`K'`$ the key padded or hashed to $`B`$ bytes, $`\mathrm{ipad}=\mathtt{0x36}^B`$ and $`\mathrm{opad}=\mathtt{0x5c}^B`$:

```math
\mathrm{HMAC}_K(m)=H\bigl((K'\oplus\mathrm{opad})\,\Vert\,H((K'\oplus\mathrm{ipad})\,\Vert\,m)\bigr).
```

**Theorem (Bellare, 2006).** If the compression function $`f`$ is a PRF, then HMAC is a PRF, with

```math
\mathrm{Adv}^{\text{prf}}_{\mathrm{HMAC}}(q,t)\ \le\ \mathrm{Adv}^{\text{prf}}_{f}(q,t')+\frac{q^2}{2^{c}}\cdot\text{(small constant)}.
```

Crucially, the proof **does not require collision resistance** of $`H`$. This is why HMAC-MD5 and HMAC-SHA-1 remained unbroken long after their underlying hashes fell. A PRF is automatically an EUF-CMA MAC, with forgery probability at most $`q_v/2^{t}`$ plus the PRF advantage for a $`t`$-bit tag.

### 9.2 CMAC, KMAC and Wegman-Carter-style MACs

- **CMAC** (OMAC1) is a block-cipher-based PRF using CBC chaining with subkeys derived by doubling in $`\mathbb{F}_{2^{n}}`$.
- **KMAC** is the native keyed sponge MAC from the SHA-3 family.
- **GMAC / Poly1305** are polynomial-evaluation MACs: very fast, but **one-time-key** MACs unless masked by a nonce-dependent pad.

### 9.3 Key-derivation functions

The **extract-then-expand** paradigm (Krawczyk) of **HKDF** (RFC 5869) separates two functions:

```math
\mathrm{PRK}=\mathrm{HMAC}(\text{salt},\mathrm{IKM}),\qquad
\mathrm{OKM}=T_1\,\Vert\,T_2\,\Vert\cdots,\quad T_i=\mathrm{HMAC}(\mathrm{PRK},\ T_{i-1}\,\Vert\,\mathrm{info}\,\Vert\,i).
```

*Extract* (justified by the leftover hash lemma of Section 3.5) concentrates the entropy of a non-uniform input into a uniform pseudorandom key. *Expand* generates multiple independent keys, with the context string `info` providing **domain separation**. When the input is already uniform (e.g. a random 256-bit master key), Extract may be omitted and a single HMAC call with a purpose label suffices, which is exactly the pattern in PlanIt's `deriveKey`.

**Domain separation** is a first-class design principle: any key used with more than one primitive or purpose should be separated by a derivation step, as otherwise cross-protocol attacks become possible. Formally, the derived keys $`K_{p_1},K_{p_2}`$ are jointly pseudorandom whenever the underlying MAC is a PRF.

> **Relation to PlanIt.** `backend/keys.js` computes $`K_p=\mathrm{HMAC}_{K_m}(\texttt{"planit::"}\Vert p)`$ for $`p\in\lbrace \texttt{jwt-signing-secret},\texttt{socket-auth-secret},\texttt{db-field-encryption},\texttt{response-signing}\rbrace`$. This is a single-block HKDF-Expand with Extract elided, sound because $`K_m`$ is a uniform 256-bit value.

### 9.4 Timing-safe verification

Tag comparison must be **constant time** in the position of the first differing byte; otherwise an adversary recovers a valid tag byte by byte by measuring response latency (Section 22). Node's `crypto.timingSafeEqual` provides this, and `keys.js` and the mesh middleware use it.

---

## 10. Password Hashing and Memory-Hard Functions

### 10.1 The structural problem

Human-chosen secrets have low min-entropy. A fast hash such as SHA-256 allows modern GPUs and ASICs to test billions of candidates per second. The defender's goal is to render each guess **expensive** while remaining affordable for a single legitimate verification, and to defeat precomputation with a **per-user salt** $`s`$.

For a password distribution with guessing entropy $`G`$ and a verification cost of $`W`$ elementary operations, expected offline attack work is

```math
\mathbb{E}[\text{work}] \;=\; G\cdot W .
```

### 10.2 PBKDF2

```math
\mathrm{DK}=T_1\Vert T_2\Vert\cdots,\qquad T_i=U_1\oplus U_2\oplus\cdots\oplus U_c,\quad U_1=\mathrm{PRF}(P,\ S\,\Vert\,\mathrm{INT}(i)),\ U_j=\mathrm{PRF}(P,U_{j-1}).
```

The iteration count $`c`$ linearly scales cost, but PBKDF2 is **not memory-hard**, so GPU and ASIC adversaries retain a large advantage.

### 10.3 bcrypt

bcrypt (Provos and Mazieres, 1999) runs the Blowfish key schedule in an expensive mode. For cost parameter $`c`$ it performs $`2^{c}`$ iterations of alternating `ExpandKey(salt)` and `ExpandKey(key)`, then encrypts a fixed magic string 64 times. It takes a 128-bit salt, outputs 184 bits of hash, **truncates input at 72 bytes**, and requires $`4\,\mathrm{KiB}`$ of working memory, which hinders GPU parallelism but not FPGA or ASIC implementations. Increasing $`c`$ by one doubles the work, so moving from $`c=10`$ to $`c=12`$ multiplies attacker cost by $`4`$.

### 10.4 scrypt and Argon2

**scrypt** (Percival, 2009) introduces *sequential memory hardness* via the ROMix routine, which fills an array $`V[0..N-1]`$ with iterated applications of a mixing function and then reads it in a data-dependent order, so any time-memory trade-off incurs a super-linear penalty: with memory $`S=N/\alpha`$ time grows by about $`\alpha`$ for a total area-time product that is $`\Omega(N^2)`$.

**Argon2** (Biryukov, Dinu, Khovratovich; winner of the 2015 Password Hashing Competition) parametrizes memory $`m`$, passes $`t`$ and parallelism $`p`$. **Argon2id** combines data-independent (side-channel-resistant) first-pass addressing with data-dependent later passes. OWASP recommends configurations such as $`m=19\,\mathrm{MiB}`$, $`t=2`$, $`p=1`$ as a minimum.

### 10.5 Peppers and the real-world picture

A **pepper** is a secret value mixed into the hash outside the database (for example by an HMAC under a key held in an HSM or environment secret). It protects against a database-only compromise. It is *complementary* to, and never a replacement for, salting and a slow function.

**Policy dominates parameters.** No work factor repairs a password drawn from a space of $`2^{26}`$ candidates: a uniformly random four-character printable-ASCII password has $`95^4\approx 8.15\times10^{7}\approx 2^{26.3}`$ possibilities, so exhaustive search at bcrypt cost 10 costs only about $`2^{26.3}\cdot 2^{10}=2^{36.3}`$ key-schedule iterations. The correct remedy is a minimum length (or, better, a minimum *strength estimate*) and breach-list screening, as recommended by NIST SP 800-63B.

---

## 11. Randomness and Entropy

### 11.1 Why randomness is the root of trust

Every key, nonce, salt and challenge ultimately derives from a source of unpredictability. A flawless algorithm seeded poorly is broken. Historical failures include the Debian OpenSSL vulnerability of 2008 (the process ID was the only effective entropy, giving a key space of $`2^{15}`$), Android `SecureRandom` bugs that leaked Bitcoin private keys through repeated ECDSA nonces, and the Dual_EC_DRBG backdoor.

### 11.2 Architecture of a CSPRNG

A **cryptographically secure pseudorandom number generator** has three layers:

1. **Entropy sources**: hardware events, interrupt timing, CPU instructions (RDSEED), jitter.
2. **Conditioner / accumulator**: a hash or extractor distilling raw samples into a uniform seed (Section 3.5).
3. **Deterministic generator (DRBG)**: expands the seed into an arbitrary stream with **backtracking resistance** (past outputs are safe after state compromise) and **prediction resistance** (future outputs are safe after reseeding).

NIST SP 800-90A specifies Hash_DRBG, HMAC_DRBG and CTR_DRBG. Operating systems expose `getrandom(2)` (Linux, using a ChaCha20-based generator) and `BCryptGenRandom` (Windows). Node's `crypto.randomBytes` and `crypto.randomInt` call into OpenSSL's CSPRNG, which is seeded from the operating system.

### 11.3 Bias and the importance of unbiased sampling

Drawing a uniform integer in $`\lbrace 0,\dots,m-1\rbrace`$ from a uniform bit stream by reduction $`x \bmod m`$ introduces **modulo bias** unless $`m`$ divides $`2^k`$. For a $`k`$-bit sample, the statistical distance from uniform is up to $`\approx m/2^{k+1}`$, which is negligible for $`k\gg\log_2 m`$ but not for small $`k`$. The correct method is **rejection sampling**: discard values $`x\ge m\lfloor 2^k/m\rfloor`$ and resample. `crypto.randomInt` implements rejection sampling, and PlanIt's team-password generator additionally uses an unbiased Fisher-Yates shuffle driven by `randomInt`.

### 11.4 Entropy accounting for secrets

A string of length $`n`$ over an alphabet of size $`a`$ drawn uniformly has $`H_{\min}=n\log_2 a`$ bits. Representative values:

| Secret | Space | Bits |
|---|---|---|
| 32 random bytes | $`2^{256}`$ | 256 |
| 16 random bytes (UUIDv4 has 122 random bits) | $`2^{128}`$ | 128 |
| 10 random bytes in hex | $`16^{20}`$ | 80 |
| 8-character base-62 string | $`62^8`$ | 47.6 |
| 6-digit decimal OTP | $`10^6`$ | 19.9 |
| Diceware 6 words (7776-word list) | $`7776^6`$ | 77.5 |

---

# Part III. Public-Key Cryptography

Public-key (asymmetric) cryptography resolves the **key distribution problem** by splitting a key into a public component and a private component linked by a **trapdoor one-way function**: easy to evaluate, infeasible to invert without a secret. The price is performance (typically three to five orders of magnitude slower than symmetric primitives) and a dependence on algebraic hardness assumptions that, unlike the heuristic confusion of block ciphers, possess **mathematical structure that quantum algorithms can exploit**.

## 12. Integer Factorization and the RSA Family

### 12.1 The RSA trapdoor permutation

**Key generation.** Select distinct large primes $`p,q`$ of equal bit length, set $`n=pq`$, $`\lambda(n)=\mathrm{lcm}(p-1,q-1)`$. Choose a public exponent $`e`$ with $`\gcd(e,\lambda(n))=1`$ (customarily $`e=65537=2^{16}+1`$) and compute $`d\equiv e^{-1}\pmod{\lambda(n)}`$. The public key is $`(n,e)`$ and the private key is $`d`$ (together with $`p,q`$).

**Primitive.** $`\mathsf{RSA}_{e}(m)=m^{e}\bmod n`$ and $`\mathsf{RSA}^{-1}_{d}(c)=c^{d}\bmod n`$.

**Correctness.** Since $`ed=1+k\lambda(n)`$, for any $`m`$ and prime $`p\mid n`$: if $`p\mid m`$ both sides vanish modulo $`p`$; otherwise Fermat gives $`m^{ed}=m\cdot(m^{p-1})^{k'}\equiv m\pmod p`$ because $`(p-1)\mid\lambda(n)`$. The same holds modulo $`q`$, and CRT lifts the congruence to modulo $`n`$. $`\square`$

**CRT acceleration.** Decryption is performed as $`m_p=c^{d\bmod(p-1)}\bmod p`$, $`m_q=c^{d\bmod(q-1)}\bmod q`$, then Garner recombination

```math
h=q^{-1}(m_p-m_q)\bmod p,\qquad m=m_q+h\,q,
```

giving roughly a fourfold speed-up. This optimization is, however, the source of a notorious fault vulnerability (Section 12.4).

### 12.2 Hardness landscape

Breaking RSA means solving the **RSA problem** (computing $`e`$-th roots modulo $`n`$), which reduces to factoring $`n`$, and the converse is open (though conjectured). The best classical algorithm is the General Number Field Sieve with heuristic complexity $`L_n[\tfrac13,(64/9)^{1/3}]`$, where $`(64/9)^{1/3}\approx1.923`$. Consequently:

| Modulus | Estimated classical strength (NIST SP 800-57) |
|---|---|
| RSA-1024 | $`\approx 80`$ bits, deprecated |
| RSA-2048 | $`\approx 112`$ bits |
| RSA-3072 | $`\approx 128`$ bits |
| RSA-7680 | $`\approx 192`$ bits |
| RSA-15360 | $`\approx 256`$ bits |

The super-linear growth of required modulus length for linear growth in security level is the principal engineering liability of RSA relative to elliptic curves (Section 14).

### 12.3 Padding schemes: why "textbook RSA" is never used

Raw RSA is **deterministic** (hence not IND-CPA), **multiplicatively malleable** ($`\mathsf{RSA}(m_1)\mathsf{RSA}(m_2)=\mathsf{RSA}(m_1m_2)`$), and leaks the Jacobi symbol of $`m`$. Secure deployment requires randomized, structured padding.

**RSAES-OAEP** (Bellare and Rogaway, 1994). With seed $`r\xleftarrow{R}\lbrace 0,1\rbrace ^{k_0}`$, label hash $`\ell\mathrm{Hash}`$, mask generation function $`\mathrm{MGF}`$ and data block $`\mathrm{DB}=\ell\mathrm{Hash}\,\Vert\,\mathrm{PS}\,\Vert\,0x01\,\Vert\,m`$:

```math
X=\mathrm{DB}\oplus\mathrm{MGF}(r),\qquad Y=r\oplus\mathrm{MGF}(X),\qquad c=(0x00\,\Vert\,Y\,\Vert\,X)^{e}\bmod n .
```

OAEP is IND-CCA2 in the random oracle model under the RSA assumption (Fujisaki, Okamoto, Pointcheval, Stern).

**RSASSA-PSS.** A probabilistic signature scheme with a tight reduction to the RSA problem in ROM, incorporating a random salt so that signing the same message twice produces different signatures.

**PKCS#1 v1.5** remains widely deployed and is vulnerable to **Bleichenbacher's adaptive chosen-ciphertext attack** (1998). If a server leaks, through error messages or timing, whether a decrypted block begins with `0x00 0x02`, an adversary can recover a plaintext with on the order of $`10^{4}`$ to $`10^{6}`$ oracle queries. The attack has recurred repeatedly (DROWN, ROBOT 2017), so PKCS#1 v1.5 *encryption* should be treated as obsolete.

### 12.4 Catalogue of attacks on RSA

| Attack | Condition | Mechanism |
|---|---|---|
| **Hastad broadcast** | Same $`m`$ sent to $`e`$ recipients with small $`e`$ | CRT yields $`m^{e}`$ over the integers, then an ordinary real $`e`$-th root |
| **Wiener** | $`d<\tfrac13 n^{1/4}`$ | Continued-fraction expansion of $`e/n`$ exposes $`k/d`$ |
| **Coppersmith** | Small roots of $`f(x)\equiv0\pmod n`$ with $`\lvert x\rvert<n^{1/\delta}`$ | Lattice basis reduction (LLL) |
| **Common modulus** | Two users sharing $`n`$ with coprime $`e_1,e_2`$ | Extended Euclid on exponents recovers plaintext |
| **Bellcore fault attack** | A single faulty CRT computation yields $`s'`$ with $`s'\equiv s\pmod p`$ but not modulo $`q`$ | $`\gcd(s'^{\,e}-m,\ n)=p`$ reveals the factorization |
| **Shared primes** | Poor entropy at key generation | Batch GCD across millions of public keys factors a measurable fraction (Heninger et al., 2012; Lenstra et al., 2012) |
| **Fermat factoring** | $`\lvert p-q\rvert`$ small | $`n=a^2-b^2`$, search $`a\ge\lceil\sqrt n\rceil`$ |

### 12.5 The Rabin cryptosystem

Rabin encryption $`c=m^2\bmod n`$ has the distinctive property that **inverting it is provably equivalent to factoring**: an oracle returning a square root $`m'`$ with $`m'\not\equiv\pm m`$ gives $`\gcd(m-m',n)`$, a nontrivial factor. The price is that decryption yields four roots, necessitating redundancy to select the correct one, and the scheme is trivially vulnerable to chosen-ciphertext attack by exactly this observation.

> **Relation to PlanIt.** PlanIt contains no RSA code. RSA appears only in the certificates and key exchange of the TLS endpoints operated by hosting and database providers, and the exposure is analysed in Sections 24 and 26.

---

## 13. Discrete Logarithms and Finite-Field Protocols

### 13.1 The discrete logarithm landscape

Let $`G=\langle g\rangle`$ be a cyclic group of prime order $`q`$. The **Discrete Logarithm Problem** asks for $`x\in\mathbb{Z}_q`$ given $`g^x`$. The generic and structured algorithms are:

| Algorithm | Applies to | Time | Memory |
|---|---|---|---|
| **Baby-step giant-step** (Shanks) | Any group | $`\mathcal{O}(\sqrt q)`$ | $`\mathcal{O}(\sqrt q)`$ |
| **Pollard's rho** | Any group | $`\mathcal{O}(\sqrt{q})`$, about $`\sqrt{\pi q/2}`$ steps | $`\mathcal{O}(1)`$ |
| **Pohlig-Hellman** | Group of order $`N=\prod_i q_i^{e_i}`$ | $`\mathcal{O}\bigl(\sum_i e_i(\log N+\sqrt{q_i})\bigr)`$ | small |
| **Index calculus / NFS-DL** | $`\mathbb{F}_p^{*}`$ | $`L_p[\tfrac13,c]`$ | large |

The generic-group lower bound of $`\Omega(\sqrt q)`$ (Shoup, 1997) shows that Pollard's rho is optimal for groups without exploitable structure, which is the reason **elliptic curve groups**, for which no subexponential algorithm is known in general, achieve a $`2\lambda`$-bit group order for $`\lambda`$ bits of security.

**Pohlig-Hellman** dictates that the **order of the group must have a large prime factor**. Hence *safe primes* $`p=2q+1`$ or prime-order subgroups are standard.

### 13.2 Diffie-Hellman key agreement

Alice samples $`a\xleftarrow{R}\mathbb{Z}_q`$ and sends $`A=g^a`$. Bob samples $`b`$ and sends $`B=g^b`$. Both compute

```math
K=B^{a}=A^{b}=g^{ab}.
```

A passive eavesdropper sees $`(g,A,B)`$ and must solve the **computational Diffie-Hellman** problem. In practice $`K`$ is never used directly; it is fed through a KDF (HKDF) to produce symmetric keys, which also reduces the required assumption to a *hashed* DH variant.

**Active attacks.** Unauthenticated DH is trivially vulnerable to a man-in-the-middle who runs two independent exchanges. Authentication must be added (signatures over the transcript, MACs from a PSK, or implicit authentication through static keys as in Noise and Signal).

**Parameter pitfalls.**
- **Small-subgroup confinement.** If a peer's public value $`y`$ lies in a small subgroup of order $`h`$, the shared key reveals $`x\bmod h`$. Defence: verify $`y^{q}=1`$ and $`y\neq1`$.
- **Logjam (2015).** Downgrade to 512-bit export-grade groups, and the observation that precomputation against a few widely shared 1024-bit primes (the NFS descent can be factored into a heavy *per-prime* stage and a light *per-key* stage) places those primes within reach of state-scale resources.
- **Weak group parameters** can embed a trapdoor (a prime $`p`$ for which the special number field sieve applies); verifiable generation or named groups (RFC 7919 `ffdhe`) are recommended.

### 13.3 ElGamal encryption

With public key $`y=g^x`$, encryption of $`m\in G`$ samples $`k\xleftarrow{R}\mathbb{Z}_q`$ and outputs

```math
(c_1,c_2)=(g^{k},\ m\cdot y^{k}),\qquad m=c_2\cdot c_1^{-x}.
```

The scheme is IND-CPA **if and only if DDH holds** in $`G`$, and is multiplicatively homomorphic: $`(c_1c_1',c_2c_2')`$ decrypts to $`mm'`$. It is also malleable, so IND-CCA2 requires a transformation (Cramer-Shoup, or the hybrid KEM-DEM paradigm of Section 18.1).

### 13.4 Digital signatures from discrete logarithms

**Schnorr signature.** Public key $`y=g^x`$. To sign $`m`$: sample $`k`$, set $`R=g^{k}`$, $`e=H(R\,\Vert\,m)`$, $`s=k+ex\bmod q`$. The signature is $`(e,s)`$ or $`(R,s)`$. Verification checks

```math
g^{s}\overset{?}{=}R\cdot y^{e}.
```

Security in ROM follows from the **forking lemma** (Pointcheval and Stern): rewinding an adversary against a different random-oracle answer on the same $`R`$ produces two forgeries $`(R,e,s)`$ and $`(R,e',s')`$ from which

```math
x=\frac{s-s'}{e-e'}\bmod q ,
```

so forgery implies DLP. The reduction is **non-tight** (loss factor $`\approx q_H`$).

**DSA.** With domain parameters $`(p,q,g)`$, private $`x`$ and public $`y=g^x\bmod p`$:

```math
r=(g^{k}\bmod p)\bmod q,\qquad s=k^{-1}\bigl(H(m)+xr\bigr)\bmod q,
```

verified via $`w=s^{-1}`$, $`u_1=H(m)w`$, $`u_2=rw`$, and $`r\overset{?}{=}(g^{u_1}y^{u_2}\bmod p)\bmod q`$.

**The nonce catastrophe.** For DSA and ECDSA, the per-signature secret $`k`$ is *as sensitive as the private key*:

- **Reuse.** Two signatures $`(r,s_1),(r,s_2)`$ on $`z_1,z_2`$ under the same $`k`$ give

  ```math
  k=\frac{z_1-z_2}{s_1-s_2}\bmod q,\qquad x=\frac{s_1k-z_1}{r}\bmod q .
  ```

  This recovered the PlayStation 3 code-signing key (fail0verflow, 2010) and many Bitcoin keys on weak mobile RNGs.
- **Bias.** Even a bias of a few bits per nonce leaks the key via the **Hidden Number Problem**, solved by lattice reduction (Howgrave-Graham and Smart; Nguyen and Shparlinski). With $`\ge 4`$ known bits across tens to hundreds of signatures the private key falls.

The architectural cure is **deterministic nonces** (RFC 6979: $`k=\mathrm{HMAC\text{-}DRBG}(x,H(m))`$) or the EdDSA construction of Section 14.5.

---

## 14. Elliptic Curve Cryptography

### 14.1 The group law

Over a field $`\mathbb{F}_p`$ with $`p>3`$, a **short Weierstrass curve** is

```math
E:\ y^2=x^3+ax+b,\qquad \Delta=-16(4a^3+27b^2)\not\equiv0 .
```

The set $`E(\mathbb{F}_p)\cup\lbrace \mathcal{O}\rbrace`$ forms an abelian group under the chord-and-tangent rule. For $`P_1=(x_1,y_1)`$, $`P_2=(x_2,y_2)`$ with $`P_1\ne\pm P_2`$:

```math
\lambda=\frac{y_2-y_1}{x_2-x_1},\qquad x_3=\lambda^2-x_1-x_2,\qquad y_3=\lambda(x_1-x_3)-y_1 .
```

For doubling, $`\lambda=\dfrac{3x_1^2+a}{2y_1}`$, with the same formulas for $`(x_3,y_3)`$. The inverse of $`(x,y)`$ is $`(x,-y)`$.

**Hasse's theorem.** The group order satisfies $`\bigl\lvert\,\lvert E(\mathbb{F}_p)\rvert-(p+1)\bigr\rvert\le2\sqrt p`$, so curves over a 256-bit field have roughly 256-bit group order. Schoof's algorithm (with Elkies-Atkin refinements) counts points in polynomial time. The **cofactor** $`h=\lvert E\rvert/n`$ is the ratio of the group order to the prime order $`n`$ of the base point $`G`$.

### 14.2 Scalar multiplication and the ECDLP

The core operation is $`Q=dG`$. Left-to-right **double-and-add** computes it in $`\lceil\log_2 d\rceil`$ doublings and about half as many additions, but its data-dependent branching leaks $`d`$ through timing. The **Montgomery ladder** performs one addition and one doubling per bit regardless of the bit's value, making it the basis for constant-time implementation (and for $`x`$-only arithmetic on Curve25519).

The **Elliptic Curve Discrete Logarithm Problem** asks for $`d`$ given $`(G,Q)`$. The best known classical algorithm for well-chosen curves is Pollard's rho with expected cost

```math
\sqrt{\pi n/2}\ \approx\ 1.25\cdot 2^{(\log_2 n)/2}\ \text{group operations},
```

so a curve with $`\log_2 n\approx256`$ has about $`2^{128}`$ security. Curves are *weak* if they are supersingular or of low embedding degree (**MOV/Frey-Ruck** transfers the problem into $`\mathbb{F}_{p^k}^{*}`$), anomalous ($`\lvert E\rvert=p`$, **Smart's attack**), or have smooth group order (Pohlig-Hellman).

### 14.3 Standard curves

| Curve | Form | Field / order | Comment |
|---|---|---|---|
| **NIST P-256** (secp256r1) | Weierstrass, $`a=-3`$ | $`p=2^{256}-2^{224}+2^{192}+2^{96}-1`$ | Ubiquitous; WebPKI default |
| **secp256k1** | Weierstrass, $`y^2=x^3+7`$ | $`p=2^{256}-2^{32}-977`$ | Koblitz curve used by Bitcoin and Ethereum |
| **Curve25519** | Montgomery $`v^2=u^3+486662u^2+u`$ | $`p=2^{255}-19`$ | Designed for X25519 key agreement |
| **Ed25519** | Twisted Edwards $`-x^2+y^2=1+dx^2y^2`$, $`d=-\tfrac{121665}{121666}`$ | Base-point order $`\ell=2^{252}+27742317777372353535851937790883648493`$, cofactor $`8`$ | Designed for EdDSA |
| **Ed448 / X448** | Edwards / Montgomery | $`p=2^{448}-2^{224}-1`$ | $`\approx224`$-bit security |

**Edwards curves** possess a **complete** addition law, with no exceptional points, which eliminates a class of implementation bugs and side-channel leaks:

```math
(x_1,y_1)+(x_2,y_2)=\left(\frac{x_1y_2+y_1x_2}{1+d\,x_1x_2y_1y_2},\ \frac{y_1y_2+x_1x_2}{1-d\,x_1x_2y_1y_2}\right)\quad(a=-1).
```

### 14.4 ECDH and ECDSA

**ECDH.** With private scalars $`d_A,d_B`$ and public points $`Q_A=d_AG`$, $`Q_B=d_BG`$ the shared point is $`d_AQ_B=d_BQ_A=d_Ad_BG`$, and the $`x`$-coordinate (through a KDF) is the key. X25519 *clamps* its scalar: it clears the three low bits (forcing a multiple of the cofactor $`8`$, foreclosing small-subgroup leakage), clears bit $`255`$ and sets bit $`254`$ (fixing the ladder length).

**ECDSA.** Let $`z`$ be the leftmost $`\lceil\log_2 n\rceil`$ bits of $`H(m)`$. Sample $`k\xleftarrow{R}[1,n-1]`$, then

```math
R=kG,\quad r=x(R)\bmod n,\quad s=k^{-1}(z+rd)\bmod n .
```

Verification computes $`u_1=zs^{-1}`$, $`u_2=rs^{-1}`$, $`X=u_1G+u_2Q`$, and accepts iff $`x(X)\equiv r\pmod n`$. Correctness follows from $`u_1G+u_2Q=(z+rd)s^{-1}G=kG`$. The nonce hazards of Section 13.4 apply with full force.

### 14.5 EdDSA

Ed25519 removes the nonce hazard by construction. With secret seed $`h=H(\text{seed})`$, scalar $`a`$ (clamped first half), prefix (second half) and $`A=aB`$:

```math
r=H(\mathrm{prefix}\,\Vert\,M)\bmod\ell,\quad R=rB,\quad S=r+H(R\,\Vert\,A\,\Vert\,M)\,a\bmod\ell,
```

verified by $`8SB=8R+8H(R\,\Vert\,A\,\Vert\,M)A`$. Because $`r`$ is a deterministic function of the secret and the message, RNG failure at signing time cannot leak the key, and **batch verification** is straightforward.

### 14.6 Invalid-curve and twist attacks

If an implementation fails to check that a received point lies on the intended curve, an adversary may supply a point on a different curve $`y^2=x^3+ax+b'`$ with small-order subgroups, collecting $`d\bmod h_i`$ for successive $`h_i`$ and recombining by CRT (Biehl, Meyer, Muller, 2000). Defences: **validate** all peer points, or use $`x`$-only ladders on **twist-secure** curves such as Curve25519, which is designed so that both the curve and its quadratic twist have large prime-order subgroups.

---

## 15. Pairing-Based Cryptography

### 15.1 Bilinear maps

A **pairing** is an efficiently computable map $`e:\mathbb{G}_1\times\mathbb{G}_2\to\mathbb{G}_T`$ between groups of prime order $`r`$ such that

```math
e(aP,bQ)=e(P,Q)^{ab}\quad\forall a,b\in\mathbb{Z}_r,\qquad e(P,Q)\neq1\ \text{for generators}.
```

Concrete pairings (Weil, Tate, ate) are computed through Miller's algorithm on curves with a small **embedding degree** $`k`$ (the least $`k`$ with $`r\mid p^k-1`$), so that $`\mathbb{G}_T\subset\mathbb{F}_{p^{k}}^{*}`$. Security therefore requires hardness of the DLP *both* in the elliptic-curve groups and in the extension-field target group. Barbulescu-Kim tower-NFS improvements reduced the strength of the older BN254 curve, and **BLS12-381** is the contemporary choice, with security commonly estimated at a little over 120 bits.

### 15.2 BLS signatures

Let $`\mathrm{H}:\lbrace 0,1\rbrace ^*\to\mathbb{G}_1`$ be a hash into the group, $`x\xleftarrow{R}\mathbb{Z}_r`$, $`\mathrm{pk}=xP_2\in\mathbb{G}_2`$:

```math
\sigma=x\cdot\mathrm{H}(m),\qquad \text{verify: } e(\sigma,P_2)=e(\mathrm{H}(m),\mathrm{pk}).
```

Correctness: both sides equal $`e(\mathrm{H}(m),P_2)^{x}`$. Signatures are **deterministic**, minimal in size, and **aggregatable**: for signers $`i=1..N`$, $`\sigma_{\text{agg}}=\sum_i\sigma_i`$ verifies against $`\prod_i e(\mathrm{H}(m_i),\mathrm{pk}_i)`$. Aggregation over a single message demands defence against **rogue-key attacks** (proofs of possession or distinct-message augmentation). BLS underpins Ethereum consensus signatures and threshold signing.

### 15.3 Identity-based encryption

Boneh and Franklin (2001) realized the vision of Shamir (1984): an *arbitrary string* (an email address) serves as the public key. A trusted authority holds master secret $`s`$ and public $`P_{\text{pub}}=sP`$. The private key for identity $`\mathsf{ID}`$ is $`d_{\mathsf{ID}}=s\,\mathrm{H}_1(\mathsf{ID})`$. Encryption of $`m`$ under $`\mathsf{ID}`$ samples $`\rho`$ and outputs

```math
\Bigl(\rho P,\ \ m\oplus \mathrm{H}_2\bigl(e(\mathrm{H}_1(\mathsf{ID}),P_{\text{pub}})^{\rho}\bigr)\Bigr),
```

decrypted by $`m=V\oplus\mathrm{H}_2\bigl(e(d_{\mathsf{ID}},U)\bigr)`$ since $`e(s\mathrm{H}_1(\mathsf{ID}),\rho P)=e(\mathrm{H}_1(\mathsf{ID}),P)^{s\rho}`$. Security rests on the **Bilinear Diffie-Hellman** problem. The design has intrinsic **key escrow** (the authority can decrypt everything).

### 15.4 Pairings in SNARKs and KZG commitments

A single pairing-product equation of the form $`e(A,B)=e(\alpha P_1,\beta P_2)\cdot e(L,\gamma P_2)\cdot e(C,\delta P_2)`$, in which $`L`$ is a linear combination of the public inputs, is the verification equation of **Groth16**; a proof comprises only three group elements $`(A,B,C)`$. The **KZG polynomial commitment** commits to $`f`$ via $`C=f(\tau)P_1`$ for a secret trapdoor $`\tau`$ (the *structured reference string*), and opens at $`z`$ with a witness $`\pi=\frac{f(\tau)-f(z)}{\tau-z}P_1`$, verified by

```math
e(C-f(z)P_1,\ P_2)=e(\pi,\ (\tau-z)P_2).
```

> **Pairing-based schemes are not post-quantum**: Shor's algorithm solves the discrete logarithm in the elliptic-curve groups (Section 23).

---

# Part IV. Advanced Constructions

## 16. Zero-Knowledge Proofs and Commitments

### 16.1 Interactive proof systems

An **interactive proof** for a language $`L`$ is a protocol between a prover $`\mathcal{P}`$ and a verifier $`\mathcal{V}`$ in which $`\mathcal{P}`$ convinces $`\mathcal{V}`$ that a statement $`x\in L`$ holds. For an $`\mathsf{NP}`$ relation $`\mathcal{R}`$ with witness $`w`$, three properties are required.

| Property | Formal statement |
|---|---|
| **Completeness** | $`(x,w)\in\mathcal{R}\Rightarrow\Pr[\langle\mathcal{P}(x,w),\mathcal{V}(x)\rangle=1]=1-\mathrm{negl}`$ |
| **Soundness** | $`x\notin L\Rightarrow\forall\mathcal{P}^{*}:\ \Pr[\langle\mathcal{P}^{*},\mathcal{V}\rangle=1]\le\varepsilon`$ |
| **Zero-knowledge** | $`\exists`$ PPT simulator $`\mathcal{S}`$ with $`\mathrm{View}_{\mathcal{V}^{*}}\langle\mathcal{P}(x,w),\mathcal{V}^{*}\rangle\approx\mathcal{S}(x)`$ |

A stronger notion, **knowledge soundness**, demands an *extractor* $`\mathcal{E}`$ which, given rewindable black-box access to any prover that convinces $`\mathcal{V}`$ with non-negligible probability, outputs a valid witness. This captures the intuition that the prover *knows* $`w`$.

The celebrated theorem of Goldreich, Micali and Wigderson (1986) shows that, assuming one-way functions, **every language in $`\mathsf{NP}`$ has a zero-knowledge proof**.

### 16.2 Sigma protocols

A $`\Sigma`$-protocol is a three-move public-coin protocol: *commitment* $`a`$, *challenge* $`c`$, *response* $`z`$. The canonical example is **Schnorr's identification protocol** for knowledge of $`x`$ such that $`y=g^x`$:

```math
\mathcal{P}\to\mathcal{V}:\ a=g^{r};\qquad
\mathcal{V}\to\mathcal{P}:\ c\xleftarrow{R}\mathbb{Z}_q;\qquad
\mathcal{P}\to\mathcal{V}:\ z=r+cx\bmod q;\qquad
\mathcal{V}:\ g^{z}\overset{?}{=}a\,y^{c}.
```

- **Special soundness.** Two accepting transcripts $`(a,c,z)`$ and $`(a,c',z')`$ with $`c\neq c'`$ yield the witness $`x=(z-z')/(c-c')\bmod q`$.
- **Honest-verifier zero-knowledge.** A simulator chooses $`z,c`$ uniformly and sets $`a=g^{z}y^{-c}`$, producing a transcript distributed identically to a real one.

### 16.3 The Fiat-Shamir transformation

Replace the verifier's random challenge by $`c=H(x\,\Vert\,a)`$, rendering the protocol **non-interactive** (a NIZK) in the random oracle model. Including the *statement* in the hash input is essential, as omission (the "weak" Fiat-Shamir) has enabled practical forgeries in deployed SNARK systems. Applying the transformation to Schnorr identification with a message in the hash yields precisely Schnorr signatures (Section 13.4), which clarifies that **a signature scheme is a non-interactive proof of knowledge of a secret key bound to a message**.

### 16.4 Commitment schemes

A commitment scheme $`(\mathsf{Com},\mathsf{Open})`$ should be **hiding** (the commitment reveals nothing about the value) and **binding** (it cannot be opened to two values). Perfect hiding and perfect binding cannot coexist; one must be merely computational.

**Hash commitment.** $`C=H(m\,\Vert\,r)`$ is computationally hiding and binding in ROM.

**Pedersen commitment.** For independent generators $`g,h`$ (with $`\log_gh`$ unknown):

```math
C=g^{m}h^{r},\qquad m,r\in\mathbb{Z}_q .
```

It is **perfectly hiding** (for any $`m'`$ there exists $`r'`$ giving the same $`C`$) and **computationally binding** under DLP. It is additively homomorphic: $`\mathsf{Com}(m_1,r_1)\cdot\mathsf{Com}(m_2,r_2)=\mathsf{Com}(m_1+m_2,\,r_1+r_2)`$, the property exploited in confidential transactions and range proofs (Bulletproofs, with proof sizes $`\mathcal{O}(\log n)`$).

### 16.5 SNARKs and STARKs

A **zk-SNARK** (Zero-Knowledge Succinct Non-interactive ARgument of Knowledge) is a NIZK whose proofs are short (constant or polylogarithmic size) and fast to verify. The canonical pipeline compiles a program into an **arithmetic circuit**, flattens it to a **Rank-1 Constraint System** (vectors $`\mathbf{a}_i,\mathbf{b}_i,\mathbf{c}_i`$ such that $`\langle\mathbf{a}_i,\mathbf{s}\rangle\cdot\langle\mathbf{b}_i,\mathbf{s}\rangle=\langle\mathbf{c}_i,\mathbf{s}\rangle`$ for witness vector $`\mathbf{s}`$), and interpolates to a **Quadratic Arithmetic Program** in which satisfiability becomes a polynomial divisibility statement:

```math
A(X)\cdot B(X)-C(X)=H(X)\cdot T(X),\qquad T(X)=\prod_{i=1}^{m}(X-\omega_i).
```

The prover demonstrates divisibility by evaluating at a secret point hidden in the structured reference string; the Schwartz-Zippel lemma ensures that a false statement passes with probability at most $`\deg/\lvert\mathbb{F}\rvert`$.

| System | Setup | Proof size | Assumption | Post-quantum |
|---|---|---|---|---|
| **Groth16** | Circuit-specific trusted setup | 3 group elements | Pairing assumptions | No |
| **PLONK / KZG** | Universal trusted setup | $`\approx`$ constant | Pairings, AGM | No |
| **Bulletproofs** | Transparent | $`\mathcal{O}(\log n)`$ | DLP | No |
| **STARK (FRI)** | **Transparent** | polylogarithmic | Collision-resistant hashing | **Yes** |

STARKs replace pairing-based commitments with a hash-based low-degree test (**FRI**) and Merkle commitments, so their security reduces to the collision resistance of a hash function, which is only quadratically affected by quantum search.

---

## 17. Secure Computation and Homomorphic Encryption

### 17.1 Secure multiparty computation

In **MPC**, $`n`$ parties holding private inputs $`x_1,\dots,x_n`$ jointly compute $`f(x_1,\dots,x_n)`$ while revealing nothing beyond the output. Two adversary models are standard: **semi-honest** (follows the protocol, tries to learn more) and **malicious** (deviates arbitrarily). Feasibility results (Yao 1986; Goldreich-Micali-Wigderson 1987; Ben-Or-Goldwasser-Wigderson 1988) establish that general MPC is achievable:

| Setting | Corruption threshold |
|---|---|
| Information-theoretic, semi-honest | $`t<n/2`$ |
| Information-theoretic, malicious | $`t<n/3`$ |
| Computational, malicious with abort | $`t<n`$ (dishonest majority) |

**Oblivious transfer (OT).** The sender holds $`(m_0,m_1)`$; the receiver holds a bit $`b`$ and learns $`m_b`$ only; the sender learns nothing about $`b`$. OT is *complete* for MPC (Kilian, 1988). Extension protocols (IKNP) amplify $`\kappa`$ base OTs into millions using symmetric primitives.

**Garbled circuits (Yao).** Each wire carries two random labels $`(k^0,k^1)`$. For each gate the garbler publishes four ciphertexts $`\mathsf{Enc}_{k_a^{i}\Vert k_b^{j}}(k_c^{g(i,j)})`$ in randomized order. The evaluator, holding one label per input wire (obtained by OT for its own input), decrypts exactly one row per gate. Optimizations (**free-XOR**, half-gates) reduce XOR cost to zero and AND to two ciphertexts.

**Additive secret sharing and Beaver triples.** Values are shared as $`x=x_1+x_2\pmod p`$. Addition is local. For multiplication, a preprocessed *triple* $`(a,b,c=ab)`$ allows parties to open $`d=x-a`$ and $`e=y-b`$ and compute

```math
xy=c+d\,b+e\,a+d\,e ,
```

where $`d,e`$ are public and the remaining terms are linear in shares.

### 17.2 Partially homomorphic encryption

A scheme is **homomorphic** over an operation if $`\mathsf{Dec}(\mathsf{Enc}(m_1)\star\mathsf{Enc}(m_2))=m_1\circ m_2`$.

- **Textbook RSA / ElGamal** are multiplicatively homomorphic.
- **Paillier** (1999) is additively homomorphic. With $`n=pq`$, $`g=n+1`$ and $`r\xleftarrow{R}\mathbb{Z}_n^{*}`$:

  ```math
  c=g^{m}r^{n}\bmod n^{2},\qquad
  \mathsf{Enc}(m_1)\cdot\mathsf{Enc}(m_2)=\mathsf{Enc}(m_1+m_2),\qquad
  \mathsf{Enc}(m)^{k}=\mathsf{Enc}(km).
  ```

  Security rests on the **Decisional Composite Residuosity** assumption. It is used in e-voting tallies and privacy-preserving aggregation, though it falls to Shor's algorithm.

### 17.3 Fully homomorphic encryption

**FHE** supports evaluation of arbitrary circuits on ciphertexts. The first construction (Gentry, 2009) introduced **bootstrapping**: homomorphically evaluating the decryption circuit to *refresh* a ciphertext whose accumulated noise approaches the decryption threshold. Contemporary schemes are lattice-based, a ciphertext being (in the simplest LWE form)

```math
\mathsf{ct}=(\mathbf{a},\,b),\qquad b=\langle\mathbf{a},\mathbf{s}\rangle+e+\lfloor q/2\rceil\,m\pmod q,
```

decryptable while the noise satisfies $`\lvert e\rvert<q/4`$. Homomorphic addition *adds* noise, whereas multiplication roughly *multiplies* it, so the noise budget governs the multiplicative depth of a circuit before bootstrapping or modulus switching is required.

| Scheme | Message space | Typical use |
|---|---|---|
| **BGV / BFV** | Exact integers modulo $`t`$ | Batched integer arithmetic (SIMD packing) |
| **CKKS** | Approximate real/complex numbers | Machine-learning inference |
| **TFHE** | Bits, with fast programmable bootstrapping | Boolean circuits, comparisons |

Because security reduces to (ring/module) LWE, **FHE is believed to be quantum resistant**, in contrast to Paillier.

### 17.4 Differential privacy

A randomized mechanism $`\mathcal{M}`$ is **$`(\varepsilon,\delta)`$-differentially private** if for all neighbouring datasets $`D,D'`$ and all measurable sets $`S`$,

```math
\Pr[\mathcal{M}(D)\in S]\ \le\ e^{\varepsilon}\Pr[\mathcal{M}(D')\in S]+\delta .
```

The **Laplace mechanism** adds noise $`\mathrm{Lap}(\Delta f/\varepsilon)`$ to a query of $`\ell_1`$-sensitivity $`\Delta f`$. Differential privacy is a *statistical* guarantee about outputs and is complementary to, not a substitute for, encryption.

---

# Part V. Protocols

## 18. Authenticated Key Exchange and Public-Key Infrastructure

### 18.1 Key encapsulation and hybrid encryption

Public-key operations are expensive and size-limited, so practical systems use the **KEM-DEM** paradigm. A **Key Encapsulation Mechanism** is a triple $`(\mathsf{KGen},\mathsf{Encaps},\mathsf{Decaps})`$ with

```math
(\mathrm{ct},K)\leftarrow\mathsf{Encaps}(\mathrm{pk}),\qquad K=\mathsf{Decaps}(\mathrm{sk},\mathrm{ct}),
```

and $`K`$ keys a **Data Encapsulation Mechanism** (an AEAD). If the KEM is IND-CCA2 and the DEM is an IND-CCA2 AEAD, the composition is IND-CCA2 (Cramer-Shoup). Standardized instantiations include **ECIES** and **HPKE** (RFC 9180), the latter combining a DH-based KEM, HKDF and an AEAD with explicit context binding. Under this view, Diffie-Hellman is a KEM whose ciphertext is the ephemeral public key.

### 18.2 Properties of authenticated key exchange

| Property | Meaning |
|---|---|
| **Entity authentication** | Each party is assured of its peer's identity |
| **Key confirmation** | Evidence that the peer holds the same key |
| **Forward secrecy (FS)** | Compromise of long-term keys does not expose past session keys |
| **Key-compromise impersonation resistance** | Leaking my key does not let others impersonate *others to me* |
| **Unknown-key-share resistance** | A party cannot be tricked into believing it shares a key with the wrong peer |
| **Deniability** | The transcript is simulatable by a peer, so it proves nothing to third parties |

**Forward secrecy** is achieved by **ephemeral** Diffie-Hellman: session keys derive from fresh $`g^{a},g^{b}`$ that are erased after use, with long-term keys used only to *sign* (SIGMA, TLS 1.3) or authenticate. The failure of RSA key transport to provide FS is the central reason it was removed from TLS 1.3.

### 18.3 Public-key infrastructure

Authenticity of public keys is bootstrapped by **certificates**: signed bindings $`\mathrm{Cert}=\mathsf{Sign}_{\mathrm{sk}_{\text{CA}}}(\mathrm{subject},\mathrm{pk},\mathrm{validity},\mathrm{extensions})`$ in the X.509 format. Verification follows a chain $`\text{leaf}\to\text{intermediate}\to\text{root}`$ to a trust anchor in the client's store.

| Problem | Mechanism |
|---|---|
| **Revocation** | CRLs (large, stale); OCSP (privacy leak, soft-fail); OCSP stapling; short-lived certificates (the modern trend, with lifetimes shrinking toward weeks) |
| **Misissuance** | **Certificate Transparency**: append-only Merkle logs with signed certificate timestamps, so misissuance becomes publicly auditable |
| **CA compromise** | DigiNotar (2011), Comodo (2011) demonstrated that any single trusted CA can mint certificates for any domain, motivating CAA records and pinning |
| **Alternative trust models** | PGP web of trust, SSH trust-on-first-use, DANE/DNSSEC |

CT log consistency is verified by **Merkle consistency proofs** of size $`\mathcal{O}(\log N)`$, so an auditor can confirm that a log of size $`N'`$ is an append-only extension of the log of size $`N`$.

---

## 19. Transport Layer Security 1.3

TLS 1.3 (RFC 8446) is the canonical modern instantiation of the preceding theory. Its design is the product of two decades of attacks and of the first protocol standardized with extensive computer-aided formal verification.

### 19.1 Handshake flow

```
Client                                         Server

ClientHello
 + key_share (X25519 and/or hybrid)
 + signature_algorithms          -------->
                                               ServerHello
                                                + key_share
                                        {EncryptedExtensions}
                                        {Certificate}
                                        {CertificateVerify}
                              <--------        {Finished}
{Finished}                    -------->
[Application Data]            <------->        [Application Data]
```

Braces denote messages encrypted under handshake traffic keys, and brackets under application traffic keys. After a single round trip, both sides share a forward-secret key.

### 19.2 The key schedule

The schedule is a chain of HKDF-Extract and HKDF-Expand-Label applications, where $`\mathrm{DS}(S,\ell,M)=\mathrm{HKDF\text{-}Expand\text{-}Label}(S,\ell,\mathrm{Hash}(M),\mathrm{Hash.length})`$:

```math
\begin{aligned}
\mathrm{ES}&=\mathrm{HKDF\text{-}Extract}(0,\ \mathrm{PSK}\ \text{or}\ 0^{L}),\\
\mathrm{HS}&=\mathrm{HKDF\text{-}Extract}\bigl(\mathrm{DS}(\mathrm{ES},\texttt{"derived"},\varepsilon),\ (\mathrm{EC})\mathrm{DHE}\bigr),\\
\mathrm{MS}&=\mathrm{HKDF\text{-}Extract}\bigl(\mathrm{DS}(\mathrm{HS},\texttt{"derived"},\varepsilon),\ 0^{L}\bigr),
\end{aligned}
```

from which handshake and application traffic secrets are derived by $`\mathrm{DS}(\mathrm{HS},\texttt{"c hs traffic"},\mathrm{CH}..\mathrm{SH})`$ and its siblings, each expanded into an AEAD key and IV. The (EC)DHE input is a hybrid concatenation when a hybrid group is negotiated. **Every derived key is bound to the full transcript hash**, which prevents cross-protocol and downgrade manipulation.

### 19.3 Record protection

Each record is sealed by an AEAD (AES-128-GCM, AES-256-GCM, ChaCha20-Poly1305). The per-record nonce is the XOR of a static IV with the 64-bit sequence number $`s`$ left-padded with zeros:

```math
N_s=\mathrm{IV}\oplus(0^{32}\,\Vert\,[s]_{64}),
```

making nonce repetition impossible within a key epoch without any additional state on the wire. Keys are further rotated by `KeyUpdate`, so the AEAD data limit $`q\lesssim2^{24.5}`$ records for AES-GCM (from the confidentiality and integrity bounds) is respected.

### 19.4 What TLS 1.3 removed, and why

| Removed | Rationale |
|---|---|
| RSA key transport, static DH | No forward secrecy |
| CBC cipher suites, MAC-then-encrypt | Padding-oracle classes (BEAST, Lucky13, POODLE) |
| RC4, 3DES, export ciphers | Statistical biases, 64-bit blocks (Sweet32), FREAK and Logjam |
| TLS compression | CRIME |
| Renegotiation | Triple handshake and renegotiation attacks |
| Arbitrary DH groups | Weak-parameter attacks (only named groups remain) |

### 19.5 Zero round-trip resumption and its hazards

**0-RTT** early data is encrypted under a key derived from a PSK from a prior session, enabling a request in the first flight. It is **not forward secret** with respect to the PSK and is inherently **replayable**, because the server cannot distinguish a replay from a first delivery without shared state. Safe use is confined to idempotent requests.

### 19.6 Hybrid post-quantum key exchange in TLS

Deployed browsers and CDNs negotiate the hybrid group `X25519MLKEM768`, whose shared secret is the concatenation $`\mathrm{ss}_{\text{ML-KEM}}\Vert\mathrm{ss}_{\text{X25519}}`$ fed into the HKDF input above, so confidentiality survives as long as **either** component holds. Authentication (certificate signatures) is a separate and slower migration. Details are in Section 24.5.

---

## 20. Messaging Protocols and Ratcheting

### 20.1 Requirements of asynchronous secure messaging

A messaging protocol must work when the recipient is *offline*, must give **forward secrecy** and **post-compromise security**, and for groups must scale. TLS-style handshakes are inadequate because they presuppose a live peer.

### 20.2 X3DH

Signal's **Extended Triple Diffie-Hellman** lets Alice initiate a session with offline Bob by combining his published identity key $`IK_B`$, signed prekey $`SPK_B`$ and one-time prekey $`OPK_B`$ with her own identity key $`IK_A`$ and ephemeral key $`EK_A`$:

```math
\mathrm{SK}=\mathrm{KDF}\bigl(\mathrm{DH}(IK_A,SPK_B)\,\Vert\,\mathrm{DH}(EK_A,IK_B)\,\Vert\,\mathrm{DH}(EK_A,SPK_B)\,\Vert\,\mathrm{DH}(EK_A,OPK_B)\bigr).
```

The first two terms provide mutual authentication, the latter two provide forward secrecy, and the construction is **deniable**. The post-quantum successor **PQXDH** adds an ML-KEM encapsulation to the concatenation.

### 20.3 The Double Ratchet

Two interlocking ratchets drive per-message keys.

**Symmetric (KDF) ratchet.** For each message, a chain key evolves one way and emits a message key:

```math
(CK_{i+1},\ MK_{i})=\mathrm{KDF}_{CK}(CK_{i}).
```

Because $`\mathrm{KDF}`$ is one-way, exposure of $`CK_{i}`$ does not reveal $`MK_{j}`$ for $`j<i`$: **forward secrecy** at message granularity.

**Diffie-Hellman ratchet.** Whenever a new ratchet public key is received, both parties perform a fresh DH and reset the chains:

```math
(RK',\ CK)=\mathrm{KDF}_{RK}\bigl(RK,\ \mathrm{DH}(\mathrm{sk}_{\text{self}},\mathrm{pk}_{\text{peer}})\bigr).
```

Injection of fresh entropy "heals" the session after a transient compromise: **post-compromise security** (also called *self-healing* or *future secrecy*). The combined guarantee is the strongest practical notion available to two-party messaging.

### 20.4 Group messaging

Naive pairwise encryption costs $`\mathcal{O}(N)`$ per message. The **Messaging Layer Security** protocol (MLS, RFC 9420) arranges members as leaves of a **ratchet tree** (TreeKEM). A member update refreshes secrets along its leaf-to-root path, costing $`\mathcal{O}(\log N)`$ encryptions rather than $`\mathcal{O}(N)`$, while preserving forward secrecy and post-compromise security at the group level.

---

## 21. Authentication Mechanisms

### 21.1 Factors and their threat models

| Factor | Example | Principal weakness |
|---|---|---|
| **Knowledge** | Password | Guessable, phishable, reused |
| **Possession** | TOTP seed, hardware key | Theft, seed compromise, real-time phishing (for OTP) |
| **Inherence** | Biometric | Irrevocable, spoofable, templates are high-sensitivity data |

### 21.2 HOTP and TOTP

The HMAC-based one-time password (RFC 4226) is

```math
\mathrm{HOTP}(K,C)=\mathrm{Truncate}\bigl(\mathrm{HMAC\text{-}SHA\text{-}1}(K,C)\bigr)\bmod10^{d},
```

where $`\mathrm{Truncate}`$ selects the offset $`o=\mathrm{byte}_{19}\ \land\ \mathtt{0xf}`$, reads four bytes $`B_{o..o+3}`$ and masks the top bit to produce a 31-bit integer. The time-based variant (RFC 6238) sets the counter to

```math
C=\left\lfloor\frac{T-T_0}{X}\right\rfloor,\qquad X=30\,\text{s}\ \text{(typical)}.
```

A $`d`$-digit code carries only $`d\log_2 10\approx3.32\,d`$ bits ($`19.9`$ bits for $`d=6`$), so security is wholly dependent on **online rate limiting**: an adversary making $`q`$ guesses succeeds with probability about $`q/10^{6}`$, or about $`(2w+1)q/10^{6}`$ if the verifier accepts a drift window of $`\pm w`$ steps. The long-term **seed** is the true secret and must be encrypted at rest. HMAC-SHA-1 is acceptable here because HMAC needs no collision resistance (Section 9.1).

### 21.3 Phishing-resistant authentication: WebAuthn and passkeys

FIDO2 replaces shared secrets with per-origin signature key pairs. At registration the authenticator creates $`(\mathrm{sk},\mathrm{pk})`$ scoped to the relying-party identifier. At login the server sends a random challenge $`\chi`$ and the authenticator returns

```math
\sigma=\mathsf{Sign}_{\mathrm{sk}}\bigl(\mathrm{authData}\,\Vert\,H(\mathrm{clientData})\bigr),
```

where $`\mathrm{clientData}`$ contains $`\chi`$ and the **origin** observed by the browser. A phishing site on a different origin cannot elicit a valid assertion for the genuine origin, which makes the scheme **phishing-resistant by construction**, and a server breach leaks only public keys.

### 21.4 Password-authenticated key exchange

**PAKE** protocols (SPAKE2, OPAQUE) derive a high-entropy key from a low-entropy password such that an eavesdropper or active adversary can test **at most one password per protocol interaction** (no offline dictionary attack). **OPAQUE** is an *asymmetric* PAKE: the server stores no password-equivalent and, using an oblivious pseudorandom function, never sees the password.

### 21.5 JSON Web Tokens

A JWT is $`\mathrm{b64u}(\text{header})\,.\,\mathrm{b64u}(\text{payload})\,.\,\mathrm{b64u}(\text{sig})`$, with an HS256 signature

```math
\text{sig}=\mathrm{HMAC\text{-}SHA\text{-}256}\bigl(K,\ \mathrm{b64u}(\text{header})\,.\,\mathrm{b64u}(\text{payload})\bigr).
```

Well-known failure classes are: acceptance of `alg: none`; **algorithm confusion**, in which an RS256 verifier is tricked into treating its public key as an HMAC secret; weak (guessable) HMAC secrets susceptible to offline cracking; missing `exp`/`aud` validation; and `kid` injection. The defences are to **pin the accepted algorithm list**, use high-entropy keys, and always validate claims.

---

# Part VI. Adversarial Engineering

## 22. Side Channels and Implementation Pathologies

Most real-world cryptographic compromises arise not from breaking the mathematics but from the **leakage of secrets through the physical or logical behaviour of an implementation**. Formally, an adversary receives a leakage function $`\mathcal{L}(\text{state},\text{input})`$ in addition to input-output behaviour, and the security proofs of Sections 4 to 15 do not cover it.

### 22.1 Taxonomy

| Channel | Observable | Representative attack |
|---|---|---|
| **Timing** | Execution time | Kocher (1996) on RSA square-and-multiply; early-exit string comparison of MACs |
| **Cache** | Access pattern to cache lines | Prime+Probe, Flush+Reload against AES T-tables |
| **Transient execution** | Speculatively accessed data | Spectre, Meltdown |
| **Power / EM** | Instantaneous power draw | SPA, DPA, CPA (Kocher, Jaffe, Jun, 1999) |
| **Fault injection** | Induced computation errors | Bellcore attack on CRT-RSA; Rowhammer; voltage glitching |
| **Error / protocol oracle** | Distinguishable failure responses | Bleichenbacher, Vaudenay padding oracle, Lucky13 |
| **Compression oracle** | Ciphertext length | CRIME, BREACH |

### 22.2 The padding oracle in quantitative form

Against CBC with PKCS#7 padding, an oracle that reveals whether padding is valid lets an adversary decrypt a block $`C_i`$ one byte at a time by manipulating the preceding block $`C_{i-1}`$: each target byte requires at most $`256`$ queries (about $`128`$ on average), so a full $`16`$-byte block costs at most $`4096`$ queries. The attack applies directly to *any* system that authenticates after decrypting.

### 22.3 The cryptographic doom principle

Moxie Marlinspike's formulation states that if an implementation **performs any action on a message before verifying its authenticity**, it is likely to be vulnerable. The corollary is the engineering rule behind Encrypt-then-MAC and AEAD: *verify first, decrypt second, and release no plaintext (or distinguishable error) on failure.*

### 22.4 Countermeasures

- **Constant-time programming**: no secret-dependent branches, array indices or variable-latency instructions. Tag and token comparison uses `timingSafeEqual`.
- **Blinding**: randomize the operand, e.g. compute $`(c\,r^{e})^{d}\cdot r^{-1}\bmod n`$ for random $`r`$ to decorrelate timing from $`c`$.
- **Masking**: split a secret $`s=s_1\oplus s_2`$ so that first-order power analysis fails (attacks of order $`d`$ then require a number of traces that grows exponentially with $`d`$).
- **Verification of outputs**: recompute or verify a CRT-RSA signature before release, defeating Bellcore.
- **Memory-safe languages and vetted libraries**: Heartbleed (2014) leaked private keys through a buffer over-read in an otherwise sound protocol.

### 22.5 Protocol-level pathologies

| Pathology | Examples |
|---|---|
| **Downgrade** | POODLE, FREAK, Logjam: an active adversary forces weak parameters; mitigated by authenticating the negotiation transcript |
| **Replay** | 0-RTT data, unauthenticated tokens; mitigated by nonces, timestamps and single-use semantics |
| **Reflection** | Reusing a message in the opposite direction; mitigated by directional key separation |
| **Key reuse across purposes** | Using one key for both encryption and MAC, or signing and decryption; mitigated by KDF-based domain separation |
| **Missing context binding** | Signatures or ciphertexts replayed to another context; mitigated by authenticating the context (AEAD associated data) |

> **Relation to PlanIt.** The associated-data binding in `fieldCrypto.js` addresses the last row directly, and the single-use, short-TTL, fragment-borne magic links in `organizerMagicLink.js` address replay and logging exposure. A residual key-separation observation (the same key feeding AES-GCM and an HMAC in `fieldCrypto.js`) is recorded as finding F-11 in Section 27.

---

# Part VII. The Quantum Horizon

## 23. Quantum Cryptanalysis

### 23.1 Computational substrate

A **qubit** occupies a state $`\lvert\psi\rangle=\alpha\lvert0\rangle+\beta\lvert1\rangle`$ with $`\lvert\alpha\rvert^{2}+\lvert\beta\rvert^{2}=1`$. An $`n`$-qubit register inhabits a $`2^{n}`$-dimensional Hilbert space, evolves by **unitary** operators $`U`$ (so $`U^{\dagger}U=I`$), and yields a classical outcome upon measurement with probability $`\lvert\langle x\vert\psi\rangle\rvert^{2}`$. Quantum algorithms derive their advantage from interference among exponentially many amplitudes, **not** from trying all answers in parallel, which is why the speed-ups they achieve are structurally restricted to problems with exploitable algebraic regularity.

Physical qubits are noisy, so large computations require **quantum error correction**, typically the surface code, in which each *logical* qubit is composed of hundreds to thousands of *physical* qubits. Every published resource estimate for cryptanalysis therefore distinguishes logical from physical counts.

### 23.2 Shor's algorithm

Shor (1994) reduces factoring to **order finding**: given $`a`$ coprime to $`n`$, find the least $`r>0`$ with $`a^{r}\equiv1\pmod n`$. The quantum core performs **quantum phase estimation** on the unitary $`U_a:\lvert x\rangle\mapsto\lvert ax\bmod n\rangle`$ using the **quantum Fourier transform**

```math
\mathrm{QFT}_{N}\lvert x\rangle=\frac{1}{\sqrt N}\sum_{y=0}^{N-1}e^{2\pi i\,xy/N}\lvert y\rangle .
```

Measuring the first register yields $`y`$ with $`y/N\approx k/r`$ for a random integer $`k`$, from which the **continued-fraction expansion** recovers $`r`$. If $`r`$ is even and $`a^{r/2}\not\equiv-1\pmod n`$, then

```math
\gcd\bigl(a^{r/2}\pm1,\ n\bigr)
```

yields a nontrivial factor, an event that occurs with probability at least $`1/2`$ for random $`a`$. The gate complexity is polynomial, $`\mathcal{O}\bigl((\log n)^{2}(\log\log n)(\log\log\log n)\bigr)`$ with fast multiplication, against the **subexponential** $`L_n[\tfrac13,1.923]`$ for the best classical method.

The algorithm generalizes, via the **Hidden Subgroup Problem** over finite abelian groups, to the discrete logarithm in *any* group with efficient arithmetic, and in particular to $`\mathbb{F}_p^{*}`$ and to elliptic curves. **Every cryptosystem in Sections 12 to 15 falls**, including RSA, Diffie-Hellman, DSA, ECDH, ECDSA, EdDSA, BLS, and pairing-based encryption.

**Resource estimates.** All figures below are published estimates, not forecasts of capability:

| Target | Estimate | Source |
|---|---|---|
| RSA-2048 | Approximately $`2\times10^{7}`$ noisy physical qubits, about 8 hours | Gidney and Ekera, 2021 |
| RSA-2048 | Fewer than $`10^{6}`$ noisy physical qubits, under a week, with improved arithmetic | Gidney, 2025 |
| 256-bit prime-curve ECDLP | $`9n+2\lceil\log_2n\rceil+10=2330`$ logical qubits and $`\mathcal{O}(n^{3}\log n)`$ Toffoli gates | Roetteler, Naehrig, Svore, Lauter, 2017 |

Two observations temper alarm. First, the estimates assume surface-code error correction at physical error rates and gate speeds that no existing machine meets at scale. Second, the *trend* of the estimates (a decrease of roughly one to two orders of magnitude over successive papers) is itself the principal planning signal, which is why standards bodies treat migration as a multi-year engineering programme rather than a reaction to a single announcement.

### 23.3 Grover's algorithm and its limits

Grover (1996) searches an unstructured space of size $`N`$ using amplitude amplification. With $`\theta=\arcsin(1/\sqrt N)`$, after $`j`$ iterations the success probability is $`\sin^{2}\bigl((2j+1)\theta\bigr)`$, maximized at

```math
j^{*}=\left\lfloor\frac{\pi}{4}\sqrt N\right\rfloor ,
```

so a $`k`$-bit key search needs about $`\tfrac{\pi}{4}2^{k/2}`$ sequential oracle evaluations. The Bennett-Bernstein-Brassard-Vazirani theorem proves that **no quantum algorithm can do asymptotically better** for unstructured search, so the speed-up is exactly quadratic.

Three factors make Grover substantially weaker in practice than the headline suggests:

1. **Poor parallelization.** Distributing across $`P`$ devices reduces depth only to $`\tfrac{\pi}{4}\sqrt{N/P}`$, so $`P`$ times the hardware buys merely a $`\sqrt P`$ speed-up. Total work *increases* to $`\sqrt{NP}`$.
2. **Deep, fault-tolerant circuits.** Each iteration evaluates a full reversible implementation of the primitive (for AES-256, tens of thousands of logical gates), and the whole sequence must remain coherent for $`\approx2^{127}`$ iterations.
3. **Depth limits.** NIST's security categories impose a `MAXDEPTH` constraint between $`2^{40}`$ and $`2^{96}`$ logical gates on realistic quantum computation, beyond which sequential Grover search is infeasible.

Consequently the consensus rule is **double the symmetric key length** and **double the hash output length for preimage resistance** and no more:

| Primitive | Classical strength | Post-Grover strength | NIST PQ category |
|---|---|---|---|
| AES-128 | 128 | $`\approx64`$ nominal | 1 |
| AES-192 | 192 | $`\approx96`$ nominal | 3 |
| **AES-256** | 256 | $`\approx128`$ nominal | **5** |
| HMAC-SHA-256 (key search) | 256 | $`\approx128`$ | adequate |
| SHA-256 preimage | 256 | $`\approx128`$ | adequate |

### 23.4 Collision finding and other quantum algorithms

The **Brassard-Hoyer-Tapp** algorithm finds collisions in an $`n`$-bit hash using $`\mathcal{O}(2^{n/3})`$ queries, but it requires $`\mathcal{O}(2^{n/3})`$ quantum-accessible memory. Bernstein's cost analysis shows that, once memory is priced realistically, a **classical parallel rho** attack matches or beats BHT, so SHA-256 retains its practical $`128`$-bit collision resistance.

Other relevant results:

- **Simon's algorithm** (period finding over $`\mathbb{Z}_2^{n}`$) breaks Even-Mansour and several MAC and AE constructions *in the superposition-query model* (Kaplan, Leurent, Leverrier, Naya-Plasencia). This is a model-level caution for novel constructions, with no impact on standard AES-based modes in the standard classical-query setting.
- **Kuperberg's algorithm** solves the dihedral hidden subgroup problem in subexponential time, determining the concrete security of isogeny-based schemes.
- **Quantum random oracle model (QROM).** Proof techniques for ROM do not automatically carry over when an adversary can query $`H`$ in superposition. Boneh, Dagdelen, Fischlin, Lehmann, Schaffner and Zhandry (2011) established the QROM, and Fiat-Shamir-based lattice signatures are proved in it.

### 23.5 The harvest-now-decrypt-later threat model

An adversary $`\mathcal{A}_{\text{hndl}}`$ records ciphertext and handshake transcripts today for decryption once a cryptographically relevant quantum computer (CRQC) exists. Define $`X`$ as the required **confidentiality lifetime** of the data, $`Y`$ as the **migration time** to a quantum-safe replacement, and $`Z`$ as the time until a CRQC. Mosca's inequality states that exposure is possible whenever

```math
X+Y>Z .
```

The inequality isolates which assets warrant urgency. **Key establishment** for long-lived secrets is prioritized because the *capture* happens now. **Signatures** are comparatively less urgent for ephemeral authentication (a signature can only be forged at the moment of a live attack) yet become urgent for **long-lived trust anchors** (root CAs, firmware-signing keys, document timestamps), since their validity horizon is long and they cannot be recalled easily.

### 23.6 Quantum key distribution is not a drop-in alternative

**QKD** (BB84, E91) exploits the no-cloning theorem and the disturbance caused by measurement to detect eavesdropping on a photonic channel, yielding keys whose secrecy is information-theoretic. Its engineering limits are significant: it needs dedicated hardware and a physical link (range-limited without trusted relays), it still needs **pre-authenticated classical channels** (using symmetric or post-quantum authentication), it provides key agreement only with no signatures, and it is vulnerable to implementation side channels. Major national agencies (NSA, ANSSI, BSI, NCSC) therefore recommend **post-quantum cryptography** over QKD for general use.

---

## 24. Post-Quantum Cryptography

### 24.1 Standardization landscape

Following a multi-year, open, international competition, NIST published its first post-quantum standards in August 2024.

| Standard | Algorithm | Role | Hardness basis |
|---|---|---|---|
| **FIPS 203** | ML-KEM (CRYSTALS-Kyber) | Key encapsulation | Module-LWE |
| **FIPS 204** | ML-DSA (CRYSTALS-Dilithium) | Digital signature | Module-LWE, Module-SIS |
| **FIPS 205** | SLH-DSA (SPHINCS+) | Stateless hash-based signature | Hash function security |
| FIPS 206 (in development) | FN-DSA (Falcon) | Compact lattice signature | NTRU-SIS |
| Selected 2025 | HQC | Backup KEM (code-based) | Syndrome decoding problem |

Related stateful hash-based signatures **XMSS** (RFC 8391) and **LMS** (RFC 8554) are approved for specific high-assurance uses. Draft NIST transition guidance proposes deprecating quantum-vulnerable public-key algorithms at the 112-bit security level around 2030 and disallowing them around 2035, with the dates subject to the final text.

### 24.2 Lattice foundations

A **lattice** is the discrete additive group $`\Lambda(\mathbf{B})=\lbrace \mathbf{B}\mathbf{z}:\mathbf{z}\in\mathbb{Z}^{n}\rbrace`$ for a basis $`\mathbf{B}`$. Fundamental problems are:

- **SVP**: find a shortest nonzero vector, of length $`\lambda_1(\Lambda)`$ (heuristically $`\approx\sqrt{n/(2\pi e)}\,\det(\Lambda)^{1/n}`$, the Gaussian heuristic).
- **CVP**: find the lattice vector closest to a target point.

The **LLL** algorithm approximates SVP within $`2^{\mathcal{O}(n)}`$ in polynomial time, and **BKZ** with block size $`\beta`$ achieves root Hermite factor $`\delta\approx\bigl((\pi\beta)^{1/\beta}\,\beta/(2\pi e)\bigr)^{1/(2(\beta-1))}`$ at the cost of solving SVP in dimension $`\beta`$ repeatedly. Lattice sieving costs about $`2^{0.292\beta}`$ classically and $`2^{0.265\beta}`$ with quantum speed-ups, which sets the **core-SVP** security estimates.

**Learning With Errors (LWE)** (Regev, 2005). For secret $`\mathbf{s}\in\mathbb{Z}_q^{n}`$, error distribution $`\chi`$ over small integers and uniformly random $`\mathbf{A}\in\mathbb{Z}_q^{m\times n}`$:

```math
(\mathbf{A},\ \mathbf{b}=\mathbf{A}\mathbf{s}+\mathbf{e}\bmod q)\ \approx_c\ (\mathbf{A},\ \mathbf{u}),\qquad \mathbf{u}\xleftarrow{R}\mathbb{Z}_q^{m}.
```

Regev proved a **worst-case to average-case reduction**: solving LWE on average implies a *quantum* algorithm for approximate worst-case lattice problems (GapSVP, SIVP). This is a rare example of an assumption with a worst-case foundation. Structured variants (**Ring-LWE** over $`R_q=\mathbb{Z}_q[X]/(X^{n}+1)`$, and **Module-LWE** over $`R_q^{k}`$) trade a modest loss of theoretical grounding for dramatic gains in efficiency and key size.

### 24.3 ML-KEM in detail

ML-KEM operates over $`R_q=\mathbb{Z}_{3329}[X]/(X^{256}+1)`$. The modulus satisfies $`3329=13\cdot256+1`$, so $`q\equiv1\pmod{256}`$, which supplies the roots of unity needed for a fast **number-theoretic transform** (NTT) multiplication of polynomials.

**Core public-key encryption (K-PKE).** With module rank $`k`$ and small noise sampled from a centered binomial distribution $`\chi_\eta`$:

```math
\begin{aligned}
\textbf{KeyGen:}\ &\ \mathbf{A}\in R_q^{k\times k},\ \mathbf{s},\mathbf{e}\leftarrow\chi_{\eta_1}^{k},\quad \mathbf{t}=\mathbf{A}\mathbf{s}+\mathbf{e},\quad \mathrm{pk}=(\mathbf{t},\rho),\ \mathrm{sk}=\mathbf{s},\\
\textbf{Enc}(m):\ &\ \mathbf{r},\mathbf{e}_1\leftarrow\chi_{\eta_1}^{k},\ e_2\leftarrow\chi_{\eta_2},\quad \mathbf{u}=\mathbf{A}^{\top}\mathbf{r}+\mathbf{e}_1,\quad v=\mathbf{t}^{\top}\mathbf{r}+e_2+\lceil q/2\rfloor\,m,\\
\textbf{Dec}:\ &\ m=\mathrm{Round}\bigl(v-\mathbf{s}^{\top}\mathbf{u}\bigr).
\end{aligned}
```

Correctness follows from the identity

```math
v-\mathbf{s}^{\top}\mathbf{u}=\lceil q/2\rfloor\,m+\underbrace{\mathbf{e}^{\top}\mathbf{r}+e_2-\mathbf{s}^{\top}\mathbf{e}_1}_{\text{small noise}},
```

and rounding recovers $`m`$ whenever the noise term has magnitude below $`q/4`$. Ciphertext components $`\mathbf{u},v`$ are additionally **compressed** by dropping low-order bits (parameters $`d_u=10`$, $`d_v=4`$ for ML-KEM-768), which adds a small controlled noise.

**CCA security via the Fujisaki-Okamoto transform.** K-PKE is only IND-CPA. The KEM is made IND-CCA2 by deriving the encryption randomness from the message, re-encrypting during decapsulation, and comparing: on mismatch the decapsulator returns a pseudorandom value derived from a secret (**implicit rejection**), denying the adversary a distinguishable failure oracle.

| Parameter set | $`k`$ | Encapsulation key | Ciphertext | Shared secret | NIST category | Failure probability $`\delta`$ |
|---|---|---|---|---|---|---|
| ML-KEM-512 | 2 | 800 B | 768 B | 32 B | 1 | $`2^{-139}`$ |
| **ML-KEM-768** | 3 | **1184 B** | **1088 B** | 32 B | **3** | $`2^{-164}`$ |
| ML-KEM-1024 | 4 | 1568 B | 1568 B | 32 B | 5 | $`2^{-174}`$ |

### 24.4 Signatures: ML-DSA, SLH-DSA and Falcon

**ML-DSA** applies the **Fiat-Shamir with aborts** paradigm (Lyubashevsky) over the ring with modulus $`q=8380417=2^{23}-2^{13}+1`$. The signer samples a masking vector $`\mathbf{y}`$, computes a commitment $`\mathbf{w}=\mathbf{A}\mathbf{y}`$, derives a challenge $`c`$ from $`H(\mathrm{HighBits}(\mathbf{w})\,\Vert\,\mu)`$, and responds with $`\mathbf{z}=\mathbf{y}+c\mathbf{s}_1`$. **Rejection sampling** discards any response whose distribution would leak information about $`\mathbf{s}_1`$ (the "abort"), so the output distribution is independent of the secret. Public keys are $`1312`$ to $`2592`$ bytes and signatures $`2420`$ to $`4627`$ bytes across the three parameter sets.

**SLH-DSA** (SPHINCS+) is conservative: its security reduces **only** to properties of the underlying hash function. It builds a **hypertree** of Merkle trees whose leaves are one-time signatures (WOTS+) and few-time signatures (FORS) so that no state need be tracked. The price is size, with signatures from roughly $`7.8`$ KB to $`49`$ KB.

**Hash-based building blocks.** The **Lamport one-time signature** signs an $`n`$-bit digest by revealing, for each bit $`i`$, the preimage $`x_{i,b_i}`$ from a secret table of $`2n`$ values whose hashes form the public key. Winternitz (WOTS) compresses this at a computational cost via hash chains of length $`w`$. In *stateful* schemes (XMSS, LMS) **reusing a one-time key is catastrophic**, which demands rigorous state management.

**Falcon** (FN-DSA) uses NTRU lattices and Gaussian preimage sampling (GPV framework), giving signatures of about $`666`$ bytes at level 1. The sampler requires careful constant-time floating-point arithmetic, which raises implementation risk.

### 24.5 Hybrid constructions

During migration, the recommended design is a **hybrid** combiner that tolerates a latent failure of either component. A KEM combiner derives

```math
K=\mathrm{KDF}\bigl(K_{\text{classical}}\ \Vert\ K_{\text{PQ}}\ \Vert\ \mathrm{ct}_{\text{classical}}\ \Vert\ \mathrm{ct}_{\text{PQ}}\ \Vert\ \text{context}\bigr),
```

with the ciphertexts included to retain IND-CCA2 security in the presence of a weak component. In TLS 1.3 the group `X25519MLKEM768` concatenates the two shared secrets before HKDF-Extract. If at least one component is secure then

```math
\mathrm{Adv}^{\text{ind-cca}}_{\text{hybrid}}\ \lesssim\ \min\bigl(\mathrm{Adv}_{\text{ML-KEM}},\ \mathrm{Adv}_{\text{X25519}}\bigr)+\mathrm{negl}(\lambda).
```

### 24.6 Cautionary history

The post-quantum candidates have not been uniformly resilient, and this record justifies the hybrid posture.

| Scheme | Family | Outcome |
|---|---|---|
| **SIKE / SIDH** | Supersingular isogeny | Broken in 2022 by Castryck and Decru in about an hour on a single core, using Kani's theorem on glue-and-split isogenies |
| **Rainbow** | Multivariate | Broken in 2022 by Beullens in roughly a weekend on a laptop |
| Several lattice and code candidates | Various | Eliminated during the NIST process by structural or parameter attacks |

Lattice schemes remain the most scrutinized, though their security estimates (core-SVP) are subject to refinement as sieving and dual-attack analyses evolve.

### 24.7 Migration doctrine

1. **Inventory.** Produce a *cryptographic bill of materials* of every primitive, key length, protocol version and external dependency.
2. **Prioritize by Mosca.** Address long-shelf-life confidentiality (key exchange) first, long-lived trust anchors (signatures) second.
3. **Build agility.** Versioned envelopes, algorithm identifiers, and tested key-rotation paths (the pattern of Section 26.9) must exist *before* a flag day.
4. **Prefer platform-led adoption.** Use vetted libraries and managed TLS terminators in **hybrid** mode rather than implementing lattice arithmetic in application code.
5. **Re-baseline periodically.** Re-read advisories and standards on a fixed cadence.

> **Relation to PlanIt.** PlanIt's own primitives are symmetric and hash-based, so the Grover analysis of Section 23.3 applies and shows ample margin. The exposed surface is the TLS key exchange terminated by third-party infrastructure (Section 19.6) and Bitcoin's ECDSA (Section 26.7), and the roadmap of Section 27 follows the doctrine above.

---

# Part VIII. PlanIt

PlanIt is a hosted event-management platform: guest lists, QR check-in, seating, staff coordination and payments, delivered through a Node.js and Express backend with MongoDB, Redis, Socket.IO channels, a frontend host and auxiliary router and watchdog services. This Part applies the preceding theory to that system. Its cryptographic posture can be summarized in a single sentence: **PlanIt composes standard, library-provided symmetric and hash-based primitives, and delegates its entire public-key surface to infrastructure and to the Bitcoin protocol.**

## 25. PlanIt Architecture Mapped onto the Theory

### 25.1 Trust boundaries and cryptographic surfaces

```
  Browser / guest device                                       Staff device (PIN login)
        |                                                              |
        |  TLS 1.3 (hybrid key exchange if edge supports it)           |
        v                                                              v
  +-----------------------+   TLS    +------------------------------------------+
  | Frontend host / CDN   |--------->|  Backend (Node.js / Express / Socket.IO) |
  +-----------------------+          |   HMAC-SHA-256   : keys, signing, mesh   |
                                     |   AES-256-GCM    : payment PII, audit    |
                                     |   bcrypt         : passwords, recovery   |
                                     |   SHA-256        : token hashes          |
                                     |   CSPRNG         : tokens, codes, IVs    |
                                     |   JWT (HS256)    : sessions              |
                                     +-----------+-------------------+----------+
                                                 | TLS               | TLS
                                                 v                   v
                                          MongoDB provider     Redis provider
                                                 |
                              Bitcoin: watch-only xpub, secp256k1 (protocol-bound)
```

Every arrow labelled TLS is an **asymmetric** exposure controlled by a third party. Every primitive inside the backend box is **symmetric or hash-based**.

### 25.2 Primitive inventory

| Mechanism | Location | Primitive | Theory |
|---|---|---|---|
| Key hierarchy | `backend/keys.js` | HMAC-SHA-256 as PRF, label `planit::<purpose>` | Section 9.3 |
| Integrity proofs | `backend/keys.js` | Three chained HMACs, `timingSafeEqual`, re-run every 4 hours | Sections 9.1, 9.4 |
| Response signing | `middleware/responseSigning.js` | HMAC over `path:body`, header `X-PlanIt-Sig` | Section 9.1 |
| Payment PII at rest | `services/payments/fieldCrypto.js` | AES-256-GCM, 96-bit IV, AAD record binding | Section 6.4 |
| Audit and analytics at rest | `models/AuditLog.js`, `models/PlatformAnalytics.js` | AES-256-GCM, 128-bit IV | Section 6.4 |
| Blind indexes | `models/PlatformAnalytics.js` | Truncated HMAC-SHA-256 under a derived key | Sections 6.6, 9.3 |
| GitHub token, TOTP seeds | `services/githubService.js`, `models/Employee.js` | AES-256-GCM, $`K=\mathrm{SHA\text{-}256}(\text{secret})`$ | Section 6.4 |
| Organizer magic links | `services/organizerMagicLink.js` | 256-bit CSPRNG token, SHA-256 at rest | Section 11 |
| Passwords, recovery codes | `eventCreation.js`, `routes/events.js` | bcrypt (cost 10) | Section 10.3 |
| Sessions | `middleware/auth.js`, `eventCreation.js` | JWT HS256, 24 hour (some 7 day) lifetimes | Section 21.5 |
| Service mesh authentication | `middleware/mesh.js`, `meshVisitor.js` | HMAC-SHA-256 over timestamp and identity | Section 9.1 |
| Bitcoin receive addresses | `services/payments/bitcoin.js` | BIP32 public derivation, P2WPKH over secp256k1 | Section 14 |
| Invite and ticket codes | `routes/events.js`, `utils/rsvpTicket.js` | `crypto.randomInt` over an alphabet (rejection sampling) | Section 11.3 |

### 25.3 The relation between PlanIt's design and the theory

Four design decisions deserve explicit recognition because each corresponds to a principle established earlier.

1. **Do not implement primitives.** All cryptography is delegated to Node's `crypto` (OpenSSL) and to audited libraries (`bcryptjs`, `jsonwebtoken`, `bitcoinjs-lib`, `tiny-secp256k1`). This avoids the entire class of Section 22 implementation pathologies at the primitive level.
2. **Authenticated encryption with context binding.** The associated-data parameter in `fieldCrypto.js` realizes the AEAD context-binding doctrine of Sections 6.3 and 22.5.
3. **Hash-then-store for high-entropy tokens.** Magic links use the correct design for 256-bit secrets, where no slow hash is needed (Section 26.4).
4. **Watch-only custody.** The server holds only an extended *public* key, so a complete server compromise cannot authorize a spend. This is a **separation of duties** argument: the capability to *receive* and the capability to *spend* live in different trust domains.

---

## 26. Quantitative Analysis of PlanIt Primitives

### 26.1 AES-256-GCM envelope for payment PII

**Format.** `v1.<iv>.<tag>.<ct>`, each field base64url. For $`K\in\lbrace 0,1\rbrace ^{256}`$, IV $`N\xleftarrow{R}\lbrace 0,1\rbrace ^{96}`$ and AAD $`A`$ identifying the record, the construction is exactly the GCM of Section 6.4.

**IV collision.** With $`q`$ messages under one key,

```math
\Pr[\text{IV collision}]\ \le\ \binom{q}{2}2^{-96}\ \approx\ \frac{q^{2}}{2^{97}} .
```

| Messages $`q`$ under one key | $`\Pr[\text{IV collision}]`$ |
|---|---|
| $`10^{6}\ (\approx2^{19.9})`$ | $`\approx2^{-57.1}`$ |
| $`10^{7}\ (\approx2^{23.3})`$ | $`\approx2^{-50.5}`$ |
| $`2^{32}`$ (NIST limit for random IVs) | $`\approx2^{-33}`$ |

A repeated IV leaks $`P_1\oplus P_2`$ and exposes the GHASH key $`H`$ (Section 6.4), so rotation well before $`2^{32}`$ invocations per key is required. At the platform's payment volumes the margin is enormous.

**Integrity.** The per-attempt forgery probability is at most $`\ell/2^{128}`$ for $`\ell`$ authenticated blocks, so $`q_v`$ online attempts succeed with probability at most $`q_v\ell/2^{128}`$.

**Record binding.** Relocating a ciphertext from one invoice to another changes $`A`$, hence $`\mathrm{GHASH}`$ and the tag, and decryption fails except with probability $`\le\ell\,2^{-128}`$. This defeats the *ciphertext relocation* attack available to an adversary $`\mathcal{A}_{\text{db}}`$ who can write to the database.

**Key rotation.** `PAYMENTS_ENC_KEY_PREV` supports dual-key decryption (Section 26.9).

**Failure mode.** `decrypt()` returns the empty string on any failure rather than throwing. This is safe only if every caller treats `''` as an authentication failure, never as a legitimately empty field. It is an *API ergonomics* hazard rather than a cryptographic flaw, and the **fail-closed** behaviour of `keys()` in production (refusing to run without `PAYMENTS_ENC_KEY`) is exactly right.

**Quantum.** Grover needs $`\lfloor\tfrac{\pi}{4}\sqrt{2^{256}}\rfloor\approx2^{127.65}`$ serial oracle evaluations (Section 23.3). Verdict: **resilient**.

### 26.2 Audit log, analytics and GitHub-token encryption

`AuditLog.js` and `PlatformAnalytics.js` encrypt with AES-256-GCM under `AUDIT_ENCRYPTION_KEY` (64 hex characters, i.e. 256 bits), drawing a **128-bit** random IV. NIST SP 800-38D permits IVs other than 96 bits, in which case $`J_0=\mathrm{GHASH}_H(N\Vert\mathrm{pad}\Vert[\lvert N\rvert]_{128})`$. The collision probability for random 128-bit IVs is smaller, $`\approx q^{2}/2^{129}`$, though the non-96-bit path carries a marginally weaker analysis and 96 bits remains the recommended fast path.

**Fail-open degradation.** Both modules, when the key is absent or malformed, print a warning and store the payload as **base64**, which is an *encoding* and offers no confidentiality. This contrasts with the fail-closed `fieldCrypto.js`. In a production deployment the absence of the key should abort start-up (finding F-12).

`githubService.js` derives its AES key as $`K=\mathrm{SHA\text{-}256}(\texttt{secrets.db})`$ and writes `v2:<iv>:<tag>:<ct>` with a 96-bit random IV. Because `secrets.db` is itself a 256-bit HMAC output, the extra hash is harmless but redundant: it is an *unsalted, unlabelled* derivation. A labelled derivation (Section 9.3) with a rotation path is cleaner (finding F-4).

### 26.3 The key hierarchy and HMAC-based authentication

**Derivation.** With master $`K_m=\texttt{PLANIT\_LICENSE\_KEY}`$ (validated as exactly 64 hex characters) and purpose labels $`p`$,

```math
K_p\;=\;\mathrm{HMAC}_{K_m}\bigl(\texttt{"planit::"}\,\Vert\,p\bigr),\qquad p\in\{\texttt{jwt-signing-secret},\ \texttt{socket-auth-secret},\ \texttt{db-field-encryption},\ \texttt{response-signing},\dots\}.
```

An implementation detail worth recording: the code passes the key to HMAC as the **64-character ASCII string**, not the 32 decoded bytes. The key is therefore exactly one SHA-256 block ($`B=64`$ bytes, so it is neither hashed nor padded) while its **entropy remains 256 bits** (4 bits per hex character). The security claim is unaffected, and the derived value is returned as a 64-character hex string which is likewise used as ASCII key material by downstream consumers. Distinct labels yield computationally independent keys, with

```math
\Bigl\lvert\Pr[\mathcal{A}(K_{p_1},K_{p_2})=1]-\Pr[\mathcal{A}(U_{256},U_{256})=1]\Bigr\rvert\ \le\ \mathrm{Adv}^{\text{prf}}_{\mathrm{HMAC}} .
```

**Integrity proofs.** `verifyIntegrity()` recomputes three chained HMAC values and compares them to environment-supplied proofs with `timingSafeEqual`, re-running every four hours. This is a **deployment-consistency and licence check**, not a defence against an adversary who already holds $`K_m`$, since such an adversary can compute the proofs.

**Response signing.** `signResponse` emits $`\sigma=\mathrm{HMAC}_{K_{\text{sig}}}(\mathrm{path}\,\Vert\,\texttt{":"}\,\Vert\,\mathrm{body})`$ with a full 256-bit tag, so $`\Pr[\text{forgery}]\le q_v/2^{256}+\mathrm{Adv}^{\text{prf}}`$. The signature binds the path (context) and the exact JSON serialization, but contains **no timestamp or nonce**, so it authenticates *origin and integrity* but does not prevent **replay** of a previously signed response (finding F-15). A verifier must also reproduce the byte-exact serialization.

**Mesh authentication.** `mesh.js` transmits `timestamp:callerName:hmac`, enforces a freshness window against the clock and compares with `timingSafeEqual`. A freshness window converts a replayable MAC into a **time-bounded** one, with residual replay risk inside the window unless a nonce cache is kept.

**JWT sessions.** Sessions are HS256 tokens signed under $`K_{\text{jwt}}`$ with 24 hour lifetimes (with some 7 day tokens). With `jsonwebtoken` version 9 and a string secret, the default accepted algorithms are restricted to the HMAC family and `none` is rejected, so algorithm confusion is already largely mitigated. Pinning `{ algorithms: ['HS256'] }` explicitly (finding F-1) makes the guarantee independent of library defaults.

### 26.4 Magic links: a worked entropy and timing argument

`organizerMagicLink.js` issues $`\tau=\texttt{base64url}(\texttt{randomBytes}(32))`$, stores $`h=\mathrm{SHA\text{-}256}(\tau)`$, sets a $`60`$ minute expiry, a $`60`$ second re-issue cooldown, atomically consumes on use (`findOneAndUpdate` on `usedAt: null`), revokes any prior link for the same event and purpose, and carries the token in the URL **fragment** (`#...`), which browsers do not transmit to servers, and so does not reach server logs or `Referer` headers.

**Guessing bound.** With a uniformly random 256-bit token, an adversary making $`q`$ online attempts succeeds with probability at most $`q/2^{256}`$.

**Why plain SHA-256 suffices.** Hash storage with no salt or stretching is sound *only because* $`H_\infty(\tau)=256`$: an offline preimage search costs $`2^{256}`$ classical and $`2^{128}`$ quantum evaluations (Section 8.1). Contrast with passwords (Section 10), where low entropy forces a slow salted function.

**No timing oracle in lookup.** The database lookup is keyed by $`h=H(\tau)`$, so any timing variation reveals information about $`h`$, never about $`\tau`$, and by preimage resistance $`h`$ gives no usable information about $`\tau`$. Hash-then-lookup therefore eliminates the byte-by-byte comparison attack of Section 9.4 *by construction*.

**Atomic consumption** makes redemption a compare-and-swap, so exactly one concurrent caller wins, closing a time-of-check to time-of-use race (a replay-class pathology, Section 22.5).

### 26.5 Passwords and recovery codes

**bcrypt.** Account and event passwords and recovery codes are hashed with `bcryptjs` at cost $`c=10`$, so $`2^{10}=1024`$ iterations of the expensive key schedule per guess (Section 10.3). Expected offline work is $`G\cdot2^{c}`$.

**Password entropy and the policy gap.** For uniformly random printable-ASCII passwords of length $`n`$ ($`a=95`$, $`\log_2 95\approx6.57`$):

| Length $`n`$ | $`H_{\min}=n\log_2 95`$ | Expected classical guesses $`2^{H-1}`$ | Expected bcrypt-10 key-schedule iterations |
|---|---|---|---|
| **4** | **26.3 bits** | $`2^{25.3}`$ | $`2^{35.3}`$ |
| 6 | 39.4 bits | $`2^{38.4}`$ | $`2^{48.4}`$ |
| 8 | 52.6 bits | $`2^{51.6}`$ | $`2^{61.6}`$ |
| 10 | 65.7 bits | $`2^{64.7}`$ | $`2^{74.7}`$ |
| 12 | 78.8 bits | $`2^{77.8}`$ | $`2^{87.8}`$ |

The repository enforces `accountPassword.length >= 4` in `routes/events.js` (and 6 for event passwords, 6 for administrative passwords). The exhaustive space of a 4-character password is $`95^{4}\approx8.15\times10^{7}`$ candidates. Assuming on the order of $`10^{3}`$ to $`10^{4}`$ bcrypt-10 evaluations per second per high-end GPU, exhaustive search takes hours on one device and minutes on a small cluster. Real passwords are drawn from far lower-entropy human distributions, so the effective margin is thinner still. **No work factor repairs a policy that admits a small search space** (Section 10.5): the remedy is a higher minimum (for example 10) together with breach-list screening, as in NIST SP 800-63B (finding F-2).

**bcrypt input truncation.** bcrypt processes at most 72 bytes, while the validators admit up to 200 characters. Characters beyond byte 72 are silently ignored (finding F-14). Remedies include a fixed upper bound of 72 bytes or a keyed pre-hash (for example, base64 of an HMAC of the password), taking care that the pre-hash output contains no NUL bytes.

**Recovery codes.** `eventCreation.js` generates five groups of `randomBytes(2)` in uppercase hex, so $`5\times16=80`$ bits of entropy. Offline recovery after a hash leak costs about $`2^{79}\cdot2^{10}=2^{89}`$ iterations classically, and a Grover search needs about $`\tfrac{\pi}{4}2^{40}\approx2^{39.65}`$ *deep sequential* bcrypt evaluations, far beyond near-term capability. Online guessing is bounded by rate limits and the 365 day expiry. The code is adequate today but lies **below the 128-bit post-quantum design target**. Widening to 128 bits (eight groups of four bytes, or $`\lceil128/\log_2 32\rceil=26`$ characters of Crockford base32) costs nothing in security UX and removes the question (finding F-3).

**Random code generation.** Invite codes and ticket codes draw each character with `crypto.randomInt(alphabet.length)`, which applies rejection sampling (Section 11.3), so there is no modulo bias. Team-password generation additionally enforces one character from each class and applies an unbiased Fisher-Yates shuffle over `randomInt`.

### 26.6 Transport security

TLS key establishment is the **one place where harvest-now-decrypt-later applies to PlanIt's traffic** (Section 23.5), because it is performed by providers and uses elliptic-curve Diffie-Hellman.

| Link | Terminated by | Action |
|---|---|---|
| Browser to frontend and API | Host / CDN | Confirm TLS 1.3 and negotiation of `X25519MLKEM768` in the browser's connection details |
| Backend to MongoDB | Database provider | Confirm TLS 1.3; adopt hybrid groups when provider and driver support them |
| Backend to Redis | Redis provider | Same |
| Backend to third-party APIs | Third parties | Outbound; depends on the remote edge |
| Embeds (`/embed/*`) | Frontend host | Public data only; standard TLS |

### 26.7 Bitcoin payments: secp256k1 and BIP32

**Watch-only derivation.** `bitcoin.js` accepts an extended **public** key (`BTC_XPUB`) and refuses to start if given a private key (`isNeutered()` check). It derives receive addresses by **non-hardened public child derivation** (BIP32). With parent public key $`K_{\text{par}}`$, chain code $`c_{\text{par}}`$ and index $`i<2^{31}`$:

```math
I=\mathrm{HMAC\text{-}SHA\text{-}512}\bigl(c_{\text{par}},\ \mathrm{ser}_P(K_{\text{par}})\,\Vert\,\mathrm{ser}_{32}(i)\bigr),\qquad
I=I_L\Vert I_R,\qquad
K_i=I_L\cdot G+K_{\text{par}},\quad c_i=I_R .
```

The corresponding private derivation is $`k_i=I_L+k_{\text{par}}\bmod n`$, which is why a public node can derive public children without any secret. The well-known corollary is that **an extended public key together with any single non-hardened child private key reveals the parent private key**, since $`k_{\text{par}}=k_i-I_L\bmod n`$ with $`I_L`$ computable from public data. The wallet must therefore never export child private keys alongside the xpub. An xpub also reveals *all* addresses derivable from it, which is a **privacy** exposure (address linkage) but not a custody exposure.

**Address format.** `deriveAddress` produces native SegWit pay-to-witness-public-key-hash (P2WPKH, `bc1q...`) addresses,

```math
\text{addr}=\mathrm{Bech32}\bigl(\texttt{hrp},\ 0,\ \mathrm{RIPEMD160}(\mathrm{SHA\text{-}256}(K_i))\bigr).
```

Because the public key is hidden behind a 160-bit hash until the output is spent, the elliptic-curve point $`K_i`$ is revealed only at spend time.

**Elliptic-curve exposure.** Bitcoin authorizes spends with ECDSA over $`y^2=x^3+7`$ with $`p=2^{256}-2^{32}-977`$. Classical ECDLP costs about $`\sqrt{\pi n/2}\approx2^{128}`$ operations (Section 14.2). A CRQC running Shor's algorithm needs roughly $`9n+2\lceil\log_2n\rceil+10=2330`$ logical qubits for $`n=256`$ (Section 23.2), far beyond any existing machine. The attack window is the interval between broadcast and confirmation of a spend. **Fresh address per invoice and prompt sweeping** minimize it. PlanIt cannot change the signature scheme, which is a Bitcoin protocol matter.

**Integer-only monetary arithmetic.** `usdCentsToSats` computes with arbitrary-precision integers and **rounds up**, never under-collecting:

```math
\text{sats}=\left\lceil\frac{\text{cents}\cdot10^{8}}{\text{rateCents}}\right\rceil,\qquad \text{rateCents}=\mathrm{round}(100\cdot\text{rateUsd}).
```

Worked example: USD 25.00 at a rate of USD 60,000 per BTC gives $`\lceil 2500\cdot10^{8}/6{,}000{,}000\rceil=\lceil41{,}666.\overline{6}\rceil=41{,}667`$ satoshis. Avoiding floating point eliminates a classical source of reconciliation errors.

### 26.8 Data lifetime and the Mosca inequality

Recall $`X+Y>Z`$ (Section 23.5). For event data deleted seven days after the event, $`X\approx7/365\approx0.019`$ years, **provided every copy obeys the same rule**. Taking a conservative $`Y=1`$ year,

```math
X+Y\approx1.02\ \text{years},
```

so exposure requires a CRQC within about a year, which no credible forecast supports. By contrast, any data with multi-year shelf life (payment records kept for tax purposes, biometric templates if retained) has $`X\gg1`$ and is the correct priority for hybrid post-quantum protection.

**Illustrative exposure score** (used to rank findings, not a calibrated probability):

```math
R_i=s_i\cdot\frac{X_i+Y}{X_i+Y+Z_{\min}}\cdot e_i,
```

where $`s_i\in[0,1]`$ is sensitivity, $`e_i\in[0,1]`$ the fraction of the data crossing a quantum-vulnerable channel, and $`Z_{\min}`$ a planning lower bound. With the *hypothetical* values $`Y=1`$, $`Z_{\min}=10`$, $`e=1`$:

| Data class | $`s`$ | $`X`$ (years) | $`R`$ |
|---|---|---|---|
| Event data (7-day deletion) | 0.7 | 0.019 | $`0.7\cdot\tfrac{1.019}{11.019}\approx0.065`$ |
| Payment PII retained for 7 years (hypothetical) | 0.8 | 7 | $`0.8\cdot\tfrac{8}{18}\approx0.356`$ |

The ranking, not the absolute values, is the point: a **fivefold** difference arises purely from shelf life.

| Data class | Retention | Channel | Status |
|---|---|---|---|
| Event data (guests, check-ins, chat, files) | Deleted 7 days after event | TLS | Low risk |
| Backups and snapshots | **VERIFY** (provider defaults may exceed 7 days) | Provider-encrypted at rest only | **Confirm** |
| Payment PII | **VERIFY** | TLS capture of the original request | Encrypted at rest (AES-256-GCM) |
| Face-ticket or biometric data, if retained | **VERIFY** | TLS | Highest sensitivity |
| Recovery-code hashes | 365 days | None (hash only) | Low |
| Logs and analytics | **VERIFY** | TLS | Confirm no PII |

### 26.9 Crypto-agility design

**Goal.** Replace any primitive without a flag-day migration or a lossy rewrite.

**Versioned envelope.** Every stored ciphertext carries a version tag $`v`$:

```math
\mathsf{Env}=(v\,\Vert\,N\,\Vert\,T\,\Vert\,C),\qquad
\mathrm{Dec}(\mathsf{Env})=\begin{cases}\mathrm{Dec}_{v_1}(\cdot)&v=v_1\\ \mathrm{Dec}_{v_2}(\cdot)&v=v_2\\ \bot&\text{otherwise,}\end{cases}
```

as `fieldCrypto.js` (`v1.`) and `githubService.js` (`v2:`) already do. New writes use the newest version and old versions remain readable until lazily re-encrypted. The audit and analytics envelopes (`enc: true/false`) lack a version tag and would benefit from one.

**Dual-key rotation.** With $`K_{\text{cur}}`$ and $`K_{\text{prev}}`$, decryption tries $`K_{\text{cur}}`$ then $`K_{\text{prev}}`$; writes use $`K_{\text{cur}}`$. Rotation completes when no record decrypts under $`K_{\text{prev}}`$. For $`N_r`$ records and a background re-encryption rate $`\rho`$ records per second,

```math
t_{\text{rotate}}=\frac{N_r}{\rho},\qquad N_r=10^{6},\ \rho=200\ \Rightarrow\ t=5000\ \text{s}\approx1.4\ \text{h}.
```

**Signature versioning.** Add an explicit algorithm label to `X-PlanIt-Sig` (for example `X-PlanIt-Sig-Alg: hmac-sha256-v1`) so verifiers can accept two schemes during a transition. The mesh protocol already carries a version header.

---

## 27. Findings Register and Migration Roadmap

### 27.1 Register

| ID | Finding | Severity | Effort | Recommendation |
|---|---|---|---|---|
| F-1 | JWT verification does not pin the algorithm (mitigated by `jsonwebtoken` v9 defaults, but implicit) | Low | XS | `jwt.verify(token, secret, { algorithms: ['HS256'] })` |
| F-2 | Minimum account-password length of 4 (about $`2^{26}`$ uniform search space) | **Medium** | S | Raise minimum (for example 10); screen against breached and common passwords; keep bcrypt |
| F-3 | Recovery codes carry 80 bits | Low | S | Issue 128-bit codes for new codes; keep accepting old ones |
| F-4 | GitHub and TOTP key derived as $`\mathrm{SHA\text{-}256}(\text{secret})`$ with no rotation path | Low | M | New `v3` envelope with a labelled derivation and a `*_PREV` rotation path |
| F-5 | Hybrid post-quantum TLS at the edge unconfirmed | Medium | XS | Verify in browser connection details; record result and date here |
| F-6 | Backup, log and analytics retention unconfirmed | **Medium** | S | Document and, if needed, align to the 7-day rule |
| F-7 | Payment PII and face-data retention unconfirmed | Medium | S | Confirm and document |
| F-8 | SHA-1 in non-security paths (`coverGenerator.js`, `rsvpPageMigration.js`) | Info | XS | Replace with SHA-256 opportunistically |
| F-9 | bcrypt cost 10 throughout | Low | XS | Raise to 12 where latency permits ($`4\times`$ work) |
| F-10 | Open dependency advisories (see the repository security tab) | **Medium** | S | Apply tested lockfile updates; do not use `npm audit fix --force` |
| F-11 | `fieldCrypto.hmac()` keys HMAC with the same raw key that drives AES-GCM (no key separation) | Low | XS | Derive a labelled sub-key, e.g. $`K_{\text{hmac}}=\mathrm{HMAC}_{K}(\texttt{"hmac-v1"})`$ |
| F-12 | Audit-log and analytics encryption fall back to base64 when `AUDIT_ENCRYPTION_KEY` is missing or malformed | **Medium** | XS | Fail closed in production, mirroring `fieldCrypto.js` |
| F-13 | Analytics `ipHash` is $`\mathrm{SHA\text{-}256}(\text{ip}\,\Vert\,\text{date})`$, unkeyed; the IPv4 space is only $`2^{32}`$ | Low | XS | Use HMAC under a derived key so hashes cannot be enumerated |
| F-14 | bcrypt silently truncates beyond 72 bytes while validators admit 200 characters | Info | XS | Cap at 72 bytes or apply a keyed pre-hash |
| F-15 | Response signatures lack timestamp or nonce, so replay is not prevented | Info | S | Include a timestamp or request identifier in the signed string if replay matters |

Severity reflects likelihood and impact within PlanIt's threat model, not CVSS. Findings F-11 to F-15 arose during the preparation of this revision and were confirmed by direct inspection of the cited source files.

### 27.2 Migration roadmap

| Phase | Window | Objective | Exit criterion |
|---|---|---|---|
| **P0 Inventory** | Now | This document; confirm retention and edge TLS (F-5, F-6, F-7) | All **VERIFY** rows resolved |
| **P1 Hygiene** | 0 to 3 months | F-1, F-2, F-3, F-9, F-10, F-12 | Items closed and tested |
| **P2 Agility** | 3 to 9 months | F-4, F-11, F-13, signature versioning, rotation tooling | A key or algorithm swap rehearsed in staging |
| **P3 Provider-led PQ** | 2027 onward | Adopt hybrid TLS to databases and internal links as providers ship support | Hybrid group negotiated on every external link |
| **P4 Re-baseline** | Every 6 months | Re-read advisories and standards; update this file | Revision bump |

**Governing principle.** Adopt ML-KEM and ML-DSA **only through platform and library support, in hybrid mode.** PlanIt does not implement post-quantum primitives itself.

---

## 28. Assumptions, Limitations and Non-Goals

- Bounds assume uniformly random keys and IVs from the operating-system CSPRNG and correct use of the Node.js `crypto` module.
- Hybrid security claims assume at least one component remains unbroken.
- Quantum resource estimates are published *lower bounds on the attacker's work* or best-known constructions, not forecasts of capability.
- Findings in Part VIII come from a static reading of the repository. Runtime configuration (environment variables, provider settings, retention jobs) was not observed, and every such item is marked **VERIFY**.
- The previous revision of this document (PLANIT-SEC-CRYPTO-001) cited a joint NSA, ONCD and CISA post-quantum advisory dated 2 December 2026 as its trigger. That citation is **carried forward from the repository owner's earlier text and was not independently re-verified** in this revision. Nothing in the analysis depends on it, since the Mosca framework of Section 23.5 and the migration doctrine of Section 24.7 stand on their own.
- This analysis does not cover application-logic flaws, access control, abuse prevention or infrastructure configuration beyond cryptography.
- No claim of FIPS validation, SOC 2, ISO 27001 or any formal certification is made or implied.

---

# Part IX. Deep Cryptanalysis

Part IX examines attacks that exploit algebraic structure, statistical regularity, low-dimensional geometry, or implementation constraints. Unless otherwise stated, the attacker is classical, has public algorithm descriptions, and may obtain the stated chosen-plaintext, known-plaintext, chosen-ciphertext, or oracle access. A complexity estimate is meaningful only after the access model, memory model, success probability, and cost unit are specified.

## 29. Lattice Reduction and Modern Lattice Cryptanalysis

### 29.1 Lattices, bases, and geometric quantities

A full-rank lattice in $`\mathbb{R}^n`$ is the set of all integer combinations of linearly independent basis vectors:

```math
\Lambda(B)=\{Bz:z\in\mathbb{Z}^n\},\qquad B=(b_1,\ldots,b_n).
```

The determinant, or covolume, is $`\det(\Lambda)=\vert \det B\vert`$. It measures the volume of a fundamental parallelepiped and is invariant under unimodular changes of basis. The first successive minimum $`\lambda_1(\Lambda)`$ is the length of the shortest nonzero lattice vector. The $`i`$th successive minimum $`\lambda_i`$ is the smallest radius containing $`i`$ linearly independent lattice vectors.

The shortest-vector problem (SVP) asks for a nonzero $`v\in\Lambda`$ minimizing $`\Vert v\Vert`$. The approximate version $`\gamma`$-SVP asks for a nonzero vector with norm at most $`\gamma\lambda_1`$. The closest-vector problem (CVP) gives a target $`t\in\mathbb{R}^n`$ and asks for a lattice vector minimizing $`\Vert v-t\Vert`$.

The computational model matters. Exact SVP is NP-hard under randomized reductions for standard formulations, while polynomial-factor approximation is easier. Cryptographic estimates generally assume that the attacker's objective is to find a vector of a sufficiently small norm, not necessarily the exact shortest vector.

### 29.2 Gram-Schmidt orthogonalization

Given an ordered basis $`b_1,\ldots,b_n`$, define its Gram-Schmidt orthogonalization (GSO) by

```math
b_i^*=b_i-\sum_{j<i}\mu_{i,j}b_j^*,\qquad
\mu_{i,j}=\frac{\langle b_i,b_j^*\rangle}{\langle b_j^*,b_j^*\rangle}.
```

The GSO vectors are pairwise orthogonal, but they need not be lattice vectors. Their lengths expose basis quality. A basis with unusually short early GSO vectors often makes a short lattice vector easier to identify.

The determinant decomposes as

```math
\det(\Lambda)=\prod_{i=1}^{n}\Vert b_i^*\Vert .
```

This identity is a direct consequence of the triangular change from the original basis to its orthogonalized form. It is frequently used when estimating expected vector lengths and the effect of block reduction.

### 29.3 LLL reduction and its proof sketch

The Lenstra-Lenstra-Lovasz (LLL) algorithm transforms a basis into a shorter, more nearly orthogonal basis in polynomial time. It maintains two conditions. Size reduction requires

```math
\vert \mu_{i,j}\vert \le\frac12\quad (j<i),
```

and the Lovasz condition requires, for a parameter $`\delta\in(1/4,1)`$,

```math
\delta\Vert b_{k-1}^*\Vert ^2\le
\Vert b_k^*\Vert ^2+\mu_{k,k-1}^2\Vert b_{k-1}^*\Vert ^2.
```

The common choice $`\delta=3/4`$ gives a guaranteed approximation bound

```math
\Vert b_1\Vert \le 2^{(n-1)/2}\lambda_1(\Lambda).
```

This is an exponential approximation factor in dimension, despite the algorithm's polynomial running time. LLL is useful because cryptanalytic lattices often contain planted short vectors separated from the typical vector scale, so even a coarse approximation can expose the secret.

A proof sketch follows. Associate each basis with the potential

```math
\Phi(B)=\prod_{i=1}^{n}\Vert b_i^*\Vert ^{2(n-i+1)}.
```

Size reduction does not increase this potential. A Lovasz-condition failure triggers a swap of adjacent basis vectors, and the potential decreases by a multiplicative factor bounded away from one as a function of $`\delta`$. Since the basis is integral and the potential has a lower bound, only polynomially many swaps occur in the bit model, with the polynomial depending on basis dimension and input bit length. The final LLL inequalities imply the stated bound on $`\Vert b_1\Vert`$.

The adversary in this argument is an algorithm operating on an exact integer basis. Floating-point LLL implementations must use precision management, rounding checks, or certified transformations to ensure that the returned basis is not an artifact of numerical error.

### 29.4 BKZ, block size, and enumeration

Block Korkine-Zolotarev reduction (BKZ) repeatedly selects a block of $`\beta`$ adjacent basis vectors, solves or approximates SVP in the projected block lattice, and inserts a shorter vector when one is found. The block size $`\beta`$ is the principal complexity parameter.

A BKZ tour consists of visiting the blocks and updating the basis. Larger $`\beta`$ generally improves the root-Hermite factor but increases the cost of each block-SVP call. The term *root-Hermite factor* $`\delta_0`$ summarizes a basis-quality model of the form

```math
\Vert b_1\Vert \approx\delta_0^{n}\det(\Lambda)^{1/n}.
```

The common asymptotic heuristic for a BKZ-$`\beta`$ basis is

```math
\delta_0(\beta)\approx
\left(\frac{\beta}{2\pi e}\left(\pi\beta\right)^{1/\beta}\right)^{1/(2(\beta-1))}.
```

This expression is an estimator, not a theorem guaranteeing a specific output quality on every lattice. Real estimates also depend on pruning, extreme-value effects, the number of tours, and the quality of the initial basis.

Enumeration searches integer coefficient vectors within a radius. A branch-and-bound procedure uses the GSO lengths to reject partial coefficient assignments whose accumulated squared norm already exceeds the radius. Pruning can make enumeration much faster, but it lowers the probability that a shortest vector is found in one run. A credible estimate therefore includes repeated trials or an explicit success probability.

### 29.5 Sieving and the core-SVP model

Lattice sieving constructs a large set of short vectors and repeatedly combines close pairs to obtain shorter ones. In a simplified random-list model, a sieve stores vectors near a target radius and finds pairs whose difference is shorter. Memory is the central constraint.

For dimension $`\beta`$, representative asymptotic heuristic exponents often used in cryptographic estimates are approximately

| Method | Classical time model | Quantum time model | Principal caveat |
|---|---:|---:|---|
| List sieving, heuristic | $`2^{0.292\beta+o(\beta)}`$ | Model-dependent, often quoted near $`2^{0.265\beta}`$ | Huge memory and quantum-access assumptions |
| Classical birthday-style sieving | Algorithm-dependent | Not applicable as a single universal bound | List size and memory traffic dominate |
| Enumeration | Parameter-dependent, often super-exponential in block size | No generic quadratic speed-up assumption | Sensitive to pruning and basis quality |

The **core-SVP model** maps a lattice attack to the cost of solving SVP in an estimated block dimension $`\beta`$. It is useful for comparing candidate parameter sets, but it is not a proof that every attack must invoke a single SVP oracle. Hybrid attacks, improved embeddings, dual attacks, combinatorial techniques, and implementation-specific structure may change the optimal strategy.

A security estimate must state whether the quoted exponent counts arithmetic operations, oracle calls, memory accesses, or a normalized gate-equivalent. An estimate of $`2^{128}`$ operations cannot be compared directly with $`2^{128}`$ bytes of memory or with $`2^{128}`$ quantum gates.

### 29.6 The Gaussian heuristic

The Gaussian heuristic estimates the length of a shortest nonzero vector in a sufficiently generic lattice by equating the volume of an $`n`$-dimensional ball to the lattice determinant. Let $`V_n(r)`$ be the volume of a radius-$`r`$ Euclidean ball:

```math
V_n(r)=\frac{\pi^{n/2}}{\Gamma(n/2+1)}r^n.
```

The heuristic sets $`V_n(r)\approx\det(\Lambda)`$, giving

```math
\lambda_1(\Lambda)\approx
\sqrt{\frac{n}{2\pi e}}\det(\Lambda)^{1/n}
```

for large $`n`$. The estimate is a volume argument, not a distribution theorem for every structured lattice. Cryptographic lattices are deliberately structured and may contain short vectors planted by secrets or error distributions.

**Numerical illustration.** Suppose a lattice has dimension $`n=256`$ and determinant root $`\det(\Lambda)^{1/n}=2^{20}`$. The Gaussian heuristic predicts

```math
\lambda_1\approx\sqrt{\frac{256}{2\pi e}}\,2^{20}
\approx3.87\cdot2^{20}.
```

An attack embedding that creates a vector significantly shorter than this scale may be distinguishable by reduction. The conclusion assumes the determinant and embedding dimension have been computed correctly and that the lattice behaves close enough to the heuristic model.

### 29.7 Primal attacks on LWE and ML-KEM

The primal approach embeds noisy linear equations into a lattice and attempts to recover a short error vector or a close lattice point. In a basic LWE instance,

```math
b_i=\langle a_i,s\rangle+e_i\pmod q,
```

where $`s`$ is a secret vector and $`e_i`$ is sampled from a narrow error distribution. A lattice can be built from the public coefficient matrix and modulus so that the hidden error vector corresponds to a short or unusually close vector.

A schematic Kannan embedding introduces an extra coordinate and a scaling parameter $`M`$:

```math
L_{\mathrm{emb}}=\left\{
\begin{pmatrix}Bz- y\,t\\ M t\end{pmatrix}:z\in\mathbb{Z}^{n},t\in\mathbb{Z}
\right\}.
```

The planted vector combines the error residual and the embedding coordinate. Choosing $`M`$ too small makes unrelated lattice vectors competitive; choosing it too large buries the target in the geometry. Practical attack scripts optimize embedding dimensions, sample counts, and scaling rather than selecting them by rule of thumb.

ML-KEM is based on Module-LWE over a polynomial ring, not plain scalar LWE. Its parameters include a module rank, modulus, polynomial dimension, compression, and noise widths. An analysis that substitutes scalar LWE parameters without accounting for module structure is not an ML-KEM security estimate.

### 29.8 Dual attacks on LWE and ML-KEM

A dual attack seeks a short vector in a lattice dual to the public coefficient structure. A vector that is sufficiently short can yield a linear form in the public samples whose inner product with the error vector has a distribution distinguishable from uniform.

For a simplified LWE sample matrix $`A`$, the dual lattice consists of integer vectors satisfying a modular orthogonality relation such as

```math
\Lambda^{\perp}(A)=\{y\in\mathbb{Z}^{m}:A^{T}y=0\pmod q\}.
```

A reduced short $`y`$ gives a relation in which the secret term cancels. The remaining inner product $`\langle y,e\rangle`$ is small relative to a uniform residue under the assumed error distribution. A distinguisher can then test multiple samples or combine relations.

The attacker must estimate the probability that a short dual vector produces useful bias. A low-bias distinguisher may require many independent samples, which increases the data and time cost. The attack is only meaningful when the sample budget is available under the protocol and the chosen vector's distribution is modelled correctly.

### 29.9 Core-SVP parameter interpretation for ML-KEM

ML-KEM-512, ML-KEM-768, and ML-KEM-1024 are standardized parameter sets in FIPS 203. Their intended security categories are comparative targets, not exact operation counts. An estimate should specify:

1. The reduction from Module-LWE to an underlying lattice problem.
2. The cost model for BKZ and its core-SVP oracle.
3. The block size required to reach the target root-Hermite factor.
4. The memory model and whether quantum sieving is assumed.
5. The number of samples and the success probability of the distinguishing or key-recovery step.
6. Any hybrid enumeration over secret coefficients or error values.

A common estimator workflow takes the public parameters, chooses primal and dual attack families, optimizes their free parameters, and reports the least estimated cost. The result is only as credible as the estimator's model and the attack families it includes. A reproducible report should identify the exact estimator version, commit, parameter file, and cost-model flags.

**Illustrative security statement.** Let $`C_{\mathrm{primal}}`$ and $`C_{\mathrm{dual}}`$ be estimated classical operation counts under a declared BKZ model. The reported work factor is

```math
C_{\mathrm{best}}=\min(C_{\mathrm{primal}},C_{\mathrm{dual}},C_{\mathrm{hybrid}},C_{\mathrm{other}}).
```

This is a lower estimate over the attack families actually evaluated, not a mathematical lower bound on all possible attacks.

### 29.10 Lattice attack assumptions and failure modes

The reduction cost estimates assume the attacker can construct the intended lattice, obtain sufficiently accurate arithmetic, and allocate the required memory. They do not include side-channel leakage of secret coefficients, fault-induced noise reduction, weak random sampling, or an implementation that accidentally publishes extra equations.

The defender should distinguish mathematical parameter security from implementation security. A parameter set may retain its estimated Module-LWE work factor while a timing channel reveals a secret polynomial coefficient. Conversely, an attack estimate that ignores a protocol's sample limits can overstate the attacker's practical power.

### 29.11 Relation to PlanIt

The supplied PlanIt inventory does not identify a direct ML-KEM or ML-DSA implementation in application code. The immediate lattice exposure is therefore inherited through libraries and future TLS or KEM deployments, not a custom lattice primitive. When a provider offers hybrid post-quantum TLS, record the negotiated group and provider boundary. Do not implement lattice reduction, ML-KEM, or a key encapsulation scheme inside `backend/` as an application-level substitute for a maintained cryptographic library.

## 30. Integer and Discrete-Log Cryptanalysis

### 30.1 The Number Field Sieve in context

The General Number Field Sieve (GNFS) is the asymptotically fastest known classical factoring algorithm for large general integers. Its heuristic complexity is

```math
L_N\left[\frac13,\left(\frac{64}{9}\right)^{1/3}\right]
=\exp\left((c+o(1))(\ln N)^{1/3}(\ln\ln N)^{2/3}\right),
```

where $`c=(64/9)^{1/3}\approx1.923`$. The expression is subexponential, faster asymptotically than trial division and slower than polynomial time.

GNFS has several computational phases. The attacker first chooses two polynomials with a common root modulo $`N`$. It then collects many integer pairs for which algebraic norms are smooth over selected factor bases. The resulting relations are combined modulo two to locate dependencies. Those dependencies yield congruent squares modulo $`N`$, from which a nontrivial factor may be recovered by a greatest-common-divisor computation.

### 30.2 Polynomial selection

Choose integer polynomials $`f(x)`$ and $`g(x)`$ with a common integer root $`m`$ modulo $`N`$:

```math
f(m)\equiv0\pmod N,\qquad g(x)=x-m.
```

The attacker seeks polynomials with favorable coefficient size, degree, and root properties. Polynomial selection strongly affects the size of the algebraic norms and therefore the smoothness probability.

For each pair $`(a,b)`$ with suitable coprimality conditions, the rational norm and algebraic norm are related to

```math
R(a,b)=a-bm,
\qquad
A(a,b)=b^{d}f(a/b),
```

where $`d=\deg f`$. Exact sign and leading-coefficient conventions vary by implementation. The key property is that the two norms correspond under the selected algebraic number field map.

### 30.3 Sieving and smoothness relations

A number is $`B`$-smooth if all its prime factors are at most $`B`$. The factor bases consist of rational primes and prime ideals up to selected bounds. The siever tests many $`(a,b)`$ pairs and records factorizations when both norms are smooth or sufficiently smooth after allowing large primes.

A relation can be represented by parity vectors indicating the exponents of factor-base elements modulo two. With enough relations, linear algebra finds a nonempty subset whose exponent sums are even. The linear algebra commonly uses sparse matrices and block Wiedemann or block Lanczos methods because the relation matrix is large and sparse.

The relation count must exceed the number of columns to account for dependencies, filtering loss, and large-prime merging. The exact overhead is an implementation and parameter-selection issue, not a universal constant.

### 30.4 Algebraic square roots and factor extraction

The selected relation set gives a square on the rational side and a square in the number field. Let the resulting residues be $`x^2`$ and $`y^2`$ modulo $`N`$. Then

```math
x^2\equiv y^2\pmod N,
```

so

```math
\gcd(x-y,N)\quad\text{or}\quad\gcd(x+y,N)
```

may reveal a nontrivial factor. A dependency can produce the trivial square root $`x\equiv\pm y\pmod N`$, in which case another dependency is required. The chance of a useful dependency depends on the distribution of square roots and the relation set.

### 30.5 Index calculus for finite-field discrete logarithms

Index calculus replaces one large discrete logarithm with many relations over a smaller factor base. Let $`g`$ generate a subgroup of $`\mathbb{F}_p^*`$ and let the factor base contain small primes $`\ell_1,\ldots,\ell_t`$. The attacker searches for exponents $`a`$ such that

```math
g^a\bmod p=\prod_{i=1}^{t}\ell_i^{e_i}\bmod p.
```

Taking discrete logarithms gives a linear relation

```math
a\equiv\sum_i e_i\log_g(\ell_i)\pmod{p-1}.
```

After enough relations, linear algebra recovers logarithms of the factor-base elements. A final target logarithm is found by multiplying the target by random powers of $`g`$ until the result is smooth over the factor base.

The algorithm is effective in finite fields because integers represented modulo $`p`$ have a useful notion of small prime factors. The same generic index-calculus strategy does not transfer to well-chosen prime-order elliptic-curve groups, which is one reason those groups offer stronger security per bit against known classical attacks.

### 30.6 Pollard rho for discrete logarithms

Pollard rho is a memory-light randomized algorithm for a discrete logarithm in a group of prime order $`q`$. It defines a pseudorandom walk over group elements while tracking exponents:

```math
X_i=g^{a_i}h^{b_i}.
```

When a collision occurs, $`X_i=X_j`$, therefore

```math
g^{a_i-a_j}=h^{b_j-b_i}=g^{x(b_j-b_i)},
```

and, provided $`b_j-b_i`$ is invertible modulo $`q`$,

```math
x=(a_i-a_j)(b_j-b_i)^{-1}\pmod q.
```

A collision among roughly $`\sqrt{q}`$ points is expected by the birthday paradox. Pollard rho stores only a small number of distinguished points in the distributed variant, which makes it attractive for large groups.

The algorithm's expected work in a prime-order group is approximately $`\sqrt{\pi q/2}`$ group operations under the random-walk heuristic. Parallel rho with $`P`$ independent workers reduces wall-clock time roughly by a factor of $`P`$ until communication and collision coordination dominate, while total group work remains in the same order.

### 30.7 Pollard lambda, kangaroo, and interval logarithms

Pollard's lambda algorithm, also called the kangaroo method, is designed for a discrete logarithm known to lie in an interval $`[L,U]`$. It uses two walks, often called tame and wild kangaroos, with jumps selected from a distribution of powers of the group generator. A collision identifies the exponent difference.

The expected work is approximately proportional to $`\sqrt{U-L+1}`$ group operations, with constants determined by jump distribution and collision strategy. This can be dramatically smaller than $`\sqrt q`$ when the exponent interval is narrow.

**Numerical illustration.** A 256-bit group may have order near $`2^{256}`$, but suppose a protocol accidentally constrains the secret exponent to an interval of width $`2^{40}`$. A kangaroo attack costs on the order of $`2^{20}`$ group operations rather than $`2^{128}`$. This example assumes a known interval and a correctly implemented walk; it illustrates why a nominally large group does not compensate for low-entropy private scalars.

### 30.8 Pohlig-Hellman algorithm

Pohlig-Hellman reduces a discrete logarithm modulo a group order $`n`$ to logarithms in prime-power subgroups. If

```math
n=\prod_i p_i^{e_i},
```

then the attacker solves the exponent modulo each $`p_i^{e_i}`$ and combines the residues with the Chinese Remainder Theorem. Security is therefore governed primarily by the largest prime factor of the group order, not merely by the total order.

### 30.9 Worked Pohlig-Hellman example

Work in $`\mathbb{F}_{13}^{*}`$, whose order is $`12`$. The element $`g=2`$ has order 12, and suppose the target is

```math
h=11=2^7\pmod{13}.
```

We seek $`x`$ such that $`2^x=11\pmod{13}`$. Factor the group order:

```math
12=4\cdot3.
```

First solve modulo 4. Raise both sides to $`12/4=3`$:

```math
g^3=8,\qquad h^3=5\pmod{13}.
```

The powers of 8 in its order-4 subgroup are $`1,8,12,5`$. Since $`8^3=5`$, we obtain

```math
x\equiv3\pmod4.
```

Next solve modulo 3. Raise both sides to $`12/3=4`$:

```math
g^4=3,\qquad h^4=3\pmod{13}.
```

The element 3 has order 3, so $`3^1=3`$ and

```math
x\equiv1\pmod3.
```

Combine the congruences. The residues $`x=3\pmod4`$ are $`3,7,11\pmod{12}`$, and only 7 is congruent to 1 modulo 3. Thus

```math
x\equiv7\pmod{12}.
```

Direct verification gives $`2^7=128\equiv11\pmod{13}`$. The example is intentionally tiny. For cryptographic groups, the algorithm is damaging when the order is smooth or has only small prime factors.

### 30.10 Practical interpretation of the factoring and DLP landscape

| Problem family | Generic method | Structural improvement | Parameter consequence |
|---|---|---|---|
| Integer factoring | GNFS | Polynomial selection and large-prime variants | RSA moduli require large bit lengths |
| Finite-field DLP | Pollard rho | Index calculus and NFS-DL | Prime field size and subgroup order both matter |
| Elliptic-curve DLP | Pollard rho | No general index-calculus method of comparable strength for standard curves | Group order drives generic cost |
| Interval DLP | Pollard lambda | Known exponent interval | Never use low-entropy private scalars |
| Smooth-order DLP | BSGS or rho | Pohlig-Hellman decomposition | Use prime-order subgroups |

### 30.11 Relation to PlanIt

PlanIt's Bitcoin receive-address derivation uses BIP32 and secp256k1 according to the supplied inventory. The discrete-log discussion explains the classical security assumption for that external protocol. The application should not generate its own weak elliptic-curve exponents or reduce a derivation index to a low-entropy value. The server-side watch-only xpub is a privacy-sensitive public capability, not a private signing key.

## 31. Differential, Linear, Integral, Boomerang, and Impossible-Differential Cryptanalysis

### 31.1 Differential cryptanalysis

Differential cryptanalysis studies how an input difference propagates through a keyed permutation. For a block cipher $`E_K`$, an attacker samples plaintext pairs $`(P,P\oplus\Delta P)`$ and observes

```math
\Delta C=E_K(P)\oplus E_K(P\oplus\Delta P).
```

For an S-box $`S`$, the difference distribution table (DDT) entry is

```math
\mathrm{DDT}[\alpha,\beta]=
\left\vert \{x:S(x)\oplus S(x\oplus\alpha)=\beta\}\right\vert .
```

The transition probability is $`\mathrm{DDT}[\alpha,\beta]/2^m`$ for an $`m`$-bit S-box under a uniformly random input. A differential characteristic is a sequence of internal differences; under an independence approximation, its probability is the product of the round transition probabilities. A differential *hull* sums the probabilities of all characteristics with the same external differences.

The attacker model normally includes chosen plaintext pairs and enough data to identify a statistical bias. The data complexity may dominate the computation and must be stated separately.

### 31.2 Worked differential transition with PRESENT's S-box

Use the 4-bit PRESENT S-box

```math
S=(\mathtt{C},\mathtt{5},\mathtt{6},\mathtt{B},\mathtt{9},\mathtt{0},\mathtt{A},\mathtt{D},\mathtt{3},\mathtt{E},\mathtt{F},\mathtt{8},\mathtt{4},\mathtt{7},\mathtt{1},\mathtt{2}).
```

For input difference $`\alpha=1`$, exactly four of the sixteen inputs produce each of output differences $`3,7,9,\mathtt{D}`$. In particular,

```math
\Pr[\Delta Y=3\mid\Delta X=1]=\frac4{16}=\frac14.
```

A single transition therefore contributes two bits of negative log probability. If a reduced two-round toy SPN has a second active S-box transition with probability $`1/8`$, and the two transitions are treated as independent, the characteristic probability is

```math
P_{\mathrm{trail}}=\frac14\cdot\frac18=\frac1{32}=2^{-5}.
```

This is a worked trail-probability calculation, not a claim that this exact external trail exists in the full PRESENT cipher. In a complete cipher, the permutation layer determines which S-boxes become active and the key addition cancels in pairwise XOR differences.

### 31.3 Linear cryptanalysis

Linear cryptanalysis searches for biased relations between selected plaintext bits, ciphertext bits, and key bits. For masks $`a,b`$, an S-box approximation measures

```math
\epsilon_{a,b}=\Pr_x[a\cdot x=b\cdot S(x)]-\frac12,
```

where inner products are over $`\mathbb{F}_2`$. The linear approximation table records the count of equal parities.

For the PRESENT S-box, input mask $`a=1`$ and output mask $`b=15`$ hold with equality for 12 of 16 inputs. Hence

```math
\epsilon_{1,15}=\frac{12}{16}-\frac12=\frac14.
```

The correlation is $`2\epsilon=1/2`$. In a multi-round approximation, the piling-up lemma says that independent biased Boolean terms with biases $`\epsilon_i`$ combine to a bias

```math
\epsilon_{\mathrm{combined}}=2^{r-1}\prod_{i=1}^{r}\epsilon_i.
```

The independence assumption is often approximate, because the round subkeys and internal state bits are related. The lemma is a useful trail estimator, not an unconditional property of every cipher trail.

Matsui's basic data-complexity estimate scales as $`O(\epsilon^{-2})`$ known plaintext samples for a fixed success target. A bias of $`2^{-k}`$ can therefore require on the order of $`2^{2k}`$ samples, before constants and key-ranking overhead.

### 31.4 Integral and higher-order differential attacks

Integral cryptanalysis tracks sums over structured sets of plaintexts rather than a single pair. A classic *square* structure varies one byte over all 256 values while fixing the others. A bijective S-box maps the varied byte onto the full byte space, whose XOR sum is zero:

```math
\bigoplus_{x\in\{0,1\}^{8}}S(x)=0.
```

A byte that is active over the complete set is often called active; a byte whose XOR sum is zero is balanced. In a cipher with sufficient diffusion, balanced properties can propagate for several rounds and distinguish a reduced-round construction from a random permutation.

A higher-order differential applies finite differences repeatedly. For a Boolean function $`f`$, the derivative in direction $`a`$ is

```math
D_af(x)=f(x)\oplus f(x\oplus a).
```

Higher-order derivatives are iterated, and low algebraic degree may cause a derivative of sufficient order to vanish. The attack model requires the ability to construct structured plaintext sets and observe corresponding ciphertext statistics.

### 31.5 Boomerang and rectangle attacks

The boomerang technique divides a cipher into two subciphers $`E=E_1\circ E_0`$. One differential is used forward through $`E_0`$, and another is used backward through $`E_1`$. A quartet of related plaintexts and ciphertexts is tested for a characteristic property.

If the first half has differential probability $`p`$ and the second half has probability $`q`$, a simplified independent model gives a quartet probability approximately

```math
P_{\mathrm{quartet}}\approx p^2q^2.
```

The approximation assumes the two differential events behave sufficiently independently and that the selected difference structure does not introduce extra dependencies. In real attacks, the boomerang connectivity table or a related formalism may be needed to account for S-box compatibility.

A rectangle attack aggregates many quartets and statistically distinguishes the expected number of right quartets from random behavior. Its practicality depends on data complexity, chosen-plaintext or chosen-ciphertext capabilities, and the number of independent quartets.

### 31.6 Impossible differentials

An impossible differential identifies an input difference and output difference that cannot occur across a specified number of rounds:

```math
\Pr[\Delta X=\alpha,\Delta Y=\beta]=0.
```

Such a contradiction can filter candidate subkeys. For the PRESENT S-box above, the one-round transition $`\alpha=1`$ to $`\beta=1`$ is impossible because the DDT count is zero. In a multi-round cipher, the attack combines forward and backward propagation until the difference constraints conflict.

The statement is only valid for the exact reduced-round interval and the exact difference model. Adding or removing a round can make the transition possible.

### 31.7 Attack comparison

| Technique | Primary object | Access typically assumed | Statistical signal |
|---|---|---|---|
| Differential | Difference propagation | Chosen plaintext | More frequent output differences |
| Linear | Parity approximation | Known plaintext | Biased parity equation |
| Integral | Structured set sum | Chosen plaintext | Balanced or constant aggregate |
| Boomerang | Two half-cipher differentials | Chosen plaintext, often chosen ciphertext variants | Right quartets |
| Impossible differential | Zero-probability transition | Chosen plaintext | Candidate-key contradiction |
| Higher-order differential | Algebraic degree | Structured chosen plaintext | Vanishing derivative |

### 31.8 Distinguishers, key recovery, and proof limits

A distinguisher proves only that a reduced cipher differs from a random permutation under the specified oracle model. Key recovery adds a subkey-guessing stage and may need substantially more data or time. A reduced-round distinguisher is not evidence that the standardized full-round cipher is practically broken.

Published attacks must report the number of rounds, time, memory, data type, data volume, success probability, and whether the key is single-key or related-key. Related-key access is a stronger attacker model than ordinary chosen-plaintext access and must not be conflated with a production network attacker who cannot choose key relations.

### 31.9 Relation to PlanIt

PlanIt delegates AES-GCM to Node's cryptographic library, so these techniques do not suggest changing AES round counts or writing a custom S-box. The actionable controls are correct library use, nonce uniqueness, authenticated context binding, and avoiding any API that exposes secret-dependent intermediate state or related-key control.

## 32. Algebraic Cryptanalysis, Groebner Bases, and Cube Attacks

### 32.1 Algebraic representation of a cipher

A Boolean circuit can be represented as a system of multivariate polynomial equations over $`\mathbb{F}_2`$. Bit variables satisfy

```math
x_i^2-x_i=0,
```

which is equivalent to $`x_i^2+x_i=0`$ over characteristic two. XOR becomes addition, AND becomes multiplication, and NOT becomes $`1+x`$.

An algebraic attack collects plaintext-ciphertext pairs and writes a system

```math
F_1(x_1,\ldots,x_n,k_1,\ldots,k_m)=0,\quad\ldots,\quad F_s=0.
```

The unknowns include key bits and possibly internal state bits. If the system can be solved efficiently, the key is recovered.

The main challenge is that the number of variables and the degree of equations grow with rounds. A compact algebraic description does not imply a tractable solution.

### 32.2 Groebner bases

A Groebner basis is a canonicalized generating set for a polynomial ideal under a chosen monomial order. Buchberger's algorithm constructs a basis by repeatedly reducing S-polynomials. The F4 and F5 algorithms improve practical performance through linear algebra and criteria that avoid redundant reductions.

A lexicographic Groebner basis may expose elimination relations involving fewer variables. If an elimination polynomial in one key bit or a small subset is obtained, candidates can be back-substituted into the original equations.

Worst-case complexity is doubly exponential in the number of variables for general polynomial systems. Practical complexity depends strongly on degree of regularity, sparsity, monomial order, and algebraic structure. A paper reporting a Groebner attack should state these quantities and the actual solver settings.

### 32.3 XL and equation multiplication

The eXtended Linearization (XL) approach multiplies original equations by monomials up to a selected degree $`D`$, then treats all resulting monomials as independent variables in a linear system. The count of monomials in $`n`$ variables up to degree $`D`$ is

```math
\binom{n+D}{D}.
```

The method succeeds when the linearized system has enough independent equations to determine the monomial variables, after which algebraic constraints recover the original bits. In the worst case, the monomial count grows rapidly, explaining why small increases in degree or variable count can make the system infeasible.

### 32.4 Cube attacks

Cube attacks exploit a cipher output viewed as a Boolean polynomial in public input bits and secret key bits. Select a set of public input variables, called a cube $`I`$, and sum the output over all assignments to those variables:

```math
\mathrm{Superpoly}_{I}(K)=
\bigoplus_{x_I\in\{0,1\}^{\vert I\vert }}f(x_I,K).
```

The sum eliminates monomials that do not contain every cube variable. The surviving expression, called the superpoly, may be linear or otherwise simple in the secret key.

If the superpoly is linear, each cube evaluation yields one linear equation in key bits. Multiple cubes can yield a system. The data cost of evaluating one cube is $`2^{\vert I\vert }`$ chosen input assignments, so increasing cube dimension quickly becomes expensive.

### 32.5 Worked cube-sum example

Consider the toy Boolean polynomial

```math
f(x_1,x_2,k_1,k_2)=x_1x_2k_1\oplus x_1k_2\oplus x_2\oplus k_1.
```

Choose cube $`I=\lbrace x_1,x_2\rbrace`$. Sum over all four assignments:

```math
S(k_1,k_2)=\bigoplus_{x_1,x_2\in\{0,1\}}f(x_1,x_2,k_1,k_2).
```

The first monomial contains both cube variables and contributes $`k_1`$. The second term lacks $`x_2`$ and appears twice for each value of $`x_1`$, so it cancels. The third term also cancels because it is independent of $`x_1`$. The final term appears four times and cancels. Therefore

```math
S(k_1,k_2)=k_1.
```

One cube evaluation recovers $`k_1`$ directly in this toy example. This illustrates the algebraic cancellation principle, not an attack on AES or any deployed cipher.

### 32.6 Algebraic degree and round growth

The algebraic degree of a Boolean function is the largest degree of a monomial in its algebraic normal form. Substitution layers can increase degree, while linear layers do not increase degree but spread monomials among variables. Algebraic attacks target low-degree expressions, degree anomalies, or rounds before degree saturation.

The attacker must account for key schedule equations. Treating round keys as independent variables can weaken the model and overstate the work saved. Conversely, exploiting the actual key schedule may introduce useful relations.

### 32.7 When algebraic attacks are relevant

Algebraic methods are especially useful for lightweight ciphers, stream ciphers with simple Boolean filters, reduced-round variants, and constructions that intentionally expose low-degree relations. They can also serve as distinguishers or as a component of a hybrid SAT/SMT attack.

A SAT solver's success on a small instance is not a general proof of a cipher's weakness. A security claim must identify the tested parameter size and the scaling trend.

### 32.8 Relation to PlanIt

PlanIt should use standard, constant-time library implementations rather than model AES or HMAC as application-level equations. Cube and Groebner techniques do not create a reason to expose key material for application analytics. The relevant control is to keep secrets out of logs, traces, and debug endpoints, because one leaked key bit can remove the hardness assumptions that protect the algebraic system.

## 33. Birthday, Multicollision, and Herding Attacks

### 33.1 Collision probability and birthday bounds

For a uniformly random $`n`$-bit output, the probability of at least one collision after $`q`$ independent samples is approximately

```math
P_{\mathrm{coll}}\approx1-\exp\left(-\frac{q(q-1)}{2^{n+1}}\right).
```

The small-probability approximation is

```math
P_{\mathrm{coll}}\approx\frac{q(q-1)}{2^{n+1}}.
```

A probability near one half occurs at about $`q\approx1.1774\cdot2^{n/2}`$. Collision work is therefore governed by half the output length, while generic preimage work is governed by the full output length.

### 33.2 Multicollision construction

A multicollision is a collection of many distinct messages sharing one hash value. For an iterated Merkle-Damgard hash with an $`n`$-bit chaining state, Joux's construction builds a $`2^r`$-way multicollision using $`r`$ successive pairwise collisions. Each step costs roughly $`2^{n/2}`$ compression-function evaluations, so the total work is approximately

```math
W_{2^r\text{-coll}}\approx r\cdot2^{n/2},
```

rather than the generic $`2^{rn/(2r)}`$ intuition one might incorrectly apply to independent messages. This result does not directly imply that a specific modern hash is broken for every security property; it highlights the structural weakness of iterated hashing when multicollision resistance is required.

### 33.3 Herding and commitment attacks

A herding attack produces a commitment hash before the attacker knows the final message, then later finds a message prefix that can be connected to the committed hash through a precomputed diamond structure. The attack is sometimes described as a *Nostradamus* attack because the attacker can commit to a digest and later construct a message with a chosen narrative prefix that hashes to it.

For an $`n`$-bit hash and a diamond with $`2^k`$ leaves, the attacker builds a structure of collision links and then searches for a bridge from the chosen prefix into one of the leaves. Work depends on the number of leaves, the digest size, and the number of messages that may be tried. The exact cost is construction-specific; there is no single herding formula that applies to every hash construction.

Herding is a commitment-timing failure, not simply an ordinary collision. A mitigation is to commit to a properly domain-separated digest over the complete statement, use a modern commitment scheme with an explicit binding definition, and avoid revealing a digest before all attacker-controlled fields are fixed.

### 33.4 Chosen-prefix collisions

A chosen-prefix collision allows an attacker to choose two arbitrary prefixes $`P`$ and $`P'`$ and find suffixes $`S,S'`$ such that

```math
H(P\Vert S)=H(P'\Vert S').
```

This is more powerful than a random collision because the prefixes can encode different semantic documents. Chosen-prefix collision attacks were demonstrated against MD5 and later against SHA-1 at substantial computational cost. The risk is especially severe when a hash is used as a signature identifier or certificate digest without collision-resistant modern algorithms.

### 33.5 Parameter table

| Primitive or property | Output size | Generic classical work | Interpretation |
|---|---:|---:|---|
| Hash preimage | $`n`$ bits | $`2^n`$ | Find an input for a chosen output |
| Hash collision | $`n`$ bits | $`2^{n/2}`$ | Find any colliding pair |
| Merkle-Damgard $`2^r`$ multicollision | $`n`$-bit state | $`r2^{n/2}`$ | Structural iterated-hash result |
| HMAC tag forgery | $`t`$ bits | About $`2^t`$ per blind guess | Assumes PRF behavior and no side channel |
| Random 128-bit identifier collision | 128 bits | About $`2^{64}`$ samples | Birthday-scale collision |
| Random 256-bit token guess | 256 bits | $`2^{256}`$ guesses | One target, uniform token |

### 33.6 Operational examples

For $`10^9`$ random 128-bit identifiers, the collision probability is approximately

```math
\frac{10^{18}}{2^{129}}\approx1.47\times10^{-21}.
```

For $`10^9`$ random 64-bit identifiers, the same approximation is

```math
\frac{10^{18}}{2^{65}}\approx0.0271.
```

The difference explains why a short human-readable identifier must not be confused with a cryptographic token. A database may enforce uniqueness and retry collisions, but that does not turn a 64-bit identifier into a 128-bit bearer credential.

### 33.7 Multicollision-resistant design notes

A hash-based tree should use domain separation between leaf and internal-node encodings. A protocol transcript should encode message types, lengths, and roles unambiguously. A commitment should bind every security-relevant field before the adversary can adapt its choice.

For example, instead of hashing an ambiguous concatenation, define

```math
T=H(\texttt{"PlanIt-Transcript-v1"}\Vert\mathrm{len}(A)\Vert A\Vert\mathrm{len}(B)\Vert B).
```

A fixed-width length encoding or canonical serialization is required. Merely adding textual separators is insufficient when fields can contain the separator.

### 33.8 Relation to PlanIt

PlanIt's high-entropy magic-link tokens are stored as SHA-256 digests according to the supplied inventory. Their security is preimage resistance, not collision resistance. For short invite and ticket codes, uniqueness constraints and rate limits remain necessary because their identifier space is much smaller than 256 bits. Hashing a predictable IP address or event identifier does not make that value secret.

## 34. Coppersmith's Method and the Hidden Number Problem

### 34.1 Small roots of modular polynomial equations

Coppersmith's method finds sufficiently small integer roots of polynomial equations modulo a composite integer. In a simplified univariate setting, let $`f(x)\in\mathbb{Z}[x]`$ be monic of degree $`d`$. Under standard size conditions, a root $`x_0`$ satisfying

```math
f(x_0)\equiv0\pmod N,\qquad \vert x_0\vert <N^{1/d}
```

can be found in polynomial time in the bit length of $`N`$ for fixed degree and suitable parameter choices. The exact bound includes constants, lattice dimension, and sometimes a factor describing a known divisor of the modulus.

The method constructs polynomials that vanish at the unknown root modulo a high power of $`N`$, scales their coefficients, and places the coefficient vectors into a lattice. Lattice reduction finds short combinations whose evaluations at the root are small enough as integers, forcing the modular congruence to become an ordinary integer equality.

### 34.2 Polynomial shifts and lattice construction

Given $`f(x)`$ and a candidate root bound $`X`$, construct shifted polynomials such as

```math
g_{i,j}(x)=N^{m-i}x^j f(x)^i,
```

for selected ranges of $`i`$ and $`j`$. Since $`f(x_0)`$ is divisible by $`N`$, each shift vanishes modulo $`N^m`$ at $`x_0`$. Substitute $`x\mapsto Xx`$ so that a short coefficient vector corresponds to a polynomial small on the interval $`\vert x\vert <1`$.

The coefficient vectors form a lattice basis. After LLL or BKZ reduction, the short vectors correspond to integer polynomials $`g(x)`$ that vanish at $`x_0`$ modulo $`N^m`$. If the norm bound is below $`N^m`$, then

```math
g(x_0)=0
```

as an integer. Several independent polynomials can be combined with a greatest-common-divisor computation to recover the root.

The proof depends on a determinant bound and on selecting enough linearly independent shifted polynomials. In practical cryptanalysis, lattice dimension and reduction quality determine the usable root bound.

### 34.3 RSA applications

Coppersmith-type attacks can exploit partial knowledge of an RSA plaintext, low public exponents under particular message structures, or a private exponent that is unusually small. These are not universal breaks of RSA-OAEP or RSA-PSS. The attack requires a specific algebraic relation and a root small enough for the lattice bound.

Examples of dangerous conditions include:

- A plaintext has a known prefix and an unknown suffix that is too short.
- Several ciphertexts encrypt related messages under assumptions that make a polynomial relation available.
- An RSA private exponent is generated below a safe bound.
- A modulus has a factor known to the attacker or a partial factor exposed by leakage.

Proper randomized padding, safe key generation, and reviewed parameter selection prevent many classical textbook-RSA failure modes.

### 34.4 The Hidden Number Problem

The Hidden Number Problem (HNP) asks for a secret integer $`x`$ when the attacker observes approximate modular information about multiples of $`x`$. A common abstraction is

```math
y_i\equiv a_i x+e_i\pmod q,
```

where $`a_i`$ and $`y_i`$ are known, $`x`$ is secret, and the errors $`e_i`$ are small or lie in known intervals.

Construct integer relations by choosing representatives and collecting equations. A lattice can encode the modular constraints so that the error vector is unusually short. Reduction may recover a vector containing the hidden value or enough information to test candidates.

### 34.5 HNP and ECDSA nonce leakage

ECDSA signing computes

```math
r=(kG)_x\bmod n,\qquad s=k^{-1}(z+rd)\bmod n,
```

where $`d`$ is the private key and $`k`$ is a per-signature nonce. Rearranging gives

```math
k\equiv s^{-1}z+s^{-1}rd\pmod n.
```

If the signer leaks enough high bits, low bits, or interval information about several nonces, each signature gives an approximate linear relation involving the common unknown $`d`$. Lattice reduction may recover $`d`$.

A nonce reused exactly for two distinct messages is even worse. Since

```math
s_1k\equiv z_1+rd\pmod n,\qquad
s_2k\equiv z_2+rd\pmod n,
```

subtracting gives

```math
k\equiv(z_1-z_2)(s_1-s_2)^{-1}\pmod n,
```

then $`d`$ follows from either signature. Nonce reuse is therefore a key-recovery event, not merely a degradation in signature privacy.

### 34.6 Worked leakage model

Suppose an attacker learns that each nonce has the form

```math
k_i=\widehat{k_i}+e_i,
```

where $`\widehat{k_i}`$ is known and $`\vert e_i\vert <2^t`$. Substituting into the ECDSA equation gives

```math
s_i(\widehat{k_i}+e_i)\equiv z_i+r_i d\pmod n.
```

Rearranging,

```math
r_i d-s_i e_i\equiv s_i\widehat{k_i}-z_i\pmod n.
```

The unknowns are the private key $`d`$ and bounded errors $`e_i`$. Several equations define a lattice embedding whose target vector contains the bounded error terms. The exact lattice rows depend on whether the leaked information is a high-bit prefix, low-bit suffix, or interval. A production analysis must use the actual leakage model, not only the number of leaked bits.

### 34.7 Defenses and testing

Use deterministic nonce generation where the signature standard permits it, with correct message and private-key domain separation. Deterministic generation prevents entropy-source failure from creating repeated nonces, but it does not remove timing or power side channels. Constant-time scalar arithmetic and blinding may still be required.

For ECDSA, test that nonces are never repeated across distinct messages, that malformed signatures are rejected, and that no secret-dependent branches expose nonce bits. For protocols that use Schnorr or threshold signatures, ensure per-session nonce commitments are one-time and bound to the complete session transcript.

### 34.8 Relation to PlanIt

The supplied inventory places secp256k1 in the Bitcoin library boundary, not in application-authored signing code. PlanIt should continue to avoid holding spend-capable private keys. If any future feature introduces ECDSA signing, hardware signing, or threshold authorization, nonce generation, constant-time behavior, and HNP-style leakage review become mandatory release gates.

---

# Part X. Hardware, Key Management, and Operations

Part X moves from primitive definitions to the operational controls that determine whether keys remain secret throughout their lifecycle. The adversary may be a remote attacker, malicious insider, compromised workload, physical attacker, or cloud control-plane attacker. Controls must state which of those actors they are intended to resist.

## 35. Hardware Roots of Trust and Key Custody

### 35.1 Key lifecycle and separation of duties

A cryptographic key passes through generation, activation, storage, use, rotation, archival, revocation, and destruction. Each transition is a security-relevant event. Key confidentiality alone is insufficient: key metadata, authorization policy, backup copies, and audit trails must also be protected.

A practical hierarchy separates a root or key-encryption key (KEK) from data-encryption keys (DEKs). The KEK wraps DEKs, while the DEKs encrypt application records. This reduces the number of systems that need access to the long-lived root key and limits re-encryption during rotation.

The threat model should distinguish:

| Adversary | Capability | Hardware control objective | Residual risk |
|---|---|---|---|
| Remote application attacker | Exploit service endpoint | Prevent export of raw key material | Can still invoke authorized decrypt operations if access control fails |
| Compromised workload | Execute code in process | Keep root key outside process memory | Can call permitted cryptographic operations |
| Cloud account attacker | Change IAM or service configuration | Require separate control-plane authorization | May alter policies or disable service |
| Malicious operator | Access infrastructure administration | Dual control and tamper-evident ceremony | Collusion or coercion remains possible |
| Physical attacker | Access device or storage | Tamper resistance, secure boot, zeroization | Certification level and deployment conditions matter |

### 35.2 Hardware Security Modules

An HSM is a dedicated cryptographic device or appliance that generates, stores, and uses keys within a protected boundary. Depending on the model and validation, it can provide tamper resistance, role separation, secure key import and export, audit logging, and controlled cryptographic operations.

An HSM does not automatically make an application secure. If a compromised backend can ask an HSM to decrypt arbitrary records, the key may remain non-exportable while confidentiality is still lost. Authorization must therefore bind key usage to application identity, operation, tenant, record context, and rate limits where feasible.

HSM design review should include:

- Module boundary and validation certificate identifier.
- Approved algorithms and key sizes.
- Key import and export policy.
- Backup and disaster-recovery procedure.
- Operator roles and multi-person authorization.
- Audit export and integrity verification.
- Firmware update and supply-chain process.
- Availability, failover, and recovery objectives.

### 35.3 Trusted Platform Modules

A TPM is a hardware security component designed to provide platform measurements, protected storage, and cryptographic operations. TPM 2.0 supports objects, hierarchies, authorization policies, attestation, and sealed data.

Measured boot records measurements of firmware and boot components into platform configuration registers (PCRs). A policy can release a secret only when selected PCR values match an approved state. This is useful for disk-unlock keys and workload identity, but it is not a substitute for application authorization.

A sealed secret is protected under a TPM hierarchy and policy. The policy should identify the PCR selection, acceptable measurements, authorization method, and recovery route. PCR values alone do not prove that an application is benign after boot; runtime compromise remains possible.

### 35.4 Secure enclaves and confidential computing

A secure enclave isolates a region of computation and protects some of its memory from the host operating system or hypervisor. Examples include CPU enclave technologies and confidential virtual machines. The exact trust boundary differs by vendor and generation.

The attacker model usually includes a malicious or compromised host OS, but may exclude certain microarchitectural side channels, physical attacks, denial of service, or malicious firmware. These exclusions must be read from the platform's threat model.

Attestation binds an enclave measurement and platform state to a signed report. A remote verifier checks the report, certificate chain, revocation status, freshness, and application measurement before releasing secrets. An attestation report without freshness can be replayed; one without policy evaluation can attest an outdated or vulnerable image.

### 35.5 HSM, TPM, and enclave comparison

| Property | HSM | TPM | Secure enclave or confidential VM |
|---|---|---|---|
| Primary purpose | Protected cryptographic services | Platform root of trust and sealed storage | Isolated computation and memory protection |
| Typical key use | Signing, wrapping, decryption | Attestation, unseal, device identity | In-enclave application cryptography |
| Deployment form | Appliance, PCIe, network service, cloud HSM | System motherboard or integrated component | CPU or virtualization feature |
| Application exposure | API requests | TPM commands and policies | Code and data inside measured region |
| Important residual risk | Overbroad key-use API | Compromised running OS after unseal | Side channels, host-controlled availability, attestation gaps |

### 35.6 Key ceremonies

A key ceremony is a documented, witnessed process for generating or authorizing high-impact keys. Its objective is to establish provenance, integrity, split knowledge, and accountability.

A ceremony plan should define:

1. Purpose, algorithms, parameters, and permitted usage.
2. Participants, roles, separation of duties, and quorum.
3. Approved device, firmware, and entropy source.
4. Physical location, access controls, and tamper-evidence.
5. Generation method and validation of public key fingerprints.
6. Backup, escrow, and recovery policy.
7. Key labels, identifiers, activation time, and cryptoperiod.
8. Ceremony transcript, witness signatures, and evidence retention.
9. Destruction or revocation procedure.

For a root signing key, two-person control and a quorum policy reduce the risk of a single insider. They do not protect against collusion by the required quorum or against compromised ceremony tooling.

### 35.7 Shamir secret sharing for key custody

Shamir's $`(t,n)`$ scheme splits a secret $`s`$ into $`n`$ shares such that any $`t`$ shares reconstruct $`s`$, while fewer than $`t`$ shares reveal no information under the field model.

For prime field $`\mathbb{F}_p`$, choose a random polynomial

```math
f(x)=s+a_1x+\cdots+a_{t-1}x^{t-1}\pmod p.
```

Participant $`i`$ stores $`(i,f(i))`$. For a subset $`S`$ of $`t`$ participants, reconstruct

```math
s=\sum_{i\in S}f(i)\prod_{j\in S,j\ne i}\frac{-j}{i-j}\pmod p.
```

**Example.** Let $`p=17`$, secret $`s=5`$, and a 2-of-3 scheme use $`f(x)=5+3x\pmod{17}`$. Shares are $`(1,8)`$, $`(2,11)`$, and $`(3,14)`$. Any two points determine the line and recover $`f(0)=5`$. A single point is consistent with every possible intercept after choosing a suitable slope, so it reveals no information about $`s`$.

Operational Shamir custody requires share authentication, participant identification, secure share transport, a recovery rehearsal, and careful refresh or replacement. Splitting a key does not itself provide threshold signing: reconstructing the whole key in one place creates a temporary single point of compromise.

### 35.8 Secret sharing versus threshold cryptography

Secret sharing reconstructs a secret. Threshold cryptography performs a cryptographic operation without reconstructing the complete key in one process. The distinction is central.

A threshold signing protocol distributes shares and computes signature fragments that combine into a standard signature. It avoids exposing the complete private key during normal signing, but it introduces protocol state, nonce coordination, participant authentication, and abort handling.

### 35.9 Key custody control matrix

| Key class | Preferred protection | Export policy | Recovery policy |
|---|---|---|---|
| Root CA signing key | Offline HSM, threshold custody | Non-exportable or controlled ceremony export | Quorum recovery from sealed backup |
| Payment KEK | Managed HSM or managed KMS | Wrap-only or non-exportable | Versioned backup and audited restore |
| Service DEK | KMS envelope encryption | Wrapped form only outside KMS | Rewrap or re-encrypt under active KEK |
| JWT signing key | KMS/HSM when supported | Avoid broad environment exposure | Controlled overlap and revocation |
| Ephemeral session key | Process memory and protocol ratchet | Never persist unnecessarily | Re-establish session |

### 35.10 Relation to PlanIt

The supplied PlanIt document describes environment-variable-based root material and derived application keys, but does not establish HSM, TPM, enclave, or threshold custody deployment. Those controls must be marked **VERIFY** before being claimed. A practical progression is to place a KEK in a managed KMS, keep data keys wrapped, and use explicit service identities and narrowly scoped decrypt permissions.

## 36. KMS Architecture, Envelope Encryption, and Cryptoperiods

### 36.1 Envelope encryption

Envelope encryption uses a data-encryption key to protect data and a key-encryption key to protect the data key. For plaintext $`P`$ and context $`A`$:

```math
C=\mathrm{AEAD.Enc}_{DEK}(N,A,P),\qquad
W=\mathrm{Wrap}_{KEK}(DEK).
```

The stored object contains the ciphertext, nonce, authentication tag, wrapped DEK, key identifier, and authenticated metadata. The KEK is used to unwrap the DEK, not directly to encrypt every record.

A record envelope should be versioned and unambiguous:

```text
version | algorithm | kek_id | wrapped_dek | nonce | tag | ciphertext | context_version
```

The serialized representation must use a canonical encoding. The field names above are logical fields, not an instruction to use a delimiter that can appear in arbitrary binary values.

### 36.2 Key hierarchy

A typical hierarchy is

```math
K_{root}\longrightarrow KEK_{tenant}\longrightarrow DEK_{record}\longrightarrow C_{record}.
```

The arrow means key wrapping or derivation, not direct reuse. A root key should not be used as a data key. Tenant separation can be achieved through distinct KEKs, distinct derived subkeys, or both, depending on operational requirements.

The hierarchy should include purpose labels, tenant identifiers, environment labels, and version identifiers. These values should be authenticated as associated data or incorporated into a domain-separated KDF context.

### 36.3 KMS architecture components

A managed key-management service generally contains:

- Key metadata and identifiers.
- Key generation and cryptographic operations.
- IAM and policy evaluation.
- Audit events.
- Rotation and version state.
- Availability and replication control.
- Import and export policy.
- Backup and disaster recovery.

Application services should reference stable key identifiers rather than copy raw key values across configuration systems. The KMS policy should identify which service principal can encrypt, decrypt, wrap, unwrap, rotate, disable, or schedule deletion.

### 36.4 Cryptoperiod concepts

NIST SP 800-57 distinguishes key usage periods and lifecycle states. A cryptoperiod is the time interval during which a key is authorized for a particular purpose. There is no universal fixed lifetime that safely applies to every key class.

The appropriate cryptoperiod depends on:

- Security strength and algorithm.
- Key type and intended function.
- Amount of data protected.
- Number of invocations or messages.
- Adversary access and exposure consequences.
- Required confidentiality lifetime.
- Compromise detection and recovery capability.
- Regulatory and contractual obligations.

A symmetric DEK encrypting a small number of records can have a different cryptoperiod from a long-lived root key, certificate authority key, or signing key.

### 36.5 Rotation interval as an engineering constraint

Suppose a key encrypts at rate $`\lambda`$ records per second and is rotated every $`T`$ seconds. The expected number of records per key is

```math
q=\lambda T.
```

For a random 96-bit GCM nonce, the birthday collision approximation is

```math
P_{collision}\approx\frac{q(q-1)}{2^{97}}.
```

If a target collision bound is $`\varepsilon`$, a rough upper bound on invocations is

```math
q\lesssim\sqrt{2^{97}\varepsilon}.
```

**Example.** Set an illustrative per-key random-nonce collision target of $`2^{-40}`$. Then

```math
q\lesssim\sqrt{2^{97}2^{-40}}=2^{28.5}\approx3.8\times10^8.
```

This is only the nonce-collision component of a GCM policy. It is not permission to exceed NIST limits or ignore total block and forgery bounds. The actual system should follow the applicable standard, library constraints, and conservative deployment limits.

### 36.6 Rotation cost model

Let $`N`$ be the number of stored records requiring re-encryption, $`\rho`$ be sustained records per second, and $`\eta`$ be the fraction of time available to the migration worker. Estimated wall-clock duration is

```math
T_{rotate}=\frac{N}{\rho\eta}.
```

For $`N=5,000,000`$, $`\rho=2,000`$ records per second, and $`\eta=0.5`$:

```math
T_{rotate}=\frac{5,000,000}{2,000\cdot0.5}=5,000\text{ s}\approx83.3\text{ min}.
```

The estimate excludes retries, KMS throttling, database contention, replication lag, and records created during the migration. A safe runbook includes a backlog measurement and a completion criterion, not only a rate estimate.

### 36.7 Rewrap versus re-encrypt

If only the KEK changes, the application can unwrap the DEK under the old KEK and wrap it under the new KEK. The ciphertext remains unchanged:

```math
W_{new}=\mathrm{Wrap}_{KEK_{new}}(\mathrm{Unwrap}_{KEK_{old}}(W_{old})).
```

This is a rewrap operation. It is generally cheaper than decrypting and re-encrypting every data record. If the DEK itself changes or the data-encryption algorithm changes, the ciphertext must be re-encrypted.

The distinction does not apply when the KEK or DEK has been compromised in a way that exposes plaintext or where the data key is no longer trusted. In that case, a full data re-encryption may be required.

### 36.8 Key identifiers and metadata authentication

Every envelope should carry a non-secret key identifier and a format version. A decryptor should use the identifier to select the intended key, but must not accept an attacker-controlled identifier as authorization to use arbitrary keys. The selected key's policy and the record's tenant context must still be checked.

Associated data should bind stable identity fields:

```math
AAD=\mathrm{Encode}(tenant\_id,record\_id,field\_name,schema\_version).
```

Changing the record identifier should cause authentication failure. Avoid AAD based on mutable fields unless those fields are guaranteed to be stable for the ciphertext lifetime.

### 36.9 Backup and deletion semantics

Key backups, replicas, snapshots, and provider-managed recovery copies can outlive the primary key. A scheduled key deletion may have a waiting period and can be reversible during that period. A deletion claim must therefore refer to all replicas and backup recovery paths.

Cryptographic erasure is effective only when all copies of the relevant data key are destroyed and no alternate plaintext or wrapped-key copy survives. It does not erase plaintext held in logs, exports, caches, memory dumps, or downstream processors.

### 36.10 KMS control checklist

| Control | Required evidence | Failure condition |
|---|---|---|
| Key inventory | Key ID, purpose, owner, environment, algorithm | Unknown key or owner |
| Least privilege | IAM policy and access review | Broad decrypt or admin permission |
| Rotation | Rotation policy and last rotation record | Expired or undocumented key |
| Separation | KEK and DEK identifiers differ | Root key used directly for records |
| Audit | Immutable operation logs | Missing or mutable events |
| Recovery | Successful restore rehearsal | Key backup cannot be recovered |
| Deletion | Replica and backup deletion evidence | Old key remains recoverable without policy |
| Context binding | AAD specification and tests | Ciphertext can be moved across tenants or records |

### 36.11 Relation to PlanIt

`backend/keys.js` is described as a purpose-key derivation layer, while payment fields use an AES-GCM envelope and audit or analytics records use a separate encryption key. The architecture should move toward explicit key IDs and versioned envelopes. A future KMS integration should preserve the current domain separation, add key-version metadata, and avoid putting plaintext root material into every backend process.

## 37. Secrets Management and Certificate Lifecycle Automation

### 37.1 Secrets are not configuration in the ordinary sense

A secret is a value whose disclosure grants an adversary a capability, such as signing a JWT, decrypting a payment field, authenticating to a service, or accessing a third-party API. A configuration value describes system behavior without necessarily granting authority.

Secrets management should cover issuance, storage, access, delivery, rotation, revocation, auditing, and deletion. Environment variables are a delivery mechanism, not a complete secrets-management system. They may be exposed through process inspection, crash reports, deployment diagnostics, shell history, or accidental logging depending on the runtime and platform.

### 37.2 Secret classes

| Class | Example | Security impact if disclosed | Rotation characteristic |
|---|---|---|---|
| Root or master secret | Purpose-key derivation root | Many dependent keys compromised | Coordinate all derived keys |
| Data encryption key | Record DEK | Selected ciphertext exposure | Re-encrypt affected data |
| Signing key | JWT or webhook secret | Forged tokens or messages | Overlap verification, revoke old key |
| API credential | Payment or GitHub token | Unauthorized third-party calls | Provider-specific revocation |
| Session secret | Cookie or mesh token | Session or service impersonation | Short overlap or force reauthentication |
| Certificate private key | TLS server key | Server impersonation within certificate scope | Reissue and revoke if appropriate |

### 37.3 Delivery and process isolation

A secret should be delivered only to the workload that requires it. Avoid embedding secrets in frontend bundles, source maps, Docker image layers, Git history, or static configuration files distributed to clients.

The deployment system should identify the service principal, retrieve the required secret at startup or through a managed agent, and keep access logs. Secret values should never be printed to standard output, exception messages, metrics labels, or tracing attributes.

A process compromise may allow an attacker to read process memory even when the secret came from a dedicated secret store. Secret stores reduce the number of places where values persist; they do not neutralize a compromised process that legitimately receives the secret.

### 37.4 Certificate lifecycle

A public-key certificate binds a subject identity to a public key under a certificate authority's signature. The operational lifecycle includes key generation, certificate signing request, validation, issuance, deployment, renewal, revocation, and retirement.

Certificate review should verify:

- Subject Alternative Name coverage.
- Subject public-key algorithm and parameters.
- Key usage and extended key usage.
- Issuer chain and trust anchor.
- Validity period and renewal window.
- Revocation policy and status-check behavior.
- Private-key storage boundary.
- Deployment consistency across all edge nodes.

### 37.5 ACME workflow

The Automatic Certificate Management Environment (ACME) protocol automates certificate issuance and renewal. A typical flow is:

1. An ACME client creates or reuses an account key.
2. It submits an order for domain identifiers.
3. The CA selects one or more challenges.
4. The client proves control through HTTP-01, DNS-01, or another supported challenge.
5. The client submits a certificate signing request.
6. The CA issues the certificate.
7. The client deploys the certificate and schedules renewal.

ACME authenticates the account through its signing key and validates domain control through the challenge. Compromise of DNS credentials may permit a DNS-01 challenge to be satisfied, so DNS provider tokens should be narrowly scoped to the required zone and record operations.

### 37.6 Short-lived certificates

Short-lived certificates reduce the interval during which a stolen certificate remains valid without requiring revocation checks to operate perfectly. However, short lifetimes increase dependence on automated renewal and reliable control-plane access.

Let $`L`$ be certificate lifetime and $`R`$ be the renewal lead time. The renewal process should start well before expiry, with retry scheduling and alerting. If the renewal service is unavailable for interval $`D`$, the system remains safe only if

```math
D < L-R
```

under the assumed renewal schedule. This is a simple operational inequality, not a guarantee against an outage that begins immediately before expiry.

A practical deployment may renew at a randomized fraction of the validity period to avoid synchronized renewal storms. It should alert on renewal failure, certificate mismatch, and an approaching expiry threshold.

### 37.7 Certificate rotation without outage

Use a staged rollout:

1. Provision the new key pair and certificate.
2. Verify chain, SAN, key usage, and expiry.
3. Deploy to a canary edge node.
4. Test a fresh TLS handshake and application routing.
5. Roll the certificate to all nodes.
6. Confirm every active node serves the new fingerprint.
7. Retire the old certificate after connection-drain and cache windows.

Do not delete the old private key until rollback requirements are satisfied, unless compromise requires immediate revocation and destruction.

### 37.8 Certificate transparency and monitoring

Certificate Transparency logs make issued certificates publicly auditable. An organization should monitor for unexpected certificates for its domains, verify issuance authorization, and define an incident process for misissuance.

Monitoring should distinguish expected provider certificates from unauthorized issuance. A valid certificate for a domain does not prove that the server deployment is authorized by the organization.

### 37.9 Relation to PlanIt

The PlanIt document delegates external TLS to its hosting and database providers. The application owner should maintain an inventory of each public hostname, provider terminator, certificate issuer, renewal process, and private-key owner. ACME and short-lived certificate automation are infrastructure controls and cannot be inferred merely from the application using HTTPS.

## 38. Randomness Assessment, Statistical Tests, and Entropy Health

### 38.1 Randomness, entropy, and unpredictability

Randomness testing, entropy estimation, and cryptographic unpredictability are different questions. A sequence may pass many statistical tests while being generated from a predictable seed. Conversely, a valid entropy source may have biased raw output that is intentionally conditioned before use.

A CSPRNG typically consists of an entropy source, a conditioning function, and a deterministic random bit generator (DRBG). The entropy source provides physical or operating-system noise. The conditioner reduces bias and concentrates entropy. The DRBG expands a seed into pseudorandom output under a computational security assumption.

### 38.2 NIST SP 800-90B entropy-source assessment

NIST SP 800-90B specifies entropy-source design principles, min-entropy assessment, and health tests. The threat model includes source degradation or failure that could reduce entropy below the assessed value.

A non-IID source requires conservative estimation methods and analysis of the source's behavior. An IID assumption is not automatically justified by observing a large sample. The entropy claim should state the raw sample definition and assumptions about stationarity and independence.

### 38.3 Start-up and continuous health tests

SP 800-90B describes start-up testing and continuous health testing. The purpose is to detect changes such as repeated outputs or a sudden increase in the frequency of a particular sample.

The repetition count test detects a value that repeats consecutively too often. The adaptive proportion test detects a sample value occurring too often in a sliding window. The thresholds depend on the assessed entropy per sample and target false-alarm probability.

A failed health test must be reported to the consuming random-bit generator. Persistent failure should prevent further output from the entropy source until recovery or reset, as required by the applicable design and validation regime.

### 38.4 Why NIST SP 800-22 is not an entropy certificate

SP 800-22 provides a statistical test suite for random and pseudorandom number generators. Its tests can identify certain distributional anomalies, but passing the suite does not establish unpredictability, entropy, cryptographic security, or correct generator design.

A deterministic generator seeded with a known fixed value can produce a sequence that passes statistical tests. The test suite cannot prove that the seed was secret or that the generator state is protected.

### 38.5 Multiple-testing effects

When a test suite evaluates many statistics, p-values must be interpreted with the testing procedure and sample count. If $`m`$ independent tests each have false-positive probability $`\alpha`$, the probability of at least one false positive is

```math
P(\text{at least one false positive})=1-(1-\alpha)^m.
```

For $`m=100`$ and $`\alpha=0.01`$, this is approximately

```math
1-0.99^{100}\approx0.634.
```

The tests in a real suite are not necessarily independent, but the example shows why a single failing p-value does not prove a generator is broken and why multiple-testing procedures matter.

### 38.6 Entropy accounting

Suppose a source emits samples $`X_1,\ldots,X_n`$ with a conservative min-entropy estimate of $`h`$ bits per sample under the validated model. A simple upper bound on credited entropy is

```math
H_{\infty}(X_1,\ldots,X_n)\le nh,
```

with equality requiring assumptions about independence that may not hold. A conditioning function cannot create entropy; it can only produce output whose entropy is bounded by the entropy available in its input.

If a conditioner outputs $`m`$ bits from a source with $`k`$ bits of min-entropy, the desired statistical distance from uniform must be supported by a theorem or validated construction, not by output length alone.

### 38.7 Randomness failure examples

| Failure | Observable symptom | Cryptographic consequence | Control |
|---|---|---|---|
| Fixed seed | Repeated output after restart | Predictable tokens and keys | OS CSPRNG and seed lifecycle |
| Clock-only seed | Similar or enumerable state | Low entropy | Do not seed from time alone |
| VM snapshot cloning | Identical PRNG state in clones | Nonce and key collisions | Reseed after clone or restore |
| Entropy starvation | Initialization block or fail state | Reduced availability | Correct OS API handling |
| Biased range reduction | Unequal output probabilities | Predictable codes | Rejection sampling or randomInt |
| Nonce reuse | Repeated GCM nonce | Confidentiality and integrity failure | Per-key nonce accounting |

### 38.8 Reproducible randomness tests

A test report should record source implementation, operating system, library version, collection method, sample count, health-test configuration, entropy estimate, false-alarm rate, and failure behavior. It should not publish secret seeds or raw production random streams if doing so could reveal security-sensitive state.

Statistical tests should run in development or validation pipelines, not be used as a runtime substitute for a correctly designed CSPRNG. Runtime checks should monitor API errors, reseed failures, source health, and nonce duplication where the architecture permits.

### 38.9 Relation to PlanIt

The supplied inventory identifies Node's operating-system-backed `crypto.randomBytes` and `crypto.randomInt` for token and code generation. That is preferable to application-written PRNG logic. PlanIt should test error handling, range-uniformity assumptions, token length, and nonce lifecycle. It should not attempt to certify Node's CSPRNG by applying SP 800-22 to a local sample and calling the result a security proof.

## 39. Constant-Time Engineering in JavaScript and C

### 39.1 Timing leakage model

A constant-time implementation attempts to make execution behavior independent of secret values. The adversary may measure timing, cache effects, branch behavior, memory access patterns, or power consumption. The guarantee is relative to a specific machine and observation model; source code that appears branchless is not automatically constant-time after compilation or JIT optimization.

The usual requirement is that public inputs may determine control flow, while secret data should not determine branches, array indices, loop counts, or variable-latency arithmetic operations.

### 39.2 Constant-time comparison in Node.js

The following pattern is appropriate for fixed-length MAC or digest values when both inputs have already been decoded and validated:

```js
import { timingSafeEqual } from 'node:crypto';

export function equalFixedLength(a, b, expectedLength) {
  if (!Buffer.isBuffer(a) || !Buffer.isBuffer(b)) return false;
  if (a.length !== expectedLength || b.length !== expectedLength) return false;
  return timingSafeEqual(a, b);
}
```

Length is generally public for a fixed-format token or tag, but the application should not leak secret-dependent length differences. Validate the envelope before comparison and avoid comparing hex strings as ordinary JavaScript strings.

This function does not make the entire request constant-time. Parsing, database lookups, error messages, rate limits, network scheduling, and surrounding control flow may still reveal information.

### 39.3 Avoid ordinary string comparison

This is not an appropriate MAC comparison:

```js
if (receivedTag === expectedTag) {
  accept();
}
```

String equality may return as soon as a mismatch is found. The timing can depend on the first differing position. Runtime implementation details may vary, so the safe design is to use a constant-time primitive intended for equal-length byte sequences.

### 39.4 Constant-time comparison in C

A minimal byte comparison pattern is:

```c
#include <stddef.h>
#include <stdint.h>

int ct_equal(const uint8_t *a, const uint8_t *b, size_t n) {
    uint8_t diff = 0;
    for (size_t i = 0; i < n; i++) {
        diff |= (uint8_t)(a[i] ^ b[i]);
    }
    return diff == 0;
}
```

The loop count is public and fixed by `n`. The function accumulates all differences before returning. A production implementation must inspect generated machine code and consider compiler optimization, architecture, memory behavior, and calling conventions. Prefer a reviewed cryptographic library comparison routine when one is available.

### 39.5 Secret-dependent branch anti-pattern

Avoid code such as:

```c
if (secret_bit) {
    accumulator ^= value;
}
```

A branch can reveal the secret bit through timing or branch prediction. Some processors use constant-time conditional moves or masked arithmetic, but their correctness must be reviewed at the machine-code level.

### 39.6 Masked selection

For unsigned fixed-width integers, a compiler-reviewed pattern may use a mask derived from a public or secret Boolean condition:

```c
uint32_t mask = 0u - (uint32_t)condition;
uint32_t selected = (x & mask) | (y & ~mask);
```

This is a source-level illustration only. The C language does not guarantee a constant-time compilation result, and undefined behavior can invalidate the reasoning. Use vetted primitives and compiler/toolchain validation.

### 39.7 Big integer arithmetic

RSA and elliptic-curve operations require modular arithmetic. Variable-time exponentiation, table-based scalar multiplication, and secret-indexed precomputation tables can leak key bits. Constant-time libraries use fixed-window or ladder techniques, conditional swaps, and carefully controlled memory access.

The Montgomery ladder is a standard constant-time strategy for scalar multiplication when implemented with fixed iteration count and constant-time conditional swaps. It is not sufficient to simply choose a ladder algorithm if the field arithmetic underneath remains variable-time.

### 39.8 JavaScript-specific concerns

JavaScript engines use JIT compilation, garbage collection, dynamic object layouts, and runtime optimizations. Those features make hard constant-time claims difficult. Do not implement custom private-key scalar arithmetic in application JavaScript. Use Node's cryptographic APIs or reviewed native libraries.

For application-authentication code, use built-in timing-safe comparison and equal-length byte buffers. Keep secret material out of strings where practical, since strings are immutable and cannot be reliably zeroized by application code.

### 39.9 Error behavior and oracle prevention

A cryptographic endpoint should avoid exposing distinct error classes that reveal which verification step failed. This does not mean every failure must have identical application semantics, but the response should not expose secret-dependent intermediate state.

For authenticated encryption, reject a failed tag before using plaintext. Do not parse unauthenticated plaintext or return partial decrypted fields. Rate limits and uniform outward error messages help reduce oracle bandwidth but are not substitutes for correct cryptography.

### 39.10 Relation to PlanIt

The PlanIt inventory already identifies `crypto.timingSafeEqual` in `backend/keys.js` and mesh authentication. Keep comparisons over fixed-length byte buffers, validate expected lengths, and avoid hand-written string comparisons for HMACs, response signatures, JWT-derived tokens, or mesh proofs. The JavaScript layer should not implement secret scalar arithmetic.

---

# Part XI. Standards, Compliance, and Law

Part XI distinguishes cryptographic strength from control assurance, organizational compliance, and legal authorization. A standardized algorithm is not automatically implemented in a validated module. A validated module does not prove that the application uses it correctly. A management-system certification or audit report does not establish that every cryptographic claim is mathematically sound.

## 40. FIPS 140-3, Common Criteria, SOC 2, and ISO 27001

### 40.1 Four different assurance questions

The frameworks considered here answer different questions:

| Framework | Primary question | Typical object evaluated | What it does not establish by itself |
|---|---|---|---|
| FIPS 140-3 / CMVP | Does a cryptographic module meet defined module security requirements? | A bounded cryptographic module and its operational environment | Correct application architecture or use of every API |
| Common Criteria / ISO 15408 | Does an IT product meet a defined security target at an evaluated assurance level? | A Target of Evaluation and its security claims | General-purpose security of the operator's entire environment |
| SOC 2 | Are service-organization controls suitably designed and, for Type II, operating over a period? | A defined service system and controls | A cryptographic product certification or universal compliance |
| ISO/IEC 27001 | Does an organization operate an information security management system meeting the standard? | Organizational ISMS scope | That a particular code path or cryptographic module is validated |

These frameworks can complement one another, but their conclusions are not interchangeable.

### 40.2 FIPS 140-3 and the CMVP

FIPS 140-3 specifies security requirements for cryptographic modules. It references ISO/IEC 19790 for module requirements and ISO/IEC 24759 for testing requirements. The Cryptographic Module Validation Program (CMVP) evaluates submissions and issues validation certificates for modules that satisfy the applicable requirements.

A validation claim must identify the module, version, operational environment, approved mode, certificate number, and applicable caveats. A vendor's statement that it uses AES or OpenSSL is not sufficient evidence that the product's deployed cryptographic boundary is validated.

### 40.3 FIPS 140-3 security levels

FIPS 140-3 defines four increasing security levels. The exact requirement depends on the applicable security area and module design.

| Level | General characterization | Examples of strengthened expectations |
|---|---|---|
| 1 | Basic security requirements | Approved cryptographic algorithms and basic physical security requirements |
| 2 | Tamper evidence and role-based authentication expectations | Evidence of physical tampering and stronger operator controls |
| 3 | Stronger physical security and identity-based authentication | Resistance to physical access and protection of critical security parameters |
| 4 | Highest level in the standard's scale | Stronger protection against sophisticated physical and environmental attacks |

The level number is not a scalar measure of the application's end-to-end security. A Level 3 module used with an unauthenticated decrypt endpoint can still expose all plaintext to a remote attacker.

### 40.4 Module boundary and approved mode

A cryptographic module includes the defined hardware, software, firmware, or hybrid boundary. The boundary determines which code and components are covered by the validation. If a validated module is linked into an application, application code outside the module is not automatically included.

Approved mode may impose restrictions on algorithms, key sizes, random-bit generation, roles, services, or operational parameters. A validation certificate should be checked against the exact library build and deployment environment. A source package version is not always equivalent to the validated binary configuration.

### 40.5 Common Criteria and ISO/IEC 15408

Common Criteria provides a framework for specifying and evaluating security properties of an IT product. It uses a Security Target to state the product's security objectives, assumptions, threats, and requirements. A Protection Profile defines reusable requirements for a class of products.

Evaluation Assurance Levels (EALs) describe increasing depth and rigor of evaluation activities. They do not guarantee that the product is invulnerable. Assurance is meaningful only in relation to the stated target, evidence, development environment, and evaluated configuration.

The 2026 edition of ISO/IEC 15408-1 updates the general model. A procurement or certification claim should identify the edition and scheme actually used. Scheme-specific recognition and transition arrangements can differ by jurisdiction.

### 40.6 SOC 2 and cryptographic controls

SOC 2 is an examination framework based on the AICPA Trust Services Criteria and the defined description of a service organization's system. Security is the common criterion category; availability, processing integrity, confidentiality, and privacy may also be included in the scope.

Cryptographic controls may support criteria concerning logical access, system operations, change management, confidentiality, and data protection. The auditor evaluates whether the controls are designed and operating as described. The report's period, scope, subservice organizations, exceptions, and complementary user-entity controls must be read carefully.

SOC 2 is not a product certification. A report that states encryption at rest is a control does not prove that every database field is encrypted, that the encryption key is independently controlled, or that the implementation is free of nonce reuse.

### 40.7 ISO/IEC 27001 and Annex A 8.24

ISO/IEC 27001 specifies requirements for an information security management system. Its Annex A control 8.24 concerns the use of cryptography. An organization should establish rules for effective use of cryptography, including key management and the protection of information according to classification and risk.

A practical control implementation should identify information classes, approved algorithms, key owners, key generation, storage, rotation, backup, compromise response, and destruction. The ISMS should connect these rules to risk assessment and treatment rather than treating a policy document as evidence that the technical control is functioning.

### 40.8 Mapping cryptographic practices to assurance frameworks

| Cryptographic practice | FIPS 140-3 evidence | Common Criteria evidence | SOC 2 evidence | ISO 27001 evidence |
|---|---|---|---|---|
| Approved algorithm and mode | Module validation certificate and security policy | Security Target and evaluation report | Design and operating evidence for control | Crypto policy and risk treatment |
| Key generation | Module entropy and key generation service evidence | Evaluated key-management requirements | Procedure, access logs, test evidence | Key-generation standard and records |
| Key storage | Module boundary and CSP protection | TOE storage and protection claims | KMS policy and access reviews | Asset and key inventory |
| Key rotation | Module or service capability if in scope | Evaluated lifecycle behavior if in scope | Rotation logs and control testing | Cryptoperiod and rotation procedure |
| Access control | Module roles and authentication | TOE access-control requirements | IAM review and access evidence | Access-control policy and review |
| Audit logging | Module audit features where applicable | Audit security functional requirements | Log monitoring and evidence retention | Logging and monitoring control |
| Secure development | Limited to module validation scope | Evaluated development assurance | Change management and SDLC controls | Secure development policy |

### 40.9 Evidence package for an audit

A defensible cryptographic evidence package may include:

- Current cryptographic inventory and system diagrams.
- Key lifecycle policy and cryptoperiod decisions.
- CMVP certificate and security policy for any claimed validated module.
- Algorithm and parameter allowlist.
- Certificate inventory and renewal evidence.
- KMS or HSM IAM policies and access logs.
- Key rotation and recovery rehearsal records.
- Randomness and cryptographic test results.
- Vulnerability and dependency review records.
- Exceptions, risk acceptance, and remediation due dates.

Evidence should be tied to the audited system boundary and time period. A screenshot of an environment variable is not evidence of secure key custody.

### 40.10 Common assurance mistakes

1. Claiming that using AES-256 makes the application FIPS validated.
2. Treating a cloud provider's validated HSM as validation of all application cryptography.
3. Assuming SOC 2 attestation means every control is continuously effective.
4. Treating Common Criteria EAL as a universal security score.
5. Treating ISO 27001 certification as proof that a particular endpoint is secure.
6. Citing a module certificate without matching its version and operational environment.

### 40.11 Relation to PlanIt

The supplied PlanIt document expressly disclaims FIPS validation, SOC 2, and ISO 27001 certification. Retain that disclaimer unless the organization obtains scoped evidence. If a managed KMS or HSM is introduced, document its exact validation certificate and the limits of its boundary; do not transfer the vendor's certificate to PlanIt as a whole.

## 41. Export Controls, Key Escrow, and the Crypto Wars

### 41.1 Why cryptography is controlled in some jurisdictions

Some jurisdictions regulate exports, transfers, or provision of encryption technology because cryptographic products can have national-security, intelligence, law-enforcement, and commercial implications. Export-control classification depends on product function, key length, distribution model, destination, end user, end use, and applicable exemptions.

The legal regime is distinct from technical cryptographic strength. A 256-bit key is not automatically export-prohibited, and open-source publication is not automatically free of all legal requirements in every jurisdiction.

### 41.2 United States export-control framework

For US-controlled products, encryption items may fall under the Export Administration Regulations (EAR), including Commerce Control List classifications and License Exception ENC provisions. Some encryption software and commodities require classification, reporting, or review, while other categories may qualify for different treatment.

The rules are detailed and subject to change. Before distribution, a vendor should determine jurisdiction, classification, destination, end-user status, end-use, and applicable reporting. This document is technical analysis, not legal advice. **VERIFY** current classification with qualified export-control counsel and the responsible government guidance before any shipment or software release.

### 41.3 Key escrow concept

Key escrow stores a recovery capability with a designated custodian so that an authorized party can recover encrypted information under defined conditions. Escrow may be implemented through a separate recovery key, a threshold scheme, a hardware device, or an institutional process.

The architecture creates a new high-value target. The escrow key, access policy, custodian, audit trail, and authorization process must all be protected. A system that is secure only while the recovery mechanism is never used is not a complete operational design.

### 41.4 The Clipper Chip and Escrowed Encryption Standard

In 1993, the US government publicly proposed a key-escrow architecture associated with the Clipper Chip and the Escrowed Encryption Standard. The design used a Law Enforcement Access Field (LEAF) and escrowed key material held by designated government agencies. The proposal became a central public controversy over the trade-off between strong private encryption and government access.

NIST's historical account documents the Clipper design and the public opposition surrounding it. FIPS 185 published the Escrowed Encryption Standard in 1994. The episode demonstrated that a cryptographic access mechanism has governance and concentration risks in addition to its cryptographic properties.

### 41.5 Risks inherent in escrow systems

The escrow adversary model includes unauthorized insiders, malicious custodians, compromised escrow infrastructure, coercion, legal process abuse, software bugs, and attackers who exploit the recovery mechanism.

A threshold escrow system can require $`t`$ of $`n`$ custodians, reducing reliance on one party. Its security still depends on participant independence, share protection, correct quorum enforcement, and secure reconstruction or threshold operation.

The expected exposure surface increases with the number of copies and recovery interfaces. A simple risk model can be expressed as

```math
P_{compromise}=1-\prod_{i=1}^{n}(1-p_i),
```

where $`p_i`$ is the probability that custodian or share location $`i`$ is compromised during a period, under an independence approximation. Real compromises are often correlated, so the formula may understate systemic risk.

### 41.6 Court cases and public policy debate

The US export-control debate included litigation over publication of cryptographic source code and the First Amendment. In *Bernstein v. United States*, the Ninth Circuit addressed the constitutional status of source code and export restrictions, with subsequent procedural history. The case should be cited with its specific opinion and procedural posture rather than summarized as a single final nationwide rule.

The 2015 to 2016 dispute between Apple and the FBI over access to an iPhone renewed debate about compelled technical assistance, device security, and the risks of creating exceptional access mechanisms. It did not create a general cryptographic standard, but it exposed the engineering tension between targeted recovery and scalable vulnerabilities.

### 41.7 The Crypto Wars as a recurring design problem

The policy debate repeatedly returns to the same engineering question: can a system provide exceptional access to selected authorities without creating a capability that attackers, insiders, or future governments can misuse?

A cryptographic design review should model the exceptional-access entity as an adversary-capable principal. Ask:

- Does the mechanism create a new key or decryption oracle?
- How many systems and users depend on it?
- Can the capability be limited to one device or record?
- Who authenticates and authorizes a request?
- How are requests audited and independently reviewed?
- What happens after a custodian or escrow share is compromised?
- Can the mechanism be disabled or revoked safely?

### 41.8 Historical milestones

| Period | Event | Cryptographic significance |
|---|---|---|
| 1970s to 1980s | Public-key cryptography and DES adoption | Modern commercial cryptography becomes widely usable |
| 1991 to 1994 | Clipper and Escrowed Encryption Standard | Public key-escrow debate becomes explicit |
| 1990s | US encryption export litigation and policy changes | Source publication and export regulation tested in court and policy |
| 2000s | Widespread TLS and consumer encryption | Encryption becomes ordinary internet infrastructure |
| 2013 onward | Public disclosures of large-scale surveillance | Trust, endpoint compromise, and encryption-in-transit become central issues |
| 2016 | Apple-FBI dispute | Renewed exceptional-access debate |
| 2020s | Post-quantum transition planning | Migration and crypto-agility become policy issues |

### 41.9 Relation to PlanIt

PlanIt should not implement an exceptional-access or key-escrow feature as a shortcut for support or customer recovery. Any legal export-control question about distributing cryptographic software should be reviewed outside this code assessment. The platform's normal recovery model should rely on user reauthentication, scoped access, auditable administrative operations, and documented retention, not an undisclosed master decryption path.

## 42. Cryptographic Bill of Materials and Crypto-Agility Maturity

### 42.1 Definition and purpose

A Cryptographic Bill of Materials (CBOM) is an inventory of cryptographic assets and their relationships. It extends a conventional software bill of materials (SBOM) by identifying algorithms, protocols, key sizes, certificates, cryptographic libraries, key locations, usage, and lifecycle dependencies.

There is no single universal CBOM schema that every product has adopted. An organization should record its schema version and map fields to existing SBOM and cryptographic-inventory tooling. A CBOM is a discovery and planning instrument, not a security certification.

### 42.2 CBOM minimum fields

| Field | Description | Example |
|---|---|---|
| Asset identifier | Stable inventory ID | `crypto-planit-aead-payments-v1` |
| Component | File, service, library, provider, or device | `backend/services/payments/fieldCrypto.js` |
| Algorithm | Primitive and mode | AES-256-GCM |
| Parameters | Key size, nonce, tag, curve, KDF cost | 256-bit key, 96-bit nonce, 128-bit tag |
| Purpose | Why the primitive is used | Encrypt payment fields |
| Data class | Information protected | Payment PII |
| Key identifier | Non-secret key ID or alias | `payments-kek-v2` |
| Custodian | Service or team responsible | Payments backend owner |
| Key location | KMS, HSM, environment, TPM, process | **VERIFY** deployment setting |
| Protocol peer | Remote service or certificate | Hosting provider edge |
| Dependency | Library and version | Node crypto / OpenSSL build |
| Exposure | Public-key, symmetric, quantum-sensitive, or none | TLS key exchange |
| Retirement | Planned migration or end of life | Legacy envelope v1 |
| Evidence | Tests, validation, audit, or source review | CI report and review link |

### 42.3 CBOM graph

A useful CBOM is a dependency graph rather than only a flat list. For example:

```math
\text{PlanIt API}\to\text{Node crypto}\to\text{OpenSSL build}\to\text{AES-GCM implementation}
```

and

```math
\text{PlanIt host}\to\text{TLS terminator}\to\text{certificate authority}\to\text{certificate key algorithm}.
```

An algorithm migration can then identify all dependent services, formats, certificates, clients, backups, and data records.

### 42.4 Discovery workflow

1. Search source code for cryptographic APIs, dependencies, algorithm names, and key environment variables.
2. Inspect runtime configuration and provider settings.
3. Identify implicit cryptography in TLS, databases, authentication providers, payment processors, and browser APIs.
4. Record data classes and retention periods.
5. Map keys to owners, locations, and dependent ciphertext formats.
6. Identify weak, deprecated, unknown, or non-agile primitives.
7. Attach evidence and a confidence field to every record.
8. Refresh the inventory on dependency, provider, key, or data-flow changes.

### 42.5 Confidence and verification status

Use explicit evidence values:

| Status | Meaning | Example |
|---|---|---|
| Confirmed source | Directly observed in a source file | AES-GCM algorithm string in implementation |
| Confirmed runtime | Observed in deployment or live handshake | Negotiated TLS key exchange group |
| Provider documented | Supported by current provider specification | KMS HSM validation statement |
| Inferred | Reasoned from architecture but not directly observed | TLS expected between managed services |
| VERIFY | Evidence is missing or stale | Backup retention or secret-store location |

Do not promote an inferred or VERIFY row to confirmed status without evidence.

### 42.6 Crypto-agility maturity model

The following maturity model is a practical assessment framework, not an external certification standard.

| Level | Name | Characteristics | Evidence required |
|---|---|---|---|
| 0 | Unknown | Algorithms, keys, and dependencies are not inventoried | None or fragmented notes |
| 1 | Discovered | Basic primitive and key inventory exists | Source scan and owner list |
| 2 | Governed | Approved algorithms, owners, and rotation rules are defined | Policy, CBOM, access review |
| 3 | Versioned | Stored formats and protocols identify algorithm and key versions | Versioned envelopes and migration code |
| 4 | Tested | Rotation and algorithm migration are rehearsed | CI tests and recovery drills |
| 5 | Adaptive | Dependency and protocol changes are monitored and migrations are automated | Continuous inventory, alerts, migration metrics |

### 42.7 Crypto-agility metrics

Useful quantitative indicators include:

```math
C_{inventory}=\frac{\text{cryptographic assets with owners and evidence}}{\text{identified cryptographic assets}},
```

```math
C_{rotatable}=\frac{\text{keys with tested rotation path}}{\text{active keys}},
```

```math
C_{versioned}=\frac{\text{stored envelopes with versioned algorithm and key IDs}}{\text{stored encrypted envelopes}}.
```

The ratios are meaningful only if the denominator is reasonably complete. An organization cannot claim 100 percent coverage merely because it inventoried only the code paths it already knew about.

### 42.8 Migration readiness scorecard

| Question | Pass condition | Typical evidence |
|---|---|---|
| Can algorithms be changed without data loss? | Old and new formats coexist during migration | Versioned envelope tests |
| Can keys be rotated without downtime? | Dual-read and controlled write-new behavior works | Staging rehearsal |
| Are public-key dependencies known? | TLS, certificates, JWT, wallets, and signatures inventoried | CBOM graph |
| Are data lifetimes known? | Retention and backup copies have owners | Retention evidence |
| Can a compromise be contained? | Revoke, rotate, re-encrypt, and invalidate sessions | Incident exercise |
| Is post-quantum scope known? | Vulnerable channels and trust anchors are listed | PQC inventory |

### 42.9 Relation to PlanIt

PlanIt already has versioned payment and GitHub-token envelopes in the supplied inventory, but audit and analytics records are described as lacking explicit version tags. A CBOM should enumerate every use in `backend/`, frontend token handling, TLS termination, database links, Redis links, and Bitcoin integration. It should not imply that all provider-side cryptography has been verified from application source alone.

---

# Part XII. Extended Primitives and Protocols

Part XII surveys advanced protocols whose security often depends as much on distributed state, leakage, and policy as on the underlying mathematical primitive. These systems are not automatically appropriate for an event-management platform. Their inclusion provides a vocabulary for evaluating future integrations and external dependencies.

## 43. Threshold Cryptography: FROST, Threshold ECDSA, and Distributed Key Generation

### 43.1 Threshold signing model

A $`(t,n)`$ threshold signature scheme distributes signing authority among $`n`$ participants. Any authorized subset of at least $`t`$ participants can jointly produce a signature, while an adversary controlling fewer than $`t`$ participants should not be able to forge one under the scheme's assumptions.

The public key is common, but no participant holds the complete private key in the normal operating state. The threat model must specify whether the network is synchronous or asynchronous, whether participants may be malicious, whether parties can be adaptively corrupted, and what happens when a participant aborts.

### 43.2 FROST and Schnorr threshold signatures

FROST is a two-round threshold Schnorr signing protocol specified in RFC 9591 as an Informational RFC from the CFRG. It uses a prime-order group, a hash function, Shamir-style key shares, and one-time nonce commitments.

At a high level:

1. Each signer samples two fresh secret nonces and publishes commitments.
2. The coordinator chooses the signer set and assembles the session transcript.
3. Each signer computes a signature share using its key share, nonce values, Lagrange coefficient, and challenge.
4. The coordinator aggregates shares into a standard Schnorr signature.
5. The aggregate signature is verified before acceptance.

The coordinator does not need to know the private signing key, but it can influence session coordination and cause denial of service. RFC 9591's security considerations assume that the coordinator and fewer than the threshold number of signers may be corrupted. Nonce reuse is catastrophic and deterministic nonce generation must not be substituted casually in a multi-party protocol.

### 43.3 FROST algebraic sketch

Let the group have generator $`G`$, order $`q`$, private key $`x`$, and public key $`Y=xG`$. Each signer $`i`$ holds Shamir share $`x_i`$ and uses one-time nonces $`d_i,e_i`$. Publish

```math
D_i=d_iG,\qquad E_i=e_iG.
```

A binding factor $`\rho_i`$ is derived from the session transcript. The aggregate commitment is schematically

```math
R=\sum_i(D_i+\rho_iE_i).
```

Let $`c=H(R,Y,m)`$ be the challenge and $`\lambda_i`$ the Lagrange coefficient for the selected signer set. A signer computes a share of the form

```math
z_i=d_i+\rho_i e_i+\lambda_i x_i c\pmod q.
```

The coordinator aggregates $`z=\sum_i z_i\pmod q`$ and the signature is verified under $`Y`$. Exact serialization, binding factors, ciphersuite rules, parity handling, and transcript construction are defined by the RFC and must not be replaced by this algebraic sketch.

### 43.4 Threshold ECDSA

Threshold ECDSA is more difficult than threshold Schnorr because the ECDSA signing equation includes inversion of a secret nonce and a modular product involving the nonce point's x-coordinate. A distributed implementation must compute these quantities without reconstructing the private key or nonce.

Protocols such as GG18 and CGGMP-style constructions use secure multiparty computation, Paillier encryption, range proofs, commitments, and carefully coordinated randomness. Security assumptions vary by protocol version and corruption model. There is no single universal threshold-ECDSA standard equivalent to the basic ECDSA specification.

### 43.5 Distributed key generation

Distributed key generation (DKG) creates a shared public key and secret shares without any one trusted dealer knowing the full private key. A common construction uses verifiable secret sharing. Each participant commits to polynomial coefficients and distributes evaluations; other participants verify the consistency of received shares.

If participant $`i`$ chooses polynomial

```math
f_i(x)=a_{i,0}+a_{i,1}x+\cdots+a_{i,t-1}x^{t-1},
```

then the joint secret is

```math
x=\sum_i a_{i,0}\pmod q,
```

and participant $`j`$ holds

```math
x_j=\sum_i f_i(j)\pmod q.
```

The public key is $`Y=xG`$. Complaint and disqualification rules are necessary to handle malicious contributions, equivocation, and invalid shares.

### 43.6 Refresh and proactive security

Proactive secret sharing periodically refreshes shares without changing the underlying secret. A refresh protocol adds a random sharing of zero to each participant's share. The shares change while the reconstructed secret remains unchanged.

The goal is to limit an adversary that compromises fewer than $`t`$ participants in each refresh period but may compromise different participants over time. The protocol must securely erase old shares and prevent the attacker from accumulating enough valid shares from one epoch.

### 43.7 Threshold system failure modes

| Failure | Consequence | Required mitigation |
|---|---|---|
| Nonce reuse | Potential signing-key recovery | One-time nonce state, durable uniqueness, secure erasure |
| Participant equivocation | Inconsistent signing transcript | Authenticated broadcast or verifiable transcript |
| Malicious share | Invalid aggregate signature or denial of service | Share verification and abort handling |
| DKG bias | Attacker influences key or weakens it | Verifiable contributions and public transcript |
| Lost quorum | Signing unavailable | Independent recovery and participant redundancy |
| Share compromise accumulation | Threshold reconstruction over time | Proactive refresh and incident rotation |

### 43.8 Relation to PlanIt

PlanIt's current Bitcoin integration is described as watch-only, and the application should preserve that separation. Threshold custody becomes relevant only if PlanIt later operates spend-capable wallets, high-value signing keys, or enterprise signing workflows. It should not be introduced merely to split the existing `PLANIT_LICENSE_KEY`; a KMS or proper threshold-signature system is the more appropriate control depending on the threat model.

## 44. Private Information Retrieval, Private Set Intersection, and Oblivious RAM

### 44.1 Private Information Retrieval

Private Information Retrieval (PIR) allows a client to retrieve an item from a server database without revealing which item was requested, subject to the protocol's privacy definition. Single-server computational PIR relies on computational assumptions; multi-server information-theoretic PIR can achieve privacy if a sufficient number of servers do not collude.

The client has an index $`i`$ and the server has database $`D=(D_1,\ldots,D_N)`$. A PIR protocol aims to reveal $`D_i`$ while hiding $`i`$ from the server. The server necessarily learns the query size and may learn access timing unless the system also addresses traffic analysis.

### 44.2 Single-server and multi-server models

A single-server PIR protocol usually sends a computationally protected query. The server performs work over much or all of the database. This can reduce query leakage but may be computationally expensive.

A two-server information-theoretic PIR design can split the query into two shares. If the two servers do not collude, neither server can identify the selected record. The privacy claim collapses if the servers collude or if their logs are correlated.

### 44.3 PIR cost model

Let the database have $`N`$ records of $`B`$ bytes each. A naive single-server scan costs $`O(NB)`$ server work per query, although optimized schemes can reduce practical cost under specific constructions. Client communication, server computation, storage expansion, and update complexity should be measured separately.

A PIR system should specify whether the server learns result size, whether responses are padded, whether query repetition is linkable, and whether the database changes between query and response.

### 44.4 Private Set Intersection

Private Set Intersection (PSI) lets two parties compute their set intersection without revealing all elements outside the intersection, according to a specified leakage profile.

Let Alice hold $`A`$ and Bob hold $`B`$. The intended output may be

```math
A\cap B,
```

but the exact protocol determines which party learns the intersection, whether cardinality leaks, and whether repeated queries reveal additional information.

PSI constructions may use oblivious pseudorandom functions, commutative encryption, Diffie-Hellman groups, or lattice-based techniques. Security definitions should state semi-honest or malicious adversaries, input authenticity, and permitted leakage.

### 44.5 PSI leakage and repeated queries

A protocol that reveals the exact intersection leaks its size and membership to the output recipient. Repeated queries can reveal changing membership even if each single query leaks only an intersection. Rate limits, query authorization, and output minimization are therefore part of the privacy design.

### 44.6 Oblivious RAM

Oblivious RAM (ORAM) hides the access pattern to an encrypted memory or storage system. It aims to make two logical access sequences computationally indistinguishable to an observer who sees physical accesses, subject to the ORAM model.

A Path ORAM design stores blocks in a tree. Each logical block is assigned a random leaf in a position map. An access reads a root-to-leaf path, retrieves or updates the block, assigns it a new random leaf, and writes blocks back subject to bucket capacity and stash rules.

### 44.7 ORAM communication overhead

For a tree with bucket capacity $`Z`$ and depth approximately $`\lceil\log_2 N\rceil`$, a basic Path ORAM access reads and writes one path, moving on the order of

```math
O(Z\log N)
```

blocks, excluding position-map recursion or client-side storage. This is a logarithmic overhead, but constants, recursion, bandwidth, and stash overflow probability matter in deployment.

### 44.8 Threat model comparison

| Primitive | Hides | Common leakage | Main assumption |
|---|---|---|---|
| PIR | Requested database index | Query size, timing, result size | Computational hardness or non-collusion |
| PSI | Non-intersecting set elements | Intersection and possibly its cardinality | OPRF, DDH, LWE, or other protocol assumption |
| ORAM | Logical access pattern | Trace length and system-level timing unless padded | Oblivious access simulation |

### 44.9 Relation to PlanIt

PlanIt's guest-list, seating, and event-search features could expose sensitive access patterns even if stored records are encrypted. PIR or ORAM would be high-cost specialized solutions, not default database settings. Before considering them, measure whether the actual privacy requirement is to hide record content, hide query identity, hide access frequency, or hide the existence of a participant.

## 45. Searchable, Structure-Preserving, and Order-Revealing Encryption

### 45.1 Search over encrypted data

Searchable encryption lets a server evaluate queries over ciphertext without learning full plaintext. The security model describes what the server learns from the query and result patterns. Most practical schemes reveal some leakage, such as equality, access pattern, search pattern, result count, or update timing.

### 45.2 Searchable symmetric encryption

In searchable symmetric encryption (SSE), a client derives search tokens from a secret key and sends them to a server. The server matches encrypted index entries and returns encrypted documents. A typical design uses a keyed PRF to create deterministic keyword identifiers and authenticated encryption to protect document contents.

A common leakage function may include

```math
L=(\text{search pattern},\text{access pattern},\text{volume},\text{update pattern}).
```

The security proof protects information not included in $`L`$, under the scheme's assumptions. It does not mean the server learns nothing.

### 45.3 Equality and deterministic encryption

Deterministic encryption maps the same plaintext under the same key to the same ciphertext. It enables equality queries but leaks repeated values. If the plaintext distribution is predictable, an attacker may build a frequency dictionary or use auxiliary information to infer values.

A blind index based on

```math
I=\mathrm{HMAC}_{K_{idx}}(\mathrm{Canonicalize}(x))
```

hides direct plaintext values from a database-only attacker who lacks $`K_{idx}`$, but reveals equality and frequency. If the key and database are both compromised, dictionary enumeration becomes possible.

### 45.4 Structure-preserving encryption

Structure-preserving encryption is a broad term for schemes that preserve specified algebraic or equality relations under encryption so that computation can be performed on ciphertexts. The security goal depends on the structure: equality, addition, order, group operations, or pairings may be preserved.

Preserving more structure generally increases leakage and narrows the set of secure operations. A system should identify exactly which relations remain visible and why those relations are necessary.

### 45.5 Order-revealing encryption

Order-revealing encryption (ORE) lets a server compare encrypted values and learn their order. This enables sorting and range queries, but it leaks order information. Repeated values and access patterns may reveal more when combined with public statistics or known plaintext distributions.

Order-preserving encryption is a related construction whose ciphertext ordering directly preserves plaintext ordering. ORE and OPE are not synonyms in all formal definitions; ORE can separate comparison functionality from strict order embedding.

### 45.6 Leakage amplification

A server may initially observe only ciphertext order. With auxiliary information about likely plaintext values, frequency distributions, and repeated queries, it may infer actual values. This is a leakage-abuse attack: an adversary combines a limited formal leakage function with public or auxiliary data.

Mitigations include query batching, result padding, access-pattern hiding, randomized techniques, limiting query repetition, and avoiding order-preserving structures for high-sensitivity fields.

### 45.7 Query-policy example

Suppose an encrypted database stores guest ages and supports age-range filtering. An ORE index may permit the server to compare ages and return a range. The server learns order and relative distances only if the scheme exposes them; it may also learn repeated values and query result sizes.

An alternative is to decrypt and filter inside a trusted service boundary. That leaks less to the database operator if the service and its memory remain trusted, but creates a stronger dependence on service isolation and access control.

### 45.8 Relation to PlanIt

`PlatformAnalytics.js` is described as using an HMAC blind index. That construction supports equality matching, not general range queries. Its security review should explicitly record equality and frequency leakage, key separation, canonicalization, and whether the index is tenant-scoped. Do not upgrade to order-revealing encryption merely to simplify database sorting without a data-leakage analysis.

## 46. Blockchain Cryptography: Merkle-Patricia Tries, HD Wallets, Taproot, MuSig2, and HTLCs

### 46.1 Merkle trees and Merkle-Patricia tries

A Merkle tree commits to a collection of leaves through a root hash. A Merkle-Patricia trie combines a prefix tree with cryptographic hashing to support keyed lookup and compact proofs. Ethereum's state and storage structures historically use a Merkle-Patricia trie with RLP-encoded nodes and Keccak-256 hashes.

The trie node types include branch nodes, extension nodes, and leaf nodes. A branch node contains references for possible next nibbles and a value; an extension node compresses a common path; a leaf node stores the remaining key path and value. Long node encodings may be referenced by hash, while short encodings can be embedded inline according to the serialization rules.

A proof supplies the nodes along the path. The verifier recomputes each node hash and checks that the path leads to the expected value or demonstrates absence. Correct canonical encoding is essential because the root commits to the exact serialized bytes.

### 46.2 Merkle-Patricia proof properties

A proof establishes membership or non-membership relative to a trusted root. It does not independently prove that the root is the canonical latest chain state. The verifier must obtain the root from a consensus-validated block header or another trusted source.

A proof should be checked for malformed RLP, oversized nodes, duplicate or conflicting references, invalid nibble paths, and resource exhaustion. The hash commitment protects integrity; it does not ensure that an untrusted proof parser is safe.

### 46.3 BIP32 hierarchical deterministic wallets

BIP32 derives a tree of keys from a master seed. The master key is generated using HMAC-SHA-512 with the fixed key string `Bitcoin seed`:

```math
I=\mathrm{HMAC\text{-}SHA512}(\texttt{"Bitcoin seed"},S),\qquad
k_m=I_L,\quad c_m=I_R.
```

Here $`k_m`$ is the master private scalar and $`c_m`$ is a 256-bit chain code. The master scalar must be valid for the secp256k1 group order.

For non-hardened private child derivation at index $`i`$:

```math
I=\mathrm{HMAC\text{-}SHA512}(c_{par},ser_P(K_{par})\Vert ser_{32}(i)),
```

```math
k_i=(parse_{256}(I_L)+k_{par})\bmod n,\qquad c_i=I_R.
```

For public derivation:

```math
K_i=parse_{256}(I_L)G+K_{par}.
```

Hardened derivation uses the parent private key in the HMAC input and an index at or above $`2^{31}`$. It cannot be derived from an extended public key.

### 46.4 BIP32 security implications

An extended public key contains a public key and chain code. It can derive non-hardened descendants and therefore reveals all such descendant public keys and their address relationships.

If an attacker knows a parent xpub and a corresponding non-hardened child private key, the attacker can recover the parent private key because the HMAC-derived left component is computable from the parent xpub and index:

```math
k_{par}=k_i-parse_{256}(I_L)\pmod n.
```

The wallet must not disclose non-hardened child private keys together with the parent xpub. The xpub is not a spending key, but it is a privacy-sensitive capability.

### 46.5 BIP39 mnemonic generation

BIP39 converts entropy into a mnemonic. Entropy length is typically 128 to 256 bits in multiples of 32. The checksum consists of the first $`ENT/32`$ bits of SHA-256 of the entropy. Concatenate entropy and checksum, then split into 11-bit indices into a 2048-word list.

The mnemonic sentence and an optional passphrase are processed using PBKDF2-HMAC-SHA-512 with 2048 iterations and salt `mnemonic` concatenated with the UTF-8 passphrase. The output is a 512-bit seed.

BIP39 passphrases have an important property: every passphrase yields a valid seed. A mistyped passphrase does not produce a built-in error signal. Wallet recovery therefore depends on preserving both mnemonic and passphrase exactly.

### 46.6 BIP44 derivation path

BIP44 defines a common hierarchy:

```math
m/44'/coin\_type'/account'/change/address\_index.
```

The hardened levels are purpose, coin type, and account. The change and address-index levels are non-hardened. For Bitcoin mainnet, the registered coin type is 0. BIP44 is a wallet organization convention, not a requirement of the Bitcoin consensus protocol.

### 46.7 SegWit and address encoding

Native SegWit v0 addresses use Bech32 with a witness version and witness program. P2WPKH commits to a 20-byte HASH160 of a compressed public key. P2WSH commits to a SHA-256 script hash. Bech32 includes a checksum designed to detect common transcription errors.

Taproot v1 addresses use Bech32m and commit to a 32-byte x-only output key. Address prefixes and witness versions are network-specific and should be validated before creating a payment request.

### 46.8 BIP340 Schnorr signatures

BIP340 specifies Schnorr signatures over secp256k1 using 32-byte x-only public keys and 64-byte signatures. A signature consists of an x-coordinate $`r`$ and scalar $`s`$. Verification computes a challenge from a tagged hash and checks a curve equation.

The security argument relies on the discrete logarithm assumption in secp256k1 under the Schnorr signature model and careful handling of nonce generation. The BIP340 design uses tagged hashes for domain separation and deterministic nonce derivation with auxiliary randomness.

### 46.9 Taproot and BIP341

Taproot combines a key-path spend with an optional script tree. The output key is a tweaked version of an internal key:

```math
Q=P+H_{\mathrm{TapTweak}}(x(P)\Vert m)G,
```

where $`m`$ is the optional Merkle root. The precise tagged-hash encoding and parity rules are defined in BIP341.

A key-path spend reveals a Schnorr signature under the output key. A script-path spend reveals the selected script and a Merkle proof, while leaving unused branches hidden. Taproot therefore improves flexibility and privacy relative to revealing a full script policy, but it does not hide all transaction metadata or network graph information.

### 46.10 MuSig2

MuSig2 is a two-round n-of-n multisignature scheme compatible with BIP340 Schnorr signatures. It aggregates public keys and interactive signature shares. The result is a single ordinary Schnorr signature under the aggregate key.

MuSig2 is not a t-of-n threshold signature scheme. It requires all participating signers in the aggregated n-of-n set. Key aggregation order, tweaks, session context, nonce commitments, and partial-signature checks must follow BIP327 exactly.

Nonce reuse in MuSig2 can reveal signing keys. Implementations must treat secret nonces as one-time state, securely erase them after use, and prevent the same secret nonce from appearing in another signing session.

### 46.11 Lightning HTLCs

A Hashed Time-Locked Contract (HTLC) combines a hash condition with a timeout condition. A payment can be claimed by revealing a preimage $`x`$ such that

```math
H(x)=h,
```

before the expiry height or time. If the preimage is not revealed, the funds can be refunded after the timeout under the contract's script rules.

HTLCs enable chained conditional payments. A downstream recipient's disclosure of the preimage allows upstream participants to claim the corresponding payments. Their security depends on hash preimage resistance, correct timeout ordering, channel state, and the Lightning protocol's monitoring and penalty rules.

### 46.12 On-chain metadata and privacy limits

Cryptographic commitments hide message contents but not all metadata. Public ledgers reveal transaction timing, amounts or value ranges depending on the protocol, address reuse, fee behavior, and graph structure. Chain analytics can combine these observations with external information.

Fresh addresses and watch-only derivation improve operational separation, but they do not make a public blockchain transaction anonymous. A wallet integration should model xpub disclosure and address correlation as privacy risks.

### 46.13 Relation to PlanIt

PlanIt's supplied Bitcoin review describes public derivation from an xpub and P2WPKH receive addresses. This section expands the protocol background but does not claim that PlanIt implements BIP39, BIP44, Taproot, MuSig2, Lightning, or Ethereum's trie. Verify the actual wallet library, derivation path, network selection, and xpub custody before documenting any feature beyond the supplied source inventory.

## 47. Authenticated Data Structures, Transparency Logs, and Key Transparency

### 47.1 Authenticated data structures

An authenticated data structure lets a verifier check the integrity of a query result against a compact commitment. Merkle trees are one example. Other constructions include authenticated dictionaries, accumulators, vector commitments, and verifiable maps.

The proof should bind the query, result, data structure version, and commitment. A proof that verifies against an untrusted root does not establish that the root is authentic or current.

### 47.2 Merkle inclusion proofs

For a binary Merkle tree with $`N=2^d`$ leaves, an inclusion proof contains approximately $`d=\log_2 N`$ sibling hashes. Verification recomputes the path from the leaf to the trusted root.

For a tree with one million leaves, $`d\approx20`$, so an inclusion proof contains about 20 sibling hashes. With 32-byte SHA-256 hashes, the raw sibling material is about 640 bytes, excluding encoding and metadata.

### 47.3 Append-only transparency logs

A transparency log records events in an append-only structure and publishes signed tree heads. Inclusion proofs show that an entry is committed; consistency proofs show that a later tree is an append-only extension of an earlier tree.

A signed tree head should include tree size and root hash, and must be authenticated by a log signing key. A verifier should compare checkpoints from independent monitors or gossip peers to detect split views.

### 47.4 Split-view and equivocation attacks

A malicious log operator may present different valid-looking trees to different clients. Each tree can have a correctly signed root, yet the operator can equivocate about the global history.

Gossip, witnesses, monitor services, and cross-logging reduce the risk by comparing signed checkpoints. The system should define how disagreements are detected, reported, and resolved.

### 47.5 Key transparency

Key transparency systems aim to make public-key directories auditable and detect malicious key substitution. A user should be able to verify that the key associated with an identity is consistently published and that updates are visible in an append-only or otherwise auditable structure.

The privacy model is subtle: a transparency log may reveal the existence of an account, contact relationship, or key update. The system may need sparse Merkle trees, privacy-preserving proofs, batching, or careful query design.

### 47.6 Certificate Transparency and key transparency

Certificate Transparency focuses on publicly logged TLS certificates and monitoring misissuance. Key transparency addresses identity-to-key bindings in messaging or service directories. Both use authenticated data structures, but their privacy requirements and policy models differ.

### 47.7 Relation to PlanIt

PlanIt could use transparency-style audit records for administrative key changes or public service-key publication, but a public append-only log should not include guest PII, secret identifiers, or private event metadata. Any transparency feature needs a documented root-of-trust, signed checkpoints, monitoring, and privacy analysis.

## 48. Anonymous Credentials, Blind Signatures, Group Signatures, and Ring Signatures

### 48.1 Anonymous credentials

Anonymous credential systems allow a user to prove possession of certified attributes without necessarily revealing the complete identity or credential. A credential issuer signs attributes; the holder stores the credential and later produces a proof satisfying a verifier's policy.

A selective-disclosure proof may reveal that the holder is over a specified age without revealing the birth date, provided the credential format and proof system support that predicate. A zero-knowledge proof can hide non-disclosed attributes, subject to the cryptographic assumptions and implementation correctness.

### 48.2 Issuance, presentation, and revocation

An anonymous credential system has at least three protocols:

1. Issuance: an issuer authenticates or validates attributes and creates a credential.
2. Presentation: a holder proves possession and selected predicates to a verifier.
3. Revocation: a verifier determines whether the credential remains valid without unnecessarily identifying the holder.

Revocation is difficult because a public revocation list may reveal identifiers or allow correlation across presentations. Accumulator-based revocation and privacy-preserving status proofs can reduce leakage, but add complexity and update costs.

### 48.3 Blind signatures

A blind signature allows a requester to obtain a signature on a message without revealing the message to the signer, while the resulting signature is publicly verifiable. The requester blinds the message, obtains a signature on the blinded form, and unblinds it.

Blind signatures support privacy-preserving tokens and electronic cash constructions. They do not by themselves prevent double spending, replay, or unauthorized token issuance; a complete system needs serial-number handling, spending controls, and protocol-level accounting.

### 48.4 Group signatures

A group signature allows any authorized group member to sign on behalf of the group while hiding which member signed. Some constructions include an opening authority that can reveal the signer under a specified governance process.

The opening key is a high-value capability. Its custody, use policy, auditability, and collusion model must be part of the system threat model.

### 48.5 Ring signatures

A ring signature allows a signer to produce a signature that verifies relative to a set of public keys, without identifying which member of the set created it. Unlike group signatures, a classic ring signature may have no trusted group manager or opening authority.

Linkable ring signatures add a key image or linkability tag so that multiple signatures by the same signer within a defined context can be detected without revealing identity. This is used in some cryptocurrency privacy systems.

### 48.6 Privacy and accountability trade-offs

| Primitive | Hidden identity | Accountability mechanism | Common cost |
|---|---|---|---|
| Anonymous credential | Holder identity or undisclosed attributes | Issuer and revocation policy | Complex issuance and presentation |
| Blind signature | Message contents from signer | Issuance quota and token accounting | Blindness protocol and abuse controls |
| Group signature | Individual member | Opening authority | Trust in opener and group manager |
| Ring signature | Signer among ring | Often none, or linkability tag | Signature size and verification work |

### 48.7 Relation to PlanIt

A future privacy-preserving event credential could prove eligibility or ticket validity without disclosing a full identity to every staff device. That feature would need a concrete privacy requirement, issuer model, revocation design, and support workflow. Standard QR ticketing should not be described as anonymous merely because the QR code contains an opaque identifier.

## 49. Format-Preserving, Tweakable, Wide-Block Encryption, and Disk Encryption

### 49.1 Format-preserving encryption

Format-preserving encryption (FPE) encrypts values while preserving a defined format, such as a decimal identifier or constrained alphanumeric field. Standardized schemes include FF1 and FF3-1 from NIST SP 800-38G.

FPE is useful when legacy systems require a fixed alphabet or length. It can leak equality for a fixed key and tweak, and its security depends on the domain size. A 6-digit numeric field has only one million possible values, so no cipher can turn it into a 128-bit secret without changing the representation.

### 49.2 Tweakable block ciphers

A tweakable block cipher has an additional public input called a tweak:

```math
E_K(T,P).
```

The tweak selects a context-specific permutation without requiring a separate secret key for every context. It can bind sector number, record number, or data-unit position.

Tweak uniqueness requirements depend on the construction. The tweak is not a nonce substitute for every AEAD mode, and a tweakable encryption mode may provide confidentiality without integrity.

### 49.3 Wide-block encryption

A wide-block cipher transforms a data unit larger than the underlying block size and aims to avoid the visible block patterns of narrow-block modes. Examples include constructions based on Feistel networks or tweakable permutations.

Wide-block encryption can improve diffusion across a sector or structured data unit. It does not automatically authenticate the data or prevent malicious modification.

### 49.4 XTS disk encryption

XTS-AES is designed for storage devices and encrypts fixed-size data units using a sector-derived tweak. Its design uses two AES keys and a tweak value derived from the data-unit number. It supports ciphertext stealing for a final partial block under specified constraints.

XTS provides confidentiality for data units but does not provide authentication. An attacker with write access may modify ciphertext and cause controlled or uncontrolled plaintext changes. Integrity must be addressed separately where the threat model includes malicious storage modification.

### 49.5 Disk encryption threats

Full-disk encryption is effective against offline theft when the device is powered off and keys are unavailable. It does not protect data after the volume is unlocked and mounted. Malware with user privileges can often access files through the legitimate filesystem interface.

It also does not prevent rollback to an older sector image unless an authenticated monotonic mechanism is used. A storage attacker may exploit filesystem metadata, unencrypted boot partitions, hibernation files, or recovery keys.

### 49.6 Key management for storage encryption

A disk-encryption key should be protected by a hardware-backed unlock policy or a strong key derivation process. Recovery keys should have separate access control, logging, and emergency procedures. A recovery mechanism that stores the decryption key in the same theft domain as the encrypted disk weakens the intended protection.

### 49.7 Relation to PlanIt

PlanIt's supplied inventory concerns application-level field encryption, not full-disk encryption or FPE. Database-provider storage encryption is a separate control and should be verified with provider documentation. Do not treat a database disk-encryption checkbox as a substitute for the application-level AES-GCM record binding described in Section 26.

## 50. Lightweight Cryptography and White-Box Cryptography

### 50.1 Lightweight design constraints

Lightweight cryptography targets devices with constrained CPU, RAM, code size, energy, hardware gates, or communication bandwidth. The threat model may include physical capture, power analysis, fault injection, or a remote attacker, depending on the device and deployment.

A lightweight primitive is not a weakened primitive by definition. The goal is to provide a well-reviewed security level under a smaller implementation footprint.

### 50.2 Ascon and NIST SP 800-232

NIST SP 800-232, published in August 2025, standardizes Ascon-based lightweight cryptography for constrained devices. It specifies Ascon-AEAD128, Ascon-Hash256, Ascon-XOF128, and Ascon-CXOF128.

Ascon uses a 320-bit permutation state organized as five 64-bit words. Its round function combines nonlinear substitution and linear diffusion. The standardized variants use domain separation and padding rules defined by SP 800-232.

The standard is aimed at constrained environments where AES may not perform optimally. It does not imply that Ascon is universally preferable to AES-GCM or ChaCha20-Poly1305 on general-purpose servers.

### 50.3 Lightweight implementation requirements

An embedded implementation should document:

- Exact SP 800-232 algorithm variant and version.
- Nonce uniqueness and tag handling.
- Constant-time behavior where secrets are involved.
- RAM, ROM, code-size, and energy measurements.
- Compiler and target microarchitecture.
- Fault and side-channel assumptions.
- Secure boot and firmware update mechanism.
- Randomness source and health checks.

### 50.4 White-box cryptography

White-box cryptography attempts to implement a cryptographic primitive in an environment where the attacker can inspect and modify the implementation, often with the goal of hiding a key embedded in software. It may use encoded lookup tables, obfuscation, and transformed computations.

White-box designs face a difficult threat model because the attacker can copy the program, instrument execution, observe intermediate states, and make chosen queries. Obfuscation does not create the same security boundary as an HSM or a remote service that never releases the key.

### 50.5 White-box limits

A white-box implementation should not be assumed to provide strong non-extractability against a determined analyst. Published constructions have often been attacked through table analysis, differential computation analysis, algebraic simplification, and implementation-specific leakage.

Use white-box techniques only as a defense-in-depth obfuscation layer where the risk model accepts key extraction as possible. Never use them as the sole custody mechanism for a high-value signing or encryption key.

### 50.6 Relation to PlanIt

PlanIt is a server-side Node.js application, so lightweight algorithms are not automatically useful for its backend. Ascon may matter if the platform later ships cryptography to constrained access-control devices or embedded check-in hardware. White-box JavaScript obfuscation should not be treated as secret storage; server-side keys belong behind service authorization and a proper key-management boundary.

## 51. Quantum Error Correction, Migration Case Studies, and QKD Protocols

### 51.1 Logical and physical qubits

A logical qubit is encoded across multiple physical qubits so that a quantum error-correction code can detect and correct noise. A surface-code architecture commonly uses a two-dimensional array of physical qubits and repeated stabilizer measurements. The code distance $`d`$ determines the size of the logical patch and suppresses logical error as $`d`$ increases, assuming physical error remains below threshold and the noise model is appropriate.

The overhead is not a single constant. It depends on code family, lattice geometry, gate set, measurement schedule, routing, magic-state factories, connectivity, cycle time, and target failure probability.

### 51.2 Surface-code error scaling model

A commonly used illustrative approximation is

```math
p_L\approx A\left(\frac{p}{p_{th}}\right)^{(d+1)/2},
```

where $`p_L`$ is logical error per cycle or operation under a specified fit, $`p`$ is physical error rate, $`p_{th}`$ is a threshold estimate, $`A`$ is a fitted constant, and $`d`$ is code distance. The formula is not universal and should not be extrapolated outside the fit regime.

### 51.3 Worked overhead estimate

Assume, purely illustratively:

```math
p=10^{-3},\quad p_{th}=10^{-2},\quad A=0.1,\quad d=31.
```

Then

```math
p_L\approx0.1(0.1)^{16}=10^{-17}.
```

If a computation performs $`10^{12}`$ logical operations and the per-operation error is approximated by this value, a union-bound estimate gives

```math
P_{fail}\lesssim10^{12}\cdot10^{-17}=10^{-5}.
```

This estimate assumes independent or union-bound-compatible error events and an appropriate per-operation fit. It excludes correlated noise, leakage, decoding failures, magic-state errors, and architecture-level faults.

A rough surface-code patch estimate is often on the order of $`2d^2`$ physical qubits per logical data patch, with architecture-specific overhead. At $`d=31`$ this is about

```math
2\cdot31^2=1,922
```

physical qubits per patch. Encoding 2,330 logical qubits would therefore require approximately

```math
2,330\cdot1,922\approx4.48\times10^6
```

physical qubits before routing, ancillary states, factories, and other overhead. This is an illustrative scaling calculation, not a resource estimate for a concrete Shor implementation.

### 51.4 Quantum migration inventory

A migration inventory should distinguish:

- Confidentiality channels vulnerable to Shor's algorithm.
- Signatures vulnerable to Shor's algorithm.
- Symmetric keys subject to Grover's quadratic search speed-up.
- Hash functions subject to quantum collision or preimage algorithms.
- Long-lived trust anchors and firmware signing.
- Data captured now for decryption later.
- Protocols that can be made hybrid without changing application data formats.

### 51.5 Hybrid key establishment

A hybrid key-establishment protocol combines a classical component and a post-quantum component. A robust combiner should ensure that the resulting key remains secure if at least one component remains secure, under its specified combiner and protocol assumptions.

A naive concatenation is not automatically a secure hybrid. The combiner, transcript binding, downgrade resistance, failure handling, and algorithm negotiation must be defined by the protocol standard.

### 51.6 Migration case study: TLS edge termination

A typical service migration begins by inventorying the TLS terminators, supported groups, clients, and certificate lifecycle. The organization enables a supported hybrid key exchange at the edge, tests compatibility, records negotiated groups, and monitors downgrade and fallback behavior.

The backend may still use a classical connection from the edge to the origin. End-to-end confidentiality therefore depends on every link in the service path. A hybrid browser-to-CDN handshake does not establish hybrid protection between the CDN and database provider.

### 51.7 Migration case study: long-lived encrypted records

For records with a multi-year confidentiality requirement, the organization should identify data encrypted under classical key establishment, estimate retention and migration time, and determine whether the stored ciphertext can be re-encrypted under a new DEK. If the old channel's session key is not retained, changing the current TLS configuration does not protect previously captured ciphertext.

Application-level envelope encryption can support re-encryption because the organization controls the plaintext and key hierarchy. The migration should include old-key availability, backup retention, re-encryption throughput, integrity verification, and eventual cryptographic erasure.

### 51.8 Migration case study: public-key signatures and trust anchors

Long-lived signatures create a different problem. A future quantum attacker may forge a signature that appears to have been made before a certificate expired or before a signing key was revoked, depending on timestamping and validation rules. Trust-anchor migration should therefore include certificate authorities, software-signing keys, firmware updates, document timestamping, and archival verification.

A migration may use dual signatures during a transition period, where the legacy signature preserves compatibility and the PQ signature provides a quantum-resistant path. The verifier must bind both signatures to the same canonical object and define what happens if one fails.

### 51.9 QKD protocol details: BB84

BB84 uses two conjugate bases. Alice prepares photons in one of two bases and encodes a random bit. Bob randomly chooses a measurement basis. After transmission, they publicly reveal basis choices but not bit values, discard mismatched-basis positions, estimate an error rate on a sample, and apply error correction and privacy amplification.

The security intuition is that an eavesdropper cannot perfectly distinguish non-orthogonal quantum states without disturbance. A practical security proof must model source flaws, detectors, loss, authentication, finite-key effects, and the exact implementation.

### 51.10 QKD protocol details: E91 and entanglement-based protocols

E91 uses entangled pairs and measurements in different bases to test correlations and, in suitable configurations, Bell inequalities. The observed violation can bound the information available to an adversary under a device and measurement model.

Modern security analyses may use device-independent or measurement-device-independent approaches, but the experimental and finite-size requirements are demanding. The protocol still requires authenticated classical communication to prevent a man-in-the-middle attack during basis reconciliation and post-processing.

### 51.11 QKD post-processing

A QKD system generally performs:

1. Quantum state transmission or entangled-pair distribution.
2. Basis reconciliation.
3. Parameter estimation.
4. Error correction and verification.
5. Privacy amplification.
6. Authentication of classical messages.
7. Key delivery to an application or encryptor.

The final key length depends on the observed error rate, sample size, finite-key security parameter, and security proof. A positive observed quantum channel correlation does not automatically imply a usable secret key.

### 51.12 QKD limitations and comparison with PQC

| Attribute | QKD | Post-quantum cryptography |
|---|---|---|
| Security basis | Quantum information and physical device model | Computational hardness assumptions believed quantum-resistant |
| Channel requirement | Specialized quantum channel and equipment | Existing IP networks and software updates |
| Classical authentication | Required | Built into or combined with authenticated protocols |
| Distance and loss | Sensitive to physical channel and repeaters | Internet routing independent |
| Main deployment barrier | Specialized infrastructure and trusted hardware | Algorithm integration, size, performance, and migration |
| Main residual risk | Device implementation and side channels | Cryptanalytic advances and implementation flaws |

### 51.13 PQC deployment lessons

Public hybrid-deployment efforts show that migration requires coordination among browser clients, edge providers, libraries, protocol standards, and backend operators. The important lessons are to measure handshake sizes and latency, test middlebox compatibility, preserve downgrade resistance, inventory every terminating hop, and keep the implementation on a supported standard.

The NSA's CNSA Suite 2.0 materials provide a phased transition timeline for specified national-security-system contexts. That timeline should not be treated as a universal deadline for commercial software, but it demonstrates the value of a managed migration program and explicit algorithm inventories.

### 51.14 Relation to PlanIt

PlanIt should prioritize inventory and provider verification before application-level PQC code changes. The most likely near-term action is to verify hybrid TLS at every public and service-to-service termination point, then identify long-lived application ciphertext and signing dependencies. QKD has no demonstrated fit for the platform's current web architecture and should not be represented as a substitute for hybrid post-quantum TLS.

---

# Part XIII. PlanIt Extended Security Analysis

Part XIII converts the general material into a repository-oriented engineering plan. The source baseline is the supplied revision of `CRYPTO.md`, which contains a static inventory and findings register. The source code itself is not attached in this task. Consequently, file-specific conclusions below are grounded in that inventory, while exact code shapes, route semantics, runtime configuration, and line-level patch applicability remain **VERIFY**. The patch fragments are review templates, not claims that the surrounding code has been inspected in this turn.

## 52. Formal Threat Model for PlanIt Subsystems

### 52.1 Method and adversary classes

The threat model uses STRIDE categories and cryptographic adversary classes. STRIDE identifies threat categories; it does not replace a security game for a cryptographic primitive.

| STRIDE category | Security property violated | Example |
|---|---|---|
| Spoofing | Identity authenticity | Forged organizer or service identity |
| Tampering | Integrity | Modified check-in state, payment record, or message |
| Repudiation | Accountability | Denial of a privileged administrative operation |
| Information disclosure | Confidentiality | Exposed guest PII, tokens, message contents, or key material |
| Denial of service | Availability | Exhausted socket, database, or cryptographic endpoint |
| Elevation of privilege | Authorization | Guest obtains staff or organizer capability |

Cryptographic adversary classes used in this Part:

- $`\mathcal{A}_{net}`$: active network attacker who can observe, delay, replay, reorder, and modify traffic, but cannot break properly deployed TLS.
- $`\mathcal{A}_{db}`$: database reader or writer who can obtain or alter stored records but does not initially possess application keys.
- $`\mathcal{A}_{proc}`$: attacker executing code in a compromised application process, potentially reading process memory and invoking available keys.
- $`\mathcal{A}_{insider}`$: authenticated operator, employee, contractor, or tenant administrator who may misuse legitimate privileges.
- $`\mathcal{A}_{peer}`$: malicious authenticated service or socket peer that can send validly framed but adversarial messages.
- $`\mathcal{A}_{supply}`$: attacker who compromises a dependency, build system, deployment artifact, or runtime image.
- $`\mathcal{A}_{hndl}`$: harvest-now-decrypt-later adversary who stores traffic for future cryptanalysis.
- $`\mathcal{A}_{physical}`$: attacker with device or hardware access, where such access is in scope.

### 52.2 System-level assumptions

The baseline assumes TLS is correctly configured between external clients and the relevant TLS termination point. It does not assume that TLS protects data after termination. It assumes application cryptographic keys are generated with a cryptographically secure random source and are not present in source control. It does not assume that deployment secrets are stored in an HSM or KMS unless supported by deployment evidence.

The database-writer model assumes authenticated encryption tags are checked before plaintext is consumed. If a caller treats decryption failure as an empty value or otherwise continues processing, the effective model is weaker.

The application-process compromise model is intentionally strong. A process that can invoke a key may often decrypt data even if the key is non-exportable. A cryptographic boundary must therefore be paired with authorization and operation limits.

### 52.3 Check-in subsystem

**Assets:** guest identity and contact details, ticket tokens, check-in status, organizer permissions, offline queue state, event identifiers, and audit evidence.

**Trust boundaries:** browser to API, staff device to API, offline IndexedDB to eventual synchronization, API to database, and staff authentication to check-in authorization.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{net}`$ replays a ticket token | High-entropy ticket token, server-side hash or authenticated token, expiry | Replay prevention requires stateful redemption |
| Tampering | $`\mathcal{A}_{db}`$ changes guest or event binding | AEAD with event and ticket identity in AAD where fields are encrypted | Authorization and database constraints remain necessary |
| Repudiation | $`\mathcal{A}_{insider}`$ denies manual admission | Authenticated actor ID, append-only audit event, timestamp | Audit key and log retention must be protected |
| Disclosure | $`\mathcal{A}_{db}`$ reads guest records | Field encryption for sensitive fields and database access control | Search indexes may leak equality or frequency |
| DoS | $`\mathcal{A}_{peer}`$ submits high-volume validation requests | Rate limits, bounded parsing, cache controls | Distributed rate limiting and offline queue limits |
| Elevation | Guest submits staff check-in action | Server-side role and event-membership checks | UI hiding is not authorization |

Ticket authenticity and ticket redemption are separate properties. A cryptographically valid ticket may be replayed unless the server atomically records that it has been redeemed. Offline admission creates a synchronization problem: the same ticket may be admitted by two disconnected devices. A deterministic conflict policy and audit trail are needed.

**Assumptions:** the ticket secret has sufficient min-entropy; server authorization checks are performed on every privileged operation; offline queues are treated as untrusted until authenticated and reconciled.

### 52.4 Payments subsystem

**Assets:** payment PII, invoice-to-customer binding, payment status, payment provider credentials, encryption keys, transaction identifiers, and audit history.

**Trust boundaries:** browser to API, backend to payment provider, backend to database, payment event webhooks to state transitions, and key service to encryption implementation.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{net}`$ forges provider webhook | Provider signature verification over exact raw body | Timestamp and replay controls depend on provider contract |
| Tampering | $`\mathcal{A}_{db}`$ swaps encrypted fields between invoices | AES-GCM with invoice and field AAD | All relevant fields must be bound consistently |
| Repudiation | $`\mathcal{A}_{insider}`$ alters payment state | Signed or append-only audit events, least privilege | Audit integrity does not prove business correctness |
| Disclosure | $`\mathcal{A}_{db}`$ obtains PII ciphertext | AES-256-GCM with separately managed key | Key and database compromise together defeat confidentiality |
| DoS | $`\mathcal{A}_{peer}`$ floods payment processing | Rate limits, idempotency, bounded retry | Provider availability and queue controls remain external |
| Elevation | $`\mathcal{A}_{net}`$ replays an old valid webhook | Verify signature, timestamp window, event ID uniqueness | Idempotent state machine required |

**Cryptographic adversary classes:** $`\mathcal{A}_{net}`$ targets webhook authenticity and replay; $`\mathcal{A}_{db}`$ targets ciphertext relocation and offline disclosure; $`\mathcal{A}_{proc}`$ targets plaintext and keys; $`\mathcal{A}_{hndl}`$ targets TLS sessions for retained payment data.

**Assumptions:** webhook signature verification uses the exact provider-specified canonicalization; payment events are idempotent; AEAD keys are unique to purpose and rotated with old-key decryption support; logs do not contain PAN-like data, CVV, API secrets, or plaintext fields.

### 52.5 Chat subsystem

**Assets:** message contents, attachments, sender identities, event membership, message ordering, delivery receipts, and retention state.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{peer}`$ submits a forged sender identity | Authenticated session and server-side identity binding | A session token may be stolen |
| Tampering | $`\mathcal{A}_{db}`$ edits stored messages | AEAD for encrypted content; integrity-protected identifiers | Server-side encryption is not end-to-end encryption |
| Repudiation | $`\mathcal{A}_{insider}`$ disputes moderation action | Signed audit event with actor and object identifiers | Signing key custody and log immutability |
| Disclosure | $`\mathcal{A}_{db}`$ reads content or attachment metadata | Encryption at rest and TLS in transit | Server process can still access plaintext |
| DoS | $`\mathcal{A}_{peer}`$ sends oversized message frames | Size caps, rate limits, bounded decoding | Queue and attachment storage exhaustion |
| Elevation | Guest accesses organizer-only channel | Authorization at subscription and every message action | Stale socket authorization after role change |

If end-to-end encryption is not implemented, PlanIt should describe the chat as encrypted in transit and at rest only where verified, not as end-to-end encrypted. End-to-end encryption requires client-side key management, device enrollment, key verification, group membership changes, and recovery design.

### 52.6 Walkie-talkie socket subsystem

**Assets:** live voice streams, push-to-talk authorization, event room membership, socket identity, replay-sensitive signaling, and media transport metadata.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{peer}`$ joins a staff voice room | Authenticated socket handshake and role check | Token revocation and long-lived socket state |
| Tampering | $`\mathcal{A}_{net}`$ injects or reorders signaling messages | TLS/WSS, message schema and sequence validation | Media plane may use a separate transport |
| Repudiation | $`\mathcal{A}_{insider}`$ denies issuing a command | Authenticated control-event audit | Voice recording policy and privacy law are separate |
| Disclosure | $`\mathcal{A}_{net}`$ observes media metadata | Secure transport and access-controlled relay | TURN/SFU and provider configuration must be verified |
| DoS | $`\mathcal{A}_{peer}`$ opens many sockets or streams | Connection quotas, heartbeat limits, backpressure | Regional and provider capacity limits |
| Elevation | Guest reuses staff socket credentials | Audience, event, and role bound to session | Authorization must be revalidated after role changes |

WebSocket security is not determined solely by the `wss://` URL. The server must validate the HTTP upgrade origin, authenticate the connection, authorize every room join, limit message sizes, and define reauthentication or closure when credentials expire.

### 52.7 White-label portal subsystem

**Assets:** tenant branding, tenant-specific configuration, custom domains, organizer credentials, domain verification tokens, and tenant-isolation boundaries.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{net}`$ impersonates a tenant domain | TLS certificate validation and domain ownership challenge | DNS and certificate issuance controls |
| Tampering | $`\mathcal{A}_{db}`$ changes tenant configuration | Authenticated integrity for sensitive settings | Server-side tenant authorization remains primary |
| Repudiation | $`\mathcal{A}_{insider}`$ changes tenant branding or access policy | Audit event with actor, tenant, and change digest | Audit retention and administrator identity |
| Disclosure | $`\mathcal{A}_{db}`$ crosses tenant boundary | Per-tenant authorization and optional key separation | Shared indexes and caches can leak cross-tenant data |
| DoS | $`\mathcal{A}_{peer}`$ submits custom-domain or certificate flood | Rate limits and bounded certificate automation | Provider limits and DNS propagation delays |
| Elevation | Tenant admin references another tenant resource | Tenant ID bound to authorization decision and AAD | Client-supplied tenant IDs are untrusted |

The strongest cryptographic design cannot repair a missing tenant-scoping predicate in a database query. Tenant authorization must be enforced before data access, and ciphertext AAD should bind tenant identity where records are encrypted.

### 52.8 MCP routes subsystem

**Assets:** tool invocation authority, connected-account tokens, resource content, tenant context, server-side tools, and audit records.

| STRIDE | Adversary and attack path | Cryptographic or protocol control | Residual concern |
|---|---|---|---|
| Spoofing | $`\mathcal{A}_{net}`$ invokes a tool with a stolen bearer token | Strong authentication, audience and scope binding | Token theft and confused-deputy errors |
| Tampering | $`\mathcal{A}_{peer}`$ changes tool arguments | Schema validation and authenticated transport | Semantic validation still required |
| Repudiation | $`\mathcal{A}_{insider}`$ disputes a tool action | Signed or tamper-evident invocation log | Tool input may contain sensitive data |
| Disclosure | $`\mathcal{A}_{proc}`$ or $`\mathcal{A}_{peer}`$ extracts connected secrets | Secret references, least privilege, redaction | Tool can disclose data it is authorized to read |
| DoS | $`\mathcal{A}_{peer}`$ calls expensive tools repeatedly | Rate, time, response-size, and concurrency budgets | Downstream service cost and availability |
| Elevation | Tool call uses a broader backend identity than user | Delegated authorization and per-tool scopes | Confused deputy and prompt injection are not solved by TLS |

Cryptographic controls authenticate a caller and protect transport. They do not prove that a natural-language instruction is trustworthy or that a tool request is authorized. Treat retrieved content and tool arguments as untrusted input and enforce allowlisted actions on the server.

### 52.9 Cross-subsystem attack chains

The most consequential events often cross trust boundaries:

1. A stolen organizer token authenticates to a socket.
2. The socket joins a privileged room because authorization is checked only at connection time.
3. A message handler trusts a client-supplied event identifier.
4. The resulting action changes guest or payment state.
5. The audit record is missing or is written after the state change fails.

The control chain must break at more than one point: token scope and expiry, per-action authorization, tenant binding, idempotency, audit ordering, and anomaly monitoring.

### 52.10 Relation to PlanIt

The subsystem inventory above is an assessment structure, not a statement that every attack path exists. Confirm route names, authentication middleware, socket room handlers, MCP tool schemas, and actual persistence formats against the current repository before changing severity or closing a row.

## 53. Per-File Cryptographic Review Tables

### 53.1 Review method

Each file is reviewed for key ownership, input validation, cryptographic primitive selection, data binding, failure behavior, authorization boundary, logging, rotation support, and tests. The current task includes no source-code attachment beyond `CRYPTO.md`; therefore, the tables distinguish observations recorded in the supplied document from checks that require the live file.

### 53.2 `backend/keys.js`

| Review area | Supplied inventory observation | Required review or change | Evidence status |
|---|---|---|---|
| Master key | `PLANIT_LICENSE_KEY` described as 64 hexadecimal characters | Confirm byte decoding versus ASCII handling and validate at startup | Prior document observation; current code VERIFY |
| Derivation | HMAC-SHA-256 with `planit::<purpose>` label | Enforce unique purpose labels and explicit KDF version | Prior document observation |
| Integrity proofs | Three HMAC values, timing-safe compare, four-hour recheck | Check proof freshness, replay, failure path, and exact comparison lengths | Prior document observation; runtime VERIFY |
| Key separation | Purpose-derived keys | Ensure no raw master key is used directly for AES, JWT, or MAC | VERIFY |
| Rotation | Key root appears to feed multiple purposes | Add key-version and dependent-key migration plan | VERIFY |
| Logging | Not established by supplied text | Verify no key, proof, or derived secret is logged | VERIFY |

### 53.3 `middleware/auth.js`

| Review area | Required check | Expected secure behavior | Status |
|---|---|---|---|
| JWT algorithm | Explicitly pin `HS256` if that is the intended algorithm | Reject any other algorithm | Finding F-1 in prior register |
| Audience and issuer | Confirm claims are checked | Match expected service and token issuer | VERIFY |
| Expiry | Confirm `exp`, `nbf`, and clock tolerance behavior | Reject expired or premature tokens | VERIFY |
| Token purpose | Distinguish access, refresh, invite, and service tokens | Prevent cross-use across endpoints | VERIFY |
| Secret rotation | Confirm old/new verification overlap | Sign only with active secret; verify previous only during approved window | VERIFY |
| Error behavior | Ensure no token or secret is logged | Redacted generic authentication failure | VERIFY |
| Authorization | Confirm handler-level role and tenant checks | Authentication does not imply authorization | VERIFY |

### 53.4 `middleware/mesh.js`

| Review area | Required check | Expected secure behavior | Status |
|---|---|---|---|
| MAC construction | HMAC over timestamp and identity according to prior inventory | Canonical byte encoding with explicit version and purpose | Prior document observation; code VERIFY |
| Comparison | Timing-safe equality | Fixed-length decoded buffers | Prior document observation |
| Replay | Timestamp window alone or nonce cache | Enforce freshness and replay policy | VERIFY |
| Identity binding | Service identity, method, path, body digest | Bind all security-relevant request fields | VERIFY |
| Secret rotation | Verify old and new secret only during overlap | Retire old key after all peers migrate | VERIFY |
| Rate limiting | Bound invalid-signature attempts | Protect verifier and logs | VERIFY |

### 53.5 `middleware/realIp.js`

| Review area | Threat | Required check | Status |
|---|---|---|---|
| Proxy trust | Spoofed `X-Forwarded-For` | Accept forwarded address only from configured trusted proxy hops | VERIFY |
| Canonicalization | Equivalent IPv4 and IPv6 text forms | Normalize before hashing or policy decisions | VERIFY |
| Logging | Address leakage | Minimize retention and access; avoid logging secrets | VERIFY |
| Hashing | F-13 describes unkeyed SHA-256 of IP and date in analytics | Use date-scoped HMAC with separate key if pseudonymization is required | Finding F-13 |
| Rate limits | Client-controlled identity | Use trusted connection metadata and layered abuse controls | VERIFY |

A hash of an IP address is not anonymization when the input space is enumerable. For IPv4, an attacker can test at most $`2^{32}`$ candidate addresses per date value. A keyed HMAC makes offline enumeration infeasible without the key, but it remains pseudonymous personal data in many legal contexts.

### 53.6 `routes/rsvp.js`

| Review area | Threat | Required check | Status |
|---|---|---|---|
| Ticket validation | Token replay or guessing | Check entropy, expiry, event binding, and one-time redemption | VERIFY |
| PII storage | Database disclosure | Use approved envelope format for sensitive fields | VERIFY |
| Rate limiting | Guessing of short codes | Per-IP and per-event limits, adaptive controls | VERIFY |
| Input canonicalization | Duplicate or ambiguous identifiers | Canonical schema and strict length limits | VERIFY |
| Authorization | Cross-event RSVP manipulation | Derive event scope from trusted route context | VERIFY |
| Audit | Disputed RSVP changes | Record actor, event, ticket ID, and state transition | VERIFY |

### 53.7 `routes/events.js`

| Review area | Threat | Required check | Status |
|---|---|---|---|
| JWT use | F-1 and token lifetime concerns | Pin algorithm and validate expected claims | Finding F-1 |
| Password and recovery | F-2, F-3, F-9, F-14 | Strong input policy, adequate recovery entropy, bcrypt handling | Findings F-2, F-3, F-9, F-14 |
| Event authorization | IDOR or tenant crossing | Enforce organizer membership and tenant scope per request | VERIFY |
| Ticket and invite codes | Online guessing | Uniform random generation and rate limiting | Prior inventory observation; verify live code |
| Sensitive logging | Information disclosure | Redact password, token, payment, and PII fields | VERIFY |
| Session invalidation | Stolen token persists until expiry | Revocation or session-version strategy for compromise | VERIFY |

### 53.8 `models/Invite.js`

| Review area | Threat | Required check | Status |
|---|---|---|---|
| Token representation | Database dump enables bearer-token use | Store hash for high-entropy bearer tokens where feasible | VERIFY |
| Expiry | Stale invitations remain usable | Enforce expiry server-side at redemption | VERIFY |
| Audience binding | Invite used for another event or tenant | Bind event, tenant, and intended role | VERIFY |
| One-time semantics | Replay or duplicate redemption | Atomic consume operation and uniqueness constraint | VERIFY |
| Email disclosure | Token in logs or analytics | Redact link and token parameters | VERIFY |
| Signing or MAC | Unauthenticated token claims | Use a versioned MAC or opaque random token with server-side state | VERIFY |

### 53.9 Payments service

The supplied document identifies `services/payments/fieldCrypto.js` as the AES-256-GCM payment-field envelope implementation and reports a versioned `v1.<iv>.<tag>.<ct>` representation with record-bound AAD.

| Review area | Required check | Expected secure behavior | Status |
|---|---|---|---|
| Key parsing | Exact key length and encoding | Decode 32 bytes, reject malformed key | Prior document says fail closed; verify implementation |
| Nonce | 96-bit random nonce | No nonce reuse under a key; invocation accounting | Prior document observation |
| AAD | Record identity | Bind tenant, invoice, field, schema version | Record binding stated; full field set VERIFY |
| Tag | 128-bit authentication tag | Reject any tag failure before returning plaintext | VERIFY |
| Failure semantics | Empty-string failure behavior described | Return typed error or `null` distinct from valid empty string | Prior finding / review |
| Rotation | Previous-key support described | Key ID, dual read, new write, re-encryption backlog | Prior document observation; test VERIFY |
| HMAC helper | Same raw key described for HMAC | Derive a separately labelled MAC subkey | Finding F-11 |

### 53.10 Cross-file consistency checks

A per-file review is incomplete without checking interactions:

- The JWT signer and verifier must agree on algorithm, issuer, audience, and key version.
- Socket authentication must not trust a user identity that was authenticated only at connection creation if permissions can change during the socket lifetime.
- `realIp.js` must not cause rate limits to trust attacker-supplied forwarding headers.
- RSVP and event routes must use a consistent event and tenant binding in authorization and AEAD AAD.
- Invite redemption must be atomic if one-time semantics are claimed.
- Payment field encryption and audit logging must fail closed in production.

### 53.11 Relation to PlanIt

This table supplies the minimum file review checklist for the named modules. Marking a row complete requires a direct source reference, a test, or runtime evidence. The prior revision's findings are useful leads but should be revalidated against the current `main` branch before any finding is declared fixed.

## 54. Key Rotation Runbooks and Quantitative Downtime Analysis

### 54.1 Common rotation state machine

Every rotation should have explicit states:

```math
\text{Prepared}\to\text{Dual Read}\to\text{Write New}\to\text{Migrate}\to\text{Verify}\to\text{Retire Old}.
```

A compromised key is different: the old key may need immediate disablement, session invalidation, and incident response instead of a long overlap. The normal no-downtime runbook assumes the old key is still trustworthy during migration.

### 54.2 Preconditions for every runbook

1. Identify the key's purpose, consumers, data formats, and dependent keys.
2. Confirm a recent restorable backup and record its retention period.
3. Generate the new key using an approved CSPRNG or KMS operation.
4. Record a non-secret key identifier and rotation change ticket.
5. Deploy code that can identify and read both old and new versions.
6. Confirm new writes use only the new key.
7. Measure migration throughput in staging.
8. Define rollback, stop, and incident conditions.
9. Verify integrity after migration and preserve required audit evidence.

### 54.3 `PAYMENTS_ENC_KEY` runbook

**Purpose:** encryption of payment-related application fields through the payment-field AEAD envelope described in Section 26.1.

**Normal rotation:**

1. Introduce `PAYMENTS_ENC_KEY_V2` or a stable KMS key ID while keeping the old key available for reads.
2. Deploy a reader that parses the envelope version and selects the correct key.
3. Switch all new writes to the new key and new key ID.
4. Start a bounded background re-encryption worker.
5. Read one record under the old key, authenticate using its original AAD, encrypt with a fresh nonce under the new key, and compare the resulting plaintext hash or an independent integrity check.
6. Update with an optimistic concurrency condition so concurrent changes are not overwritten.
7. Track remaining old-key records and failure counts.
8. Once the old-key record count is zero, verify backups and replicas, then retire the old key according to retention policy.

**Downtime:** with dual-read code deployed before the write switch, expected application downtime is zero. A rolling deployment may still have a compatibility issue if old instances cannot read new envelopes. Therefore, deploy dual-read support first, wait until every instance is upgraded, and only then enable new writes.

**Re-encryption calculation:** for $`N=2,000,000`$ records, measured throughput $`\rho=1,000`$ records per second, and utilization $`\eta=0.4`$:

```math
T=\frac{2,000,000}{1,000\cdot0.4}=5,000\text{ s}=83.3\text{ min}.
```

If each record requires an average 1.5 KB read and 1.5 KB write, approximate database traffic is 6 GB, before indexes, replication, retries, and protocol overhead. This is a planning estimate; benchmark the actual document and index sizes.

**Stop conditions:** authentication-tag failures exceed the established baseline; migration writes conflict repeatedly; a plaintext mismatch is detected; KMS throttling threatens production latency; or backup restore cannot recover the previous key.

### 54.4 `AUDIT_ENCRYPTION_KEY` runbook

**Purpose:** audit-log and analytics encryption described in Section 26.2. The prior document reports a base64 fallback if the key is absent or malformed. That behavior must be removed in production before rotation.

**Preparation:** add a versioned envelope with explicit `algorithm`, `key_id`, nonce, tag, and ciphertext. Preserve a reader for the legacy record formats. Distinguish records that were encrypted from records that were only base64 encoded; base64 is not encryption.

**Migration:**

1. Deploy fail-closed startup validation for production.
2. Deploy readers for legacy and new authenticated envelopes.
3. Create the new key and write new audit events using it.
4. Backfill historical encrypted records under a separate maintenance job.
5. Do not claim that legacy base64 values are confidential; assess their sensitivity as if plaintext had been exposed.
6. Verify record count, decrypt success, integrity, and retention policy.
7. Retire the old key only after legal retention and backup requirements are satisfied.

If $`N_a`$ audit records are retained and each record is processed at $`\rho_a`$ records per second, the nominal migration duration is

```math
T_a=N_a/\rho_a.
```

Audit logs are often append-heavy. The migration worker should use stable pagination, bounded batches, and a low-priority queue to avoid competing with new writes.

**Downtime:** fail-closed behavior should be introduced before rotation. Once all instances support dual-read and new-write behavior, routine rotation should not require downtime. If the key is missing at startup, the production service should fail readiness rather than write unencrypted data.

### 54.5 `PLANIT_LICENSE_KEY` runbook

**Purpose:** root input to the HMAC purpose-key hierarchy described in Section 26.3. The previous document states that labels include JWT signing, socket authentication, database field encryption, and response signing.

This is a high-impact root rotation because changing the root changes every derived key. It must not be treated as a single environment-variable update.

**Inventory before rotation:** enumerate all purpose labels, their consumers, token lifetimes, ciphertext formats, peer services, and stored proofs. Identify whether each derived key protects stored data, stateless tokens, or live request authentication.

**Staged rotation:**

1. Introduce a root-key version identifier and a second root secret in the secure deployment store.
2. Update key derivation to accept an explicit version and purpose string.
3. Deploy readers and verifiers that can recognize old and new key versions.
4. For each stored encrypted format, enable old-key decryption and new-key encryption.
5. For JWTs, sign new tokens under the new derived key and verify old tokens only during the planned overlap.
6. For mesh and response signatures, deploy dual verification to all peers before switching signers.
7. Recompute deployment integrity proofs under the new root and verify them on every instance.
8. Re-encrypt stored data whose DEK is directly derived from the root. If the root only wraps an independent DEK, rewrap the DEK instead of re-encrypting every field.
9. Retire the old root only after all dependent artifacts and tokens have been migrated or expired.

**Dependency model:** let $`D`$ be the number of derived purposes, $`S`$ the number of services using them, and $`F`$ the number of stored formats dependent on the root. Completion requires evidence for all $`D`$ derivations, all $`S`$ consumers, and all $`F`$ stored formats. A partially migrated dependency graph is not a completed root rotation.

### 54.6 JWT signing-secret rotation

The normal rotation objective is to prevent indefinite validity under an old signing secret while allowing active users to remain authenticated.

1. Add a key identifier (`kid`) to newly issued JWT headers.
2. Deploy verifiers that can resolve the old and new keys by an allowlisted `kid`.
3. Switch signing to the new key.
4. Continue verifying old tokens only until the maximum accepted old-token lifetime plus clock skew.
5. Revoke sessions earlier if the old key is suspected compromised.
6. Remove the old verification key and confirm no service still accepts old tokens.

If maximum token lifetime is $`L`$, clock skew allowance is $`\delta`$, and deployment propagation is $`D`$, the earliest routine retirement time after the final old-key issuance is

```math
T_{retire}\ge L+\delta+D.
```

For a maximum lifetime of 7 days, 5 minutes of clock skew, and 30 minutes of deployment propagation, the operational overlap must be at least 7 days, 35 minutes, measured from the last old-key token issuance. If the old key is compromised, do not wait for this overlap; revoke or invalidate affected sessions and rotate immediately.

### 54.7 Availability and downtime model

For a rolling deployment with $`M`$ instances, assume each instance can serve traffic while its replacement is deployed and that both key versions are readable. Expected cryptographic downtime is zero, but total service availability still depends on deploy orchestration and healthy capacity.

Without dual-read compatibility, an old instance may fail to decrypt a new record or a new instance may fail to decrypt an old record. This can create a mixed-version outage even when all key material is correct.

A rough capacity condition for an $`M`$-instance service is

```math
(M-1)C_{instance}\ge C_{required},
```

where $`C_{instance}`$ is per-instance capacity and $`C_{required}`$ is peak required capacity. This simple model ignores uneven load and failover constraints, but it makes clear that zero-downtime rotation also needs deployment headroom.

### 54.8 Re-encryption integrity verification

Do not define migration completion only as "the job exited successfully." Use independent counts and integrity checks:

- Old-key record count reaches zero for the active database.
- Every migrated record decrypts under the new key.
- The plaintext content or a keyed verification digest matches the pre-migration value.
- The new envelope's AAD binds the same record and tenant identity.
- Failed records are quarantined and investigated, not silently skipped.
- Backups and replicas are included in the key-retirement decision.

### 54.9 Rollback strategy

A routine migration can roll back by retaining old-key read capability while new writes are paused or redirected, but only if the old key remains uncompromised. If the new format cannot be read by the deployed application, restore the previous version only after confirming that no new-format records were created or that the old version has a compatible reader.

For a compromised key, rollback to the old key is not acceptable. The recovery path is forward-only: isolate, rotate, re-encrypt, invalidate credentials, and monitor.

### 54.10 Relation to PlanIt

The four named secrets have different blast radii and must have separate runbooks. `PLANIT_LICENSE_KEY` is the most consequential because it feeds a purpose hierarchy; `PAYMENTS_ENC_KEY` and `AUDIT_ENCRYPTION_KEY` require data migration; JWT secrets require token overlap and invalidation logic. The actual environment variable names, fallback behavior, and KMS deployment must be checked against the live configuration.

## 55. Cryptographic Test Plan

### 55.1 Test objectives

The test plan covers known-answer correctness, interoperability, misuse resistance, parser robustness, key rotation, failure behavior, and operational observability. A cryptographic test can show that an implementation matches a vector or rejects a malformed input; it cannot prove that the primitive is mathematically secure.

### 55.2 Known-answer tests

Known-answer tests (KATs) compare implementation outputs to published vectors. Use vectors from the applicable standard or authoritative library test suite.

| Component | KAT coverage | Expected failure tests |
|---|---|---|
| AES-256-GCM | Encrypt/decrypt vectors, empty plaintext, AAD, nonempty IV cases supported by format | Wrong key, wrong nonce, modified tag, modified AAD |
| HMAC-SHA-256 | Published RFC 4231 vectors | Wrong key, altered message, truncated tag policy |
| SHA-256 | FIPS 180-4 vectors, empty input and multiblock input | Streaming boundary errors, length encoding |
| HKDF | RFC 5869 test cases | Empty or malformed parameters according to API contract |
| bcrypt | Library-compatible test vectors and cost metadata | 72-byte boundary, invalid stored hash, cost migration |
| JWT HS256 | RFC 7515 / library interoperability | `alg=none`, wrong algorithm, wrong issuer, expiry, audience |
| BIP32 | Published BIP32 test vectors | Hardened/public derivation boundary and invalid child |
| Ticket token | Entropy length and encoding tests | Expiry, replay, event mismatch, invalid base64url |

### 55.3 Property-based tests

Property-based tests generate many inputs and assert invariants. The generator should include empty values, boundary lengths, Unicode, invalid encodings, and malformed structured data.

Useful properties include:

```math
\mathrm{Dec}_K(\mathrm{Enc}_K(N,A,P),N,A)=P
```

for valid AEAD inputs, and

```math
A'\ne A\;\lor\;C'\ne C\;\lor\;T'\ne T
\quad\Longrightarrow\quad
\mathrm{Dec}_K(N,A',C',T')=\bot
```

except with the negligible authentication-forgery probability permitted by the scheme's security bound.

Property tests should also confirm that tenant, record, field, and schema identifiers are preserved in AAD and that changing one of them prevents successful decryption.

### 55.4 Fuzzing targets

| Target | Fuzz input | Invariant |
|---|---|---|
| Envelope parser | Random strings, missing fields, extra separators, invalid base64url | Reject safely, bounded time and memory |
| JWT parser | Malformed headers, nested JSON, duplicate claims | No algorithm confusion or unbounded parsing |
| Mesh signature parser | Truncated MAC, invalid timestamps, unknown version | Reject without timing-sensitive detail |
| RSVP token parser | Unicode, invalid alphabets, oversized tokens | No crash or uncontrolled lookup |
| Invite redemption | Concurrent duplicate redemption | At most one successful consume |
| Payment webhook | Reordered JSON, invalid signatures, duplicate event IDs | No state change before authentication |
| Socket message parser | Binary frames, oversized messages, invalid JSON | Bounded parsing and backpressure |
| MCP route schema | Unexpected fields, deeply nested objects, large payloads | Reject out-of-schema invocation |

### 55.5 Envelope-format unit tests

For each envelope version, test:

1. Valid round-trip with known key and fixed test nonce.
2. Correct decoding of every field.
3. Wrong key rejection.
4. Wrong nonce rejection.
5. Wrong tag rejection.
6. Wrong AAD rejection.
7. Truncated or oversized field rejection.
8. Unknown version rejection.
9. Missing key rejection in production mode.
10. Legacy-format migration and re-encryption.
11. Concurrent update conflict handling.
12. No plaintext returned on any authentication failure.

Test code may use fixed nonces for repeatable KATs. Production code must not reuse those test nonces.

### 55.6 Nonce uniqueness tests

A runtime nonce registry is not always feasible for high-throughput systems, but test instrumentation can detect accidental deterministic nonce generation or test fixtures reused under one key.

For random 96-bit nonces, an empirical test cannot prove collision impossibility. It can detect a gross bug such as a constant nonce, truncated random value, incorrect buffer slicing, or a PRNG that repeats after process restart.

A deterministic per-key nonce construction can be safe only when the construction and concurrency model guarantee uniqueness. Counter allocation must be atomic and must survive process restarts, replicas, snapshots, and failover.

### 55.7 Timing and side-channel tests

Timing tests can detect some regressions but do not prove constant-time behavior. Run repeated measurements with controlled inputs that differ only in secret positions, account for noise, and use statistical tests appropriate to the platform. Inspect native machine code for cryptographic primitives where source-level assurance is insufficient.

For application code, test that fixed-length tag comparison uses the approved timing-safe library function and that failure responses do not leak secret-dependent detail.

### 55.8 Rotation integration tests

| Test | Setup | Required result |
|---|---|---|
| Dual-read | Database contains old and new envelope versions | Both decrypt correctly |
| Write-new | Active key ID changed | Every new write uses active key |
| Previous key removed | No old records remain | Old key can be disabled without read failure |
| Mixed deployment | Old and new application instances coexist | Compatibility policy prevents corrupted writes |
| Missing key | Production key removed in isolated test | Readiness fails; no plaintext fallback |
| Bad AAD | Record ID or tenant ID altered | Decryption fails |
| Interrupted migration | Worker terminated mid-batch | Resume without duplicate or partial corruption |
| Backup restore | Restore snapshot with required key versions | Historical data decrypts within recovery objective |

### 55.9 Test coverage by PlanIt finding

| Finding | Required automated test |
|---|---|
| F-1 | JWT algorithm pinning and rejection matrix |
| F-2 | Password length, common-password screening, login throttling |
| F-3 | Recovery-code entropy and one-time redemption |
| F-4 | Versioned GitHub/TOTP encryption and rotation |
| F-5 | TLS handshake capture and negotiated-group verification |
| F-6 | Retention job and backup lifecycle evidence test |
| F-7 | PII classification and retention enforcement test |
| F-8 | Hash migration compatibility tests for existing identifiers |
| F-9 | bcrypt cost benchmark and latency budget |
| F-10 | Dependency lockfile audit and patched-version test |
| F-11 | HMAC/AES key-separation test and key-purpose inventory |
| F-12 | Missing or malformed audit key causes production startup failure |
| F-13 | Keyed IP pseudonymization and date-scope test |
| F-14 | UTF-8 byte-length boundary test at 72 bytes |
| F-15 | Timestamp/nonce replay rejection and idempotent request test |

### 55.10 Relation to PlanIt

The tests should run in CI against the actual modules and a dedicated test key set. Keep production secrets out of CI logs and fixtures. Any result that depends on provider TLS, KMS, backups, or retention must have a separate deployment test or evidence record; a unit test cannot validate an external provider setting.

## 56. Recommended Code Patches for Findings F-1 to F-15

### 56.1 Patch status and application rule

The following diffs are **schematic recommendations** based on the finding descriptions in the supplied document. The actual current source files were not attached, so line context, imports, function names, and current library API usage must be checked before applying. Do not apply a fragment blindly to production.

### 56.2 F-1: Pin JWT algorithm

Target: `middleware/auth.js` and any equivalent JWT verifier in `routes/events.js`.

```diff
diff --git a/backend/middleware/auth.js b/backend/middleware/auth.js
--- a/backend/middleware/auth.js
+++ b/backend/middleware/auth.js
@@
-const payload = jwt.verify(token, secret);
+const payload = jwt.verify(token, secret, {
+  algorithms: ['HS256'],
+  // Add issuer and audience after confirming the deployed token contract.
+});
```

The expected algorithm must match the actual signer. Also validate issuer, audience, expiry, and token purpose. Do not add an audience value without aligning every token issuer and consumer.

### 56.3 F-2: Strengthen password policy

Target: password validators in `routes/events.js` or the account-creation service.

```diff
@@
-const MIN_PASSWORD_LENGTH = 4;
+const MIN_PASSWORD_LENGTH = 10;
+const MAX_PASSWORD_BYTES = 1024;
@@
-if (password.length < MIN_PASSWORD_LENGTH) {
+if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
+  throw new ValidationError('Password is too long');
+}
+if ([...password].length < MIN_PASSWORD_LENGTH) {
   throw new ValidationError('Password does not meet the minimum length');
 }
```

The value 10 is a proposed application policy, not a claim that a single length is mandated by every standard. Use a breached-password blocklist, allow passphrases, avoid arbitrary composition rules, and ensure the validator and bcrypt byte handling agree.

### 56.4 F-3: Increase recovery-code entropy

Target: recovery-code issuance in `eventCreation.js` or the corresponding account service.

```diff
@@
-const code = randomBytes(10).toString('hex');
+const code = randomBytes(16).toString('hex');
```

This changes new codes to 128 random bits represented by 32 hexadecimal characters. Keep a version or format marker so old 80-bit codes can be recognized during a bounded migration. Hash codes at rest, enforce one-time use, and rate-limit verification.

### 56.5 F-4: Version GitHub and TOTP key derivation

Target: `services/githubService.js` and `models/Employee.js`.

```diff
@@
-const key = createHash('sha256').update(secrets.db).digest();
+const key = deriveKey(secrets.master, 'github-token-encryption-v3');
@@
-return `v2:${iv}:${tag}:${ciphertext}`;
+return `v3:${keyId}:${iv}:${tag}:${ciphertext}`;
```

Keep a v2 reader during migration. Use a dedicated purpose label for TOTP seeds, not the GitHub token label. Confirm that the derived key is exactly 32 bytes and that the envelope parser authenticates the full context.

### 56.6 F-5: Verify hybrid post-quantum TLS

Target: deployment configuration and provider evidence, not a speculative application-code patch.

```diff
# Illustrative operational record, not an application configuration syntax.
- tls_key_exchange: VERIFY
+ tls_key_exchange: VERIFY_PENDING_PROVIDER_HANDSHAKE_CAPTURE
+ tls_observed_at: VERIFY
+ tls_provider: VERIFY
+ negotiated_group: VERIFY
```

Close the finding only after collecting an actual handshake from supported clients and confirming every relevant TLS termination hop. Do not infer hybrid TLS from an advertising page or a provider roadmap.

### 56.7 F-6: Document backup, log, and analytics retention

Target: retention configuration, infrastructure policies, and operational documentation.

```diff
@@ retention-policy.yaml
+backup_retention_days: VERIFY
+database_snapshot_retention_days: VERIFY
+audit_log_retention_days: VERIFY
+analytics_retention_days: VERIFY
+deletion_verification_owner: VERIFY
```

Set values from legal, contractual, and operational requirements. The example does not assert that every data class should be retained for seven days.

### 56.8 F-7: Document payment PII and biometric retention

Target: payment data model, retention policy, and any face-ticket feature.

```diff
@@ data-classification.yaml
+payment_pii:
+  purpose: VERIFY
+  retention_period: VERIFY
+  deletion_job: VERIFY
+  backup_expiry: VERIFY
+biometric_or_face_ticket_data:
+  enabled: VERIFY
+  retention_period: VERIFY
+  lawful_basis_and_notice: VERIFY
+  deletion_verification: VERIFY
```

If biometric data is not collected, record that fact with evidence rather than leaving the scope ambiguous.

### 56.9 F-8: Replace SHA-1 in non-security paths

Target: `coverGenerator.js` and `rsvpPageMigration.js` as named in the supplied document.

```diff
@@
-const digest = createHash('sha1').update(input).digest('hex');
+const digest = createHash('sha256').update(input).digest('hex');
```

Before switching, determine whether the digest is a persisted identifier or external cache key. If compatibility matters, introduce a versioned identifier or dual lookup. The finding states that the uses are non-security paths, so the migration should not silently orphan existing records.

### 56.10 F-9: Benchmark bcrypt cost increase

Target: password-hash creation and verification.

```diff
@@
-const BCRYPT_COST = 10;
+const BCRYPT_COST = 12;
```

A two-step increase in bcrypt's cost parameter corresponds to approximately four times the key-setup work under the conventional cost model. Benchmark on production-class hardware and set concurrency limits to avoid authentication denial of service. Rehash successfully authenticated passwords opportunistically.

### 56.11 F-10: Resolve dependency advisories safely

Target: `package-lock.json` and the dependency update process.

```diff
-# Blind force-upgrade of all transitive packages
+1. Identify the vulnerable package and affected version range.
+2. Update the narrowest safe dependency set.
+3. Regenerate the lockfile with the repository's package manager.
+4. Run unit, integration, build, and cryptographic tests.
+5. Review breaking changes before deployment.
```

The patch is process guidance because the actual advisory identifiers and lockfile versions are not supplied here. Never claim the issue is fixed solely because an audit command returns fewer warnings.

### 56.12 F-11: Derive a distinct HMAC subkey

Target: `services/payments/fieldCrypto.js`.

```diff
@@
-const mac = createHmac('sha256', encryptionKey);
+const hmacKey = deriveKey(encryptionKey, 'payments-field-hmac-v1');
+const mac = createHmac('sha256', hmacKey);
```

If the helper is not an HMAC over a separate protocol message, check whether it is redundant with the AEAD tag. Do not add an extra MAC without a defined integrity requirement and serialization. The essential rule is that independently keyed purposes use distinct keys.

### 56.13 F-12: Fail closed when audit key is missing

Target: `models/AuditLog.js` and `models/PlatformAnalytics.js`.

```diff
@@
-if (!encryptionKey) {
-  logger.warn('Encryption key missing; storing base64 payload');
-  return Buffer.from(plaintext).toString('base64');
-}
+if (process.env.NODE_ENV === 'production' && !encryptionKey) {
+  throw new Error('AUDIT_ENCRYPTION_KEY is required in production');
+}
+if (!encryptionKey) {
+  throw new Error('Audit encryption is unavailable');
+}
```

A non-production test mode may inject a dedicated test key. Never use base64 as a confidentiality fallback.

### 56.14 F-13: Key the IP pseudonym

Target: analytics IP hashing code and a dedicated key-purpose entry in `backend/keys.js`.

```diff
@@
-const ipHash = createHash('sha256')
-  .update(`${ip}:${date}`).digest('hex');
+const ipKey = deriveKey(masterKey, 'analytics-ip-pseudonym-v1');
+const ipHash = createHmac('sha256', ipKey)
+  .update(`${canonicalIp}\n${date}`, 'utf8')
+  .digest('hex');
```

Canonicalize IPv4 and IPv6 addresses before hashing. A daily key or date-scoped input reduces linkability across days but still produces pseudonymous data and should follow the privacy-retention policy.

### 56.15 F-14: Handle bcrypt's 72-byte input boundary

Target: password validators and password-hash migration.

```diff
@@
-if (password.length > 200) {
+if (Buffer.byteLength(password, 'utf8') > 72) {
   throw new ValidationError('Password is too long');
 }
```

A hard byte cap is the simplest compatibility-preserving option for new registrations. If the product chooses a pre-hash scheme to support longer passwords, define it as a versioned password-hash format with domain separation, a per-user salt, and an independently stored pepper where justified. Existing hashes cannot be safely migrated without the user's plaintext password; use a successful-login upgrade or forced reset.

### 56.16 F-15: Add replay protection to response signatures

Target: `middleware/responseSigning.js` and its verifier.

```diff
@@
-const signingInput = `${path}:${body}`;
+const timestamp = String(Math.floor(Date.now() / 1000));
+const nonce = randomBytes(16).toString('base64url');
+const bodyDigest = createHash('sha256').update(bodyBytes).digest('hex');
+const signingInput = [
+  'planit-response-v2', method, path, timestamp, nonce, bodyDigest,
+].join('\n');
```

The verifier must reject timestamps outside an agreed window and maintain a bounded replay cache keyed by authenticated identity and nonce. Timestamp-only signatures are insufficient if the same signed response can be replayed repeatedly within the window. The body must be serialized canonically before hashing.

### 56.17 Patch sequencing

| Order | Findings | Reason |
|---|---|---|
| 1 | F-12 | Remove plaintext-equivalent fallback before other audit-key work |
| 2 | F-1, F-2, F-3, F-14 | Authentication and credential correctness |
| 3 | F-11, F-13, F-15 | Key separation, pseudonymization, and replay handling |
| 4 | F-4, F-9 | Format migration and password-hash cost |
| 5 | F-5, F-6, F-7 | Provider and retention evidence |
| 6 | F-8, F-10 | Compatibility-aware cleanup and dependency remediation |

An incident response may reorder this sequence. A known-compromised key or actively exploitable dependency takes precedence over ordinary hygiene work.

### 56.18 Acceptance criteria

A finding is closed only when the fix is merged, a regression test exists, production configuration is verified where relevant, and any required migration has reached its completion criterion. A code diff without tests is incomplete; a passing unit test without deployment evidence is incomplete for provider and retention findings.

### 56.19 Relation to PlanIt

The patch set translates the supplied F-1 to F-15 register into implementation guidance while preserving uncertainty about unprovided source lines. Reconcile each diff with the live `main` branch, check current dependency versions, and update the findings register with a commit reference, test result, deployment evidence, and closure date.

# Appendices

## Appendix A. Notation

| Symbol | Meaning |
|---|---|
| $`\lambda`$ | Security parameter (bits) |
| $`\lbrace 0,1\rbrace ^{n}`$ | Bit strings of length $`n`$ |
| $`x\Vert y`$ | Concatenation |
| $`\oplus`$ | Bitwise exclusive-or |
| $`x\xleftarrow{R}S`$ | $`x`$ sampled uniformly at random from $`S`$ |
| $`E_K,\ E_K^{-1}`$ | Block cipher and its inverse under key $`K`$ |
| $`H`$ | Cryptographic hash function |
| $`\mathrm{HMAC}_K(m)`$ | HMAC (instantiated with SHA-256 unless stated) |
| $`\mathbb{Z}_n,\ \mathbb{Z}_n^{*}`$ | Integers modulo $`n`$; its multiplicative group of units |
| $`\varphi(n),\ \lambda(n)`$ | Euler totient; Carmichael function |
| $`\mathbb{F}_q`$ | Finite field with $`q`$ elements |
| $`G,\ g,\ n`$ or $`q`$ | Group, generator, group order |
| $`\mathrm{negl}(\lambda)`$ | A negligible function |
| $`\approx_c`$ | Computational indistinguishability |
| $`\mathrm{Adv}^{X}_{\Pi}(\mathcal{A})`$ | Advantage of $`\mathcal{A}`$ against property $`X`$ of scheme $`\Pi`$ |
| $`H_\infty,\ H`$ | Min-entropy, Shannon entropy |
| $`\Delta(X,Y)`$ | Statistical distance |
| $`\mathrm{PPT}`$ | Probabilistic polynomial time |
| $`L_n[\alpha,c]`$ | Subexponential complexity function |
| $`\mathcal{A}_{\text{net}},\mathcal{A}_{\text{db}},\mathcal{A}_{\text{hndl}},\mathcal{A}_{\text{cqrc}}`$ | Network, database-read, harvest-now-decrypt-later and quantum adversaries |

## Appendix B. Security Level Equivalences

Approximate classical security strengths (after NIST SP 800-57 Part 1 and related guidance):

| Bits of security | Symmetric | Hash (collision) | RSA / DH modulus | ECC order size |
|---|---|---|---|---|
| 80 (legacy) | 2TDEA | SHA-1 (nominal) | 1024 | 160 |
| 112 | 3TDEA (deprecated) | SHA-224 | 2048 | 224 to 255 |
| 128 | AES-128 | SHA-256 | 3072 | 256 to 383 |
| 192 | AES-192 | SHA-384 | 7680 | 384 to 511 |
| 256 | AES-256 | SHA-512 | 15360 | 512 and above |

NIST post-quantum security categories, defined by reference to the cost of attacking a standard primitive:

| Category | Reference problem |
|---|---|
| 1 | Key search on AES-128 |
| 2 | Collision search on SHA-256 |
| 3 | Key search on AES-192 |
| 4 | Collision search on SHA-384 |
| 5 | Key search on AES-256 |

## Appendix C. Glossary

| Term | Meaning |
|---|---|
| **AEAD** | Authenticated Encryption with Associated Data: confidentiality plus integrity |
| **AAD** | Associated (authenticated but unencrypted) data bound to a ciphertext |
| **ARX** | Add-Rotate-XOR construction style (ChaCha, BLAKE) |
| **BKZ** | Block Korkine-Zolotarev lattice-reduction algorithm |
| **CCA / CPA** | Chosen-ciphertext / chosen-plaintext attack |
| **CRQC** | Cryptographically relevant quantum computer |
| **CSPRNG** | Cryptographically secure pseudorandom number generator |
| **DEM** | Data encapsulation mechanism (symmetric half of hybrid encryption) |
| **DLP / CDH / DDH** | Discrete logarithm / computational Diffie-Hellman / decisional Diffie-Hellman problem |
| **ECDLP** | Elliptic curve discrete logarithm problem |
| **FIPS** | US Federal Information Processing Standard |
| **FHE** | Fully homomorphic encryption |
| **GHASH** | Polynomial hash over $`\mathrm{GF}(2^{128})`$ used inside GCM |
| **Grover** | Quantum search algorithm with a quadratic speed-up |
| **HKDF** | HMAC-based key derivation function (RFC 5869) |
| **HNDL** | Harvest now, decrypt later |
| **KDF** | Key derivation function |
| **KEM** | Key encapsulation mechanism |
| **LWE / M-LWE** | Learning With Errors / Module variant |
| **MAC** | Message authentication code |
| **MDS** | Maximum distance separable (optimal diffusion matrix) |
| **ML-KEM / ML-DSA / SLH-DSA** | NIST-standardized lattice KEM, lattice signature and hash-based signature |
| **MPC** | Secure multiparty computation |
| **NIZK** | Non-interactive zero-knowledge proof |
| **Nonce** | Number used once |
| **OT** | Oblivious transfer |
| **PAKE** | Password-authenticated key exchange |
| **PRF / PRP / PRG** | Pseudorandom function / permutation / generator |
| **QROM** | Quantum random oracle model |
| **ROM** | Random oracle model |
| **Shor** | Quantum algorithm solving factoring and discrete logarithms in polynomial time |
| **SNARK / STARK** | Succinct (transparent, for STARK) non-interactive argument of knowledge |
| **SPN** | Substitution-permutation network |
| **UC** | Universal composability |
| **XPUB** | BIP32 extended public key |

## Appendix D. Bibliography

Bibliographic details are abbreviated and should be verified before formal citation.

**Foundations and provable security**
1. C. E. Shannon, *Communication Theory of Secrecy Systems*, Bell System Technical Journal, 1949.
2. W. Diffie, M. Hellman, *New Directions in Cryptography*, IEEE Transactions on Information Theory, 1976.
3. R. Rivest, A. Shamir, L. Adleman, *A Method for Obtaining Digital Signatures and Public-Key Cryptosystems*, Communications of the ACM, 1978.
4. S. Goldwasser, S. Micali, *Probabilistic Encryption*, Journal of Computer and System Sciences, 1984.
5. A. Shamir, *How to Share a Secret*, Communications of the ACM, 1979.
6. M. Wegman, J. Carter, *New Hash Functions and Their Use in Authentication and Set Equality*, JCSS, 1981.
7. M. Bellare, P. Rogaway, *Random Oracles Are Practical*, ACM CCS, 1993.
8. M. Bellare, C. Namprempre, *Authenticated Encryption: Relations among Notions and Analysis of the Generic Composition Paradigm*, ASIACRYPT, 2000.
9. D. Pointcheval, J. Stern, *Security Arguments for Digital Signatures and Blind Signatures*, Journal of Cryptology, 2000.
10. R. Canetti, *Universally Composable Security: A New Paradigm for Cryptographic Protocols*, FOCS, 2001.
11. P. Rogaway, T. Shrimpton, *A Provable-Security Treatment of the Key-Wrap Problem*, EUROCRYPT, 2006.

**Symmetric primitives**

12. J. Daemen, V. Rijmen, *The Design of Rijndael*, Springer, 2002; NIST FIPS 197 (AES).
13. E. Biham, A. Shamir, *Differential Cryptanalysis of DES-like Cryptosystems*, 1991; M. Matsui, *Linear Cryptanalysis Method for DES Cipher*, EUROCRYPT, 1993.
14. D. McGrew, J. Viega, *The Galois/Counter Mode of Operation*, 2004; NIST SP 800-38D.
15. D. J. Bernstein, *ChaCha, a variant of Salsa20*, 2008; RFC 8439.
16. NIST FIPS 180-4 (SHS); NIST FIPS 202 (SHA-3); G. Bertoni, J. Daemen, M. Peeters, G. Van Assche, *Cryptographic Sponge Functions*, 2011.
17. M. Bellare, *New Proofs for NMAC and HMAC: Security without Collision-Resistance*, CRYPTO, 2006; RFC 2104.
18. H. Krawczyk, *Cryptographic Extraction and Key Derivation: The HKDF Scheme*, CRYPTO, 2010; RFC 5869.
19. N. Provos, D. Mazieres, *A Future-Adaptable Password Scheme*, USENIX, 1999.
20. C. Percival, *Stronger Key Derivation via Sequential Memory-Hard Functions*, 2009; A. Biryukov, D. Dinu, D. Khovratovich, *Argon2*, EuroS&P, 2016.
21. M. Stevens et al., *The First Collision for Full SHA-1*, CRYPTO, 2017.
22. NIST SP 800-90A (DRBGs); NIST SP 800-57 Part 1 (key management); NIST SP 800-63B (digital identity, authenticators).

**Public-key primitives and protocols**

23. D. Bleichenbacher, *Chosen Ciphertext Attacks Against Protocols Based on RSA Encryption Standard PKCS #1*, CRYPTO, 1998.
24. D. J. Bernstein, *Curve25519: New Diffie-Hellman Speed Records*, 2006; D. J. Bernstein et al., *High-Speed High-Security Signatures*, 2012; RFC 7748; RFC 8032.
25. D. Boneh, M. Franklin, *Identity-Based Encryption from the Weil Pairing*, CRYPTO, 2001.
26. J. Groth, *On the Size of Pairing-Based Non-interactive Arguments*, EUROCRYPT, 2016.
27. T. P. Pedersen, *Non-Interactive and Information-Theoretic Secure Verifiable Secret Sharing*, CRYPTO, 1991.
28. C. Gentry, *Fully Homomorphic Encryption Using Ideal Lattices*, STOC, 2009.
29. E. Rescorla, RFC 8446, *The Transport Layer Security (TLS) Protocol Version 1.3*, 2018.
30. M. Marlinspike, T. Perrin, *The X3DH Key Agreement Protocol* and *The Double Ratchet Algorithm*, Signal specifications, 2016.
31. RFC 9180 (HPKE); RFC 9420 (MLS); RFC 6979 (deterministic DSA and ECDSA); RFC 4226 (HOTP); RFC 6238 (TOTP).
32. N. Heninger, Z. Durumeric, E. Wustrow, J. A. Halderman, *Mining Your Ps and Qs*, USENIX Security, 2012; D. Adrian et al., *Imperfect Forward Secrecy: How Diffie-Hellman Fails in Practice*, ACM CCS, 2015.
33. S. Vaudenay, *Security Flaws Induced by CBC Padding*, EUROCRYPT, 2002; P. Kocher, *Timing Attacks on Implementations of Diffie-Hellman, RSA, DSS, and Other Systems*, CRYPTO, 1996.
34. Bitcoin Improvement Proposals BIP32 (hierarchical deterministic wallets), BIP21 (payment URIs), BIP84 and BIP173 (native SegWit addresses).

**Quantum and post-quantum**

35. P. Shor, *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer*, SIAM Journal on Computing, 1997.
36. L. Grover, *A Fast Quantum Mechanical Algorithm for Database Search*, STOC, 1996.
37. M. Roetteler, M. Naehrig, K. Svore, K. Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms*, ASIACRYPT, 2017.
38. C. Gidney, M. Ekera, *How to Factor 2048 Bit RSA Integers in 8 Hours Using 20 Million Noisy Qubits*, Quantum, 2021; C. Gidney, *How to Factor 2048 Bit RSA Integers with Less Than a Million Noisy Qubits*, 2025.
39. M. Mosca, *Cybersecurity in an Era with Quantum Computers: Will We Be Ready?*, IEEE Security and Privacy, 2018.
40. O. Regev, *On Lattices, Learning with Errors, Random Linear Codes, and Cryptography*, STOC, 2005.
41. NIST FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA), 2024; NIST IR 8547 (draft), *Transition to Post-Quantum Cryptography Standards*.
42. W. Castryck, T. Decru, *An Efficient Key Recovery Attack on SIDH*, EUROCRYPT, 2023; W. Beullens, *Breaking Rainbow Takes a Weekend on a Laptop*, CRYPTO, 2022.
43. D. Boneh et al., *Random Oracles in a Quantum World*, ASIACRYPT, 2011.


## Appendix D Supplement. Sources for Parts IX through XIII and Appendices E through H

The entries below supplement the original bibliography. Standard identifiers and official landing pages are included where available. The bibliography does not certify that a product deployment complies with any cited standard.

44. A. K. Lenstra, H. W. Lenstra Jr., L. Lovasz, *Factoring Polynomials with Rational Coefficients*, Mathematische Annalen 261, 1982.
45. A. Joux, *Multicollisions in Iterated Hash Functions. Application to Cascaded Constructions*, CRYPTO 2004.
46. D. Wagner, *The Boomerang Attack*, Fast Software Encryption, 1999.
47. N. Courtois and J. Pieprzyk, *Cryptanalysis of Block Ciphers with Overdefined Systems of Equations*, ASIACRYPT 2002.
48. I. Dinur and A. Shamir, *Cube Attacks on Tweakable Black Box Polynomials*, EUROCRYPT 2009.
49. D. Coppersmith, *Small Solutions to Polynomial Equations, and Low Exponent RSA Vulnerabilities*, Journal of Cryptology 10, 1997.
50. D. Boneh and R. Venkatesan, *Hardness of Computing the Most Significant Bits of Secret Keys in Diffie-Hellman and Related Schemes*, CRYPTO 1996.
51. NIST, *FIPS PUB 140-3: Security Requirements for Cryptographic Modules*, 2019. https://doi.org/10.6028/NIST.FIPS.140-3
52. NIST, *SP 800-57 Part 1 Revision 5: Recommendation for Key Management*, 2020. https://doi.org/10.6028/NIST.SP.800-57pt1r5
53. NIST, *SP 800-57 Part 1 Revision 6 Initial Public Draft*, 2025. Draft only; not a final replacement for Revision 5. NIST CSRC publication page.
54. NIST, *SP 800-90B: Recommendation for the Entropy Sources Used for Random Bit Generation*, 2018. https://doi.org/10.6028/NIST.SP.800-90B
55. NIST, *SP 800-22 Revision 1a: A Statistical Test Suite for Random and Pseudorandom Number Generators for Cryptographic Applications*, 2010. https://csrc.nist.gov/pubs/sp/800/22/r1/upd1/final
56. NIST, *SP 800-232: Ascon-Based Lightweight Cryptography Standards for Constrained Devices*, 2025. https://doi.org/10.6028/NIST.SP.800-232
57. NIST, *FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard*, 2024. https://doi.org/10.6028/NIST.FIPS.203
58. NIST, *FIPS 204: Module-Lattice-Based Digital Signature Standard*, 2024. https://doi.org/10.6028/NIST.FIPS.204
59. NIST, *FIPS 205: Stateless Hash-Based Digital Signature Standard*, 2024. https://doi.org/10.6028/NIST.FIPS.205
60. IETF, RFC 8555, *Automatic Certificate Management Environment (ACME)*, 2019. https://www.rfc-editor.org/rfc/rfc8555
61. IETF, RFC 9591, *The Flexible Round-Optimized Schnorr Threshold (FROST) Protocol for Two-Round Schnorr Signatures*, 2024. https://www.rfc-editor.org/rfc/rfc9591
62. IETF, RFC 9849, *TLS Encrypted Client Hello*, 2026. https://www.rfc-editor.org/rfc/rfc9849
63. Bitcoin Improvement Proposal 32, *Hierarchical Deterministic Wallets*. https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki
64. Bitcoin Improvement Proposal 39, *Mnemonic Code for Generating Deterministic Keys*. https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki
65. Bitcoin Improvement Proposal 44, *Multi-Account Hierarchy for Deterministic Wallets*. https://github.com/bitcoin/bips/blob/master/bip-0044.mediawiki
66. Bitcoin Improvement Proposal 340, *Schnorr Signatures for secp256k1*. https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki
67. Bitcoin Improvement Proposal 341, *Taproot: SegWit Version 1 Spending Rules*. https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki
68. Bitcoin Improvement Proposal 327, *MuSig2 for BIP340-compatible Multi-Signatures*. https://github.com/bitcoin/bips/blob/master/bip-0327.mediawiki
69. ISO/IEC 15408-1:2026, *Information Security, Cybersecurity and Privacy Protection: Evaluation Criteria for IT Security, Part 1: Introduction and General Model*. Edition 5.
70. ISO/IEC 27001:2022, *Information Security Management Systems: Requirements*.
71. AICPA, *2018 Trust Services Criteria*, with revised implementation guidance published in 2022.
72. U.S. Department of Commerce, Bureau of Industry and Security, Export Administration Regulations, 15 CFR 740.17, License Exception ENC.
73. NIST, *Cryptography: A Brief History*, including the Clipper Chip and Escrowed Encryption Standard historical discussion.
74. National Security Agency, *Commercial National Security Algorithm Suite 2.0*, transition guidance and dates.
75. NIST, *SP 800-38E: Recommendation for Block Cipher Modes of Operation: The XTS-AES Mode for Confidentiality on Storage Devices*.
76. NIST, *SP 800-38G: Methods for Format-Preserving Encryption*.
77. E. Stefanov et al., *Path ORAM: An Extremely Simple Oblivious RAM Protocol*, ACM CCS 2013.
78. NIST, *FIPS 197: Advanced Encryption Standard (AES)*, updated edition 2023.
79. NIST, *FIPS 180-4: Secure Hash Standard*.
80. NIST, *FIPS 202: SHA-3 Standard: Permutation-Based Hash and Extendable-Output Functions*.


---

# Appendix E. Worked Cryptographic Examples

These examples are deliberately small enough to calculate by hand. Toy RSA and toy elliptic curves are not secure parameters. Fixed nonces appear only in deterministic educational vectors and must never be copied into production encryption code.

## E.1 AES-128 first-round state calculation

Use the standard AES-128 example from FIPS 197:

- Plaintext: `00112233445566778899aabbccddeeff`
- Key: `000102030405060708090a0b0c0d0e0f`

The AES state is a 4 by 4 byte array filled column by column. The initial AddRoundKey XOR gives

```math
00112233445566778899aabbccddeeff
\oplus
000102030405060708090a0b0c0d0e0f
=
00102030405060708090a0b0c0d0e0f0.
```

Apply SubBytes to every byte using the AES S-box:

```text
Input after AddRoundKey: 00102030405060708090a0b0c0d0e0f0
After SubBytes:          63cab7040953d051cd60e0e7ba70e18c
```

ShiftRows rotates row 0 by zero bytes, row 1 by one byte, row 2 by two bytes, and row 3 by three bytes:

```text
After ShiftRows:         6353e08c0960e104cd70b751bacad0e7
```

MixColumns multiplies each column by the AES MDS matrix over $`\mathbb{F}_{2^8}`$. The result is

```text
After MixColumns:        5f72641557f5bc92f7be3b291db9f91a
```

The first-round key is

```text
Round key 1:             d6aa74fdd2af72fadaa678f1d6ab76fe
```

The next AddRoundKey step gives

```text
After AddRoundKey 1:     89d810e8855ace682d1843d8cb128fe4
```

This is an intermediate state, not the final ciphertext. Repeating the remaining AES rounds yields the full FIPS example ciphertext. The attacker model is a black-box chosen-plaintext attacker; the example validates the transformation sequence and does not establish security by itself.

## E.2 SHA-256 compression of the first block of `abc`

SHA-256 pads the 3-byte message `abc` as follows:

```text
61 62 63 80 00 00 00 ... 00 00 00 00 00 00 00 18
```

The final 64-bit field encodes the original bit length, 24. The first schedule words are

```math
W_0=\mathtt{61626380},\qquad W_1=\cdots=W_{14}=0,
\qquad W_{15}=\mathtt{00000018}.
```

The initial eight 32-bit chaining words are

```text
H0 = 6a09e667
H1 = bb67ae85
H2 = 3c6ef372
H3 = a54ff53a
H4 = 510e527f
H5 = 9b05688c
H6 = 1f83d9ab
H7 = 5be0cd19
```

For round zero, use $`K_0=\mathtt{428a2f98}`$. The `Choose`, `Majority`, and large-sigma values are

```math
\mathrm{Ch}(e,f,g)=\mathtt{1f85c98c},
\qquad
\mathrm{Maj}(a,b,c)=\mathtt{3a6fe667},
```

```math
\Sigma_1(e)=\mathtt{3587272b},\qquad
\Sigma_0(a)=\mathtt{ce20b47e}.
```

Therefore

```math
T_1=h+\Sigma_1(e)+\mathrm{Ch}(e,f,g)+K_0+W_0
=\mathtt{54da50e8}\pmod{2^{32}},
```

```math
T_2=\Sigma_0(a)+\mathrm{Maj}(a,b,c)
=\mathtt{08909ae5}\pmod{2^{32}}.
```

The updated working words after round zero are

```text
a = 5d6aebcd
b = 6a09e667
c = bb67ae85
d = 3c6ef372
e = fa2a4622
f = 510e527f
g = 9b05688c
h = 1f83d9ab
```

After all 64 rounds, add the working state to the initial chaining state modulo $`2^{32}`$. The standard digest is

```text
ba7816bf8f01cfea414140de5dae2223
b00361a396177a9cb410ff61f20015ad
```

The example assumes correct 32-bit modular arithmetic and the standardized initial state and constants. It does not imply that SHA-256 output can be reversed or that the compression function alone is a message authentication code.

## E.3 RSA toy key generation and encryption

Choose toy primes $`p=61`$ and $`q=53`$. Then

```math
N=pq=61\cdot53=3233,
```

```math
\varphi(N)=(p-1)(q-1)=60\cdot52=3120.
```

Choose public exponent $`e=17`$, which is coprime to 3120. The private exponent is the inverse of 17 modulo 3120:

```math
17\cdot2753=46801=1+15\cdot3120,
```

so $`d=2753`$. The public key is $`(N,e)=(3233,17)`$ and the private key includes $`d=2753`$.

For plaintext integer $`m=65`$, encryption is

```math
c=m^e\bmod N=65^{17}\bmod3233=2790.
```

Decryption gives

```math
m'=c^d\bmod N=2790^{2753}\bmod3233=65.
```

The example is insecure by design: the modulus is trivially factorable, there is no randomized padding, and textbook RSA is deterministic and malleable. Real RSA encryption must use a standardized randomized encoding such as RSA-OAEP, and key sizes must be selected according to current guidance.

## E.4 ECDSA on a small elliptic curve

Use the curve

```math
E: y^2=x^3+2x+2\pmod{17}
```

with base point $`G=(5,1)`$ of order $`n=19`$. Choose private key $`d=7`$, so the public key is

```math
Q=dG=7G=(0,6).
```

For an educational message representative $`z=13`$, choose nonce $`k=3`$. Scalar multiplication gives

```math
R=kG=3G=(10,6),\qquad r=R_x\bmod19=10.
```

Compute the modular inverse $`k^{-1}=3^{-1}=13\pmod{19}`$ because $`3\cdot13=39\equiv1\pmod{19}`$. The signature scalar is

```math
s=k^{-1}(z+rd)\bmod n
=13(13+10\cdot7)\bmod19=15.
```

Thus the signature is $`(r,s)=(10,15)`$. To verify, compute

```math
w=s^{-1}=15^{-1}=14\pmod{19},
```

```math
u_1=zw=13\cdot14\equiv11\pmod{19},
\qquad
u_2=rw=10\cdot14\equiv7\pmod{19}.
```

Then

```math
X=u_1G+u_2Q=11G+7Q=(10,6),
```

so

```math
X_x\bmod19=10=r.
```

Verification succeeds. This toy example is not a secure curve and uses a deliberately small nonce and key. In production, nonce reuse or leakage can recover the private key, and a cryptographic library should perform the curve arithmetic.

## E.5 Pohlig-Hellman mini-example

In $`\mathbb{F}_{13}^{*}`$, let $`g=2`$ and $`h=11`$. The element $`g`$ has order 12 and $`h=g^7`$. Since $`12=4\cdot3`$, solve the exponent modulo 4 and 3.

Raising to the third power gives $`g^3=8`$ and $`h^3=5`$. The powers of 8 in its order-4 subgroup show $`8^3=5`$, so $`x=3\pmod4`$.

Raising to the fourth power gives $`g^4=3`$ and $`h^4=3`$. Thus $`x=1\pmod3`$.

The Chinese Remainder Theorem gives $`x=7\pmod{12}`$. Direct exponentiation confirms $`2^7\bmod13=11`$.

## E.6 Differential and linear S-box example

For the PRESENT S-box, input difference $`1`$ produces output difference $`3`$ for four of sixteen inputs. The differential transition probability is $`1/4`$.

For input parity mask 1 and output parity mask 15, equality holds for twelve of sixteen input values. The linear bias is

```math
\epsilon=\frac{12}{16}-\frac12=\frac14.
```

These are single-S-box values. A complete cipher trail must account for every active S-box, the permutation layer, key schedule, and dependence among transitions.

---

# Appendix F. Formula and Bound Cheat Sheet

The expressions below are quick reference forms. Their assumptions remain the ones stated in the relevant chapters.

| Topic | Formula | Interpretation |
|---|---|---|
| Birthday collision | $`P\approx q(q-1)/2^{n+1}`$ | $`q`$ samples from an $`n`$-bit range, low collision probability |
| Hash collision work | $`2^{n/2}`$ | Generic classical collision search |
| Hash preimage work | $`2^n`$ | Generic classical preimage search |
| One-time pad | $`C=M\oplus K`$ | Perfect secrecy if key is uniform, message-length, and never reused |
| AEAD | $`(C,T)=Enc_K(N,A,P)`$ | Nonce, associated data, plaintext |
| GCM random-nonce bound | $`P_{coll}\lesssim q^2/2^{97}`$ | 96-bit random nonces, one key |
| HMAC | $`H((K'\oplus opad)\Vert H((K'\oplus ipad)\Vert m))`$ | Hash-based MAC |
| HKDF extract | $`PRK=HMAC(salt,IKM)`$ | Entropy extraction under assumptions |
| HKDF expand | $`T_i=HMAC(PRK,T_{i-1}\Vert info\Vert i)`$ | Context-bound key expansion |
| Shamir polynomial | $`f(x)=s+\sum_{i=1}^{t-1}a_ix^i`$ | $`(t,n)`$ secret sharing |
| Pollard rho DLP | $`O(\sqrt q)`$ | Generic discrete log in prime-order group |
| Pollard kangaroo | $`O(\sqrt W)`$ | DLP in known interval of width $`W`$ |
| GNFS | $`L_N[1/3,(64/9)^{1/3}]`$ | General integer factoring, heuristic complexity |
| LLL approximation | $`2^{(n-1)/2}`$ | Standard guaranteed SVP approximation factor |
| Gaussian heuristic | $`\lambda_1\approx\sqrt{n/(2\pi e)}\det(\Lambda)^{1/n}`$ | Generic lattice length estimate |
| Grover search | $`\approx(\pi/4)\sqrt N`$ | Sequential quantum oracle queries |
| Mosca inequality | $`X+Y>Z`$ | Confidentiality lifetime plus migration time exceeds CRQC horizon |
| Key rotation time | $`T=N/(\rho\eta)`$ | Records, throughput, worker utilization |
| Certificate safety window | $`D<L-R`$ | Outage duration less than remaining renewal window |
| Surface-code fit | $`p_L\approx A(p/p_{th})^{(d+1)/2}`$ | Illustrative, architecture-specific error scaling |
| ECDSA | $`s=k^{-1}(z+rd)\bmod n`$ | Signature equation; nonce must remain secret and unique |
| Schnorr | $`s=r+cx\pmod q`$ | Common signature equation, convention-dependent signs |
| BIP32 child private key | $`k_i=I_L+k_{par}\pmod n`$ | Non-hardened child derivation |

## F.1 Complexity notation

```math
L_N[\alpha,c]=\exp\left((c+o(1))(\ln N)^\alpha(\ln\ln N)^{1-\alpha}\right).
```

## F.2 Statistical distance

```math
\Delta(X,Y)=\frac12\sum_x\vert Pr[X=x]-Pr[Y=x]\vert .
```

## F.3 Statistical and computational advantages

```math
Adv_{D}(X,Y)=\left\vert Pr[D(X)=1]-Pr[D(Y)=1]\right\vert .
```

## F.4 Data-processing reminder

A cryptographic hash is not encryption. A keyed hash is not a reversible encryption format. Base64 is an encoding. A checksum is not an authenticator. An authenticated-encryption tag is not a digital signature. A valid certificate does not prove that an application endpoint is authorized to perform every requested action.

---

# Appendix G. Selected Attack and Standardization Timeline, 1976 to 2026

This timeline is selective rather than exhaustive. Dates identify publication, demonstration, or standardization milestones; they do not necessarily identify the first private discovery of an idea.

| Year | Event | Significance |
|---|---|---|
| 1976 | Diffie and Hellman publish New Directions in Cryptography | Public-key key agreement becomes a public research direction |
| 1977 | RSA is developed and submitted for publication | Trapdoor-based public-key encryption and signatures |
| 1977 | DES adopted as a US federal standard | Practical symmetric block-cipher standardization |
| 1978 | RSA paper appears in Communications of the ACM | Public description of RSA |
| 1979 | Shamir publishes secret sharing | Threshold custody foundation |
| 1981 | Wegman-Carter authentication | Universal-hash information-theoretic MAC framework |
| 1982 | Goldwasser and Micali publish probabilistic encryption work | Semantic security formalization |
| 1985 | Elliptic-curve cryptography proposed independently by Miller and Koblitz | Efficient group-based public-key systems |
| 1991 | PGP is publicly released | Broad consumer adoption of software encryption |
| 1993 | Clipper Chip and key-escrow proposal announced | Public exceptional-access controversy |
| 1994 | Shor develops polynomial-time quantum factoring and DLP algorithm | Long-term RSA, DH, and ECC risk is established |
| 1996 | Grover publishes quantum search algorithm | Quadratic generic key-search speed-up |
| 1996 | Bernstein v. United States litigation begins | Source-code publication and export-control debate |
| 1998 | Bleichenbacher's PKCS #1 v1.5 oracle attack is published | Padding-oracle threat to protocol encryption |
| 1999 | AES competition advances to finalist selection | Open competition and public cryptanalysis |
| 2000 | AES selected by NIST | Modern 128-bit block cipher standardization |
| 2001 | AES published as FIPS 197 | Standardized encryption primitive |
| 2001 | Universal composability framework published | Formal composition of protocols |
| 2002 | Vaudenay-style CBC padding oracle research shapes protocol design | Error handling becomes a cryptographic boundary |
| 2004 | Joux multicollision result | Iterated-hash structural limits made explicit |
| 2005 | SHA-1 collision attacks improve substantially | Hash migration becomes urgent |
| 2006 | Curve25519 published | High-performance elliptic-curve key agreement |
| 2008 | Practical MD5 chosen-prefix collision used for rogue CA certificate | Real-world certificate trust failure |
| 2009 | Gentry presents first fully homomorphic encryption scheme | General computation on ciphertext becomes feasible in principle |
| 2011 | Quantum random oracle model work is published | Quantum-query proof models formalized |
| 2012 | Bitcoin BIP32 hierarchical deterministic wallets | Standardized wallet derivation tree |
| 2013 | NSA Clipper-era history revisited in public surveillance debate | Trust in cryptographic infrastructure becomes central |
| 2014 | BIP39 mnemonic seed standard proposed | Human-readable wallet recovery conventions |
| 2015 | RC4 prohibited in TLS | Deprecated stream cipher removed from modern TLS configurations |
| 2016 | NIST post-quantum competition enters public submission phase | Structured PQC standardization process begins |
| 2016 | Apple-FBI dispute over iPhone access | Renewed debate about exceptional access |
| 2017 | SHA-1 SHAttered collision demonstrated | SHA-1 collision resistance definitively broken |
| 2017 | BIP340 Schnorr and Taproot design work proceeds | New signature and script privacy direction for Bitcoin |
| 2018 | NIST SP 800-90B published | Entropy-source assessment and health testing guidance |
| 2019 | TLS 1.3 widely deployed; ACME RFC 8555 published | Modern transport and automated certificate lifecycle |
| 2020 | NIST SP 800-57 Part 1 Rev. 5 published | Key management guidance updated |
| 2021 | Gidney and Ekera publish RSA-2048 quantum resource estimate | Resource accounting for fault-tolerant Shor attacks |
| 2022 | Bitcoin Taproot activation is in effect | Schnorr signatures and script-tree commitments are available on Bitcoin |
| 2023 | NIST selects HQC as a backup KEM candidate | Diversity beyond lattice-based KEMs |
| 2023 | Castryck and Decru publish an attack on SIDH | Isogeny-based key exchange is broken |
| 2024 | NIST publishes FIPS 203, FIPS 204, and FIPS 205 | Initial PQC KEM and signature standards finalized |
| 2024 | RFC 9591 publishes FROST | Two-round threshold Schnorr protocol specification |
| 2025 | NIST publishes SP 800-232 for Ascon lightweight cryptography | Lightweight AEAD and hash standards finalized |
| 2025 | NIST posts a public draft for SP 800-57 Part 1 Rev. 6 | Key-management guidance revision begins public review |
| 2025 | Gidney publishes an updated RSA-2048 resource estimate | Continued progress in quantum resource optimization |
| 2026 | ISO/IEC 15408-1 edition 5 is published | Common Criteria general model updated |
| 2026 | RFC 9849 publishes TLS Encrypted Client Hello | TLS ClientHello and SNI privacy mechanism standardized |
| 2026 | NSA CNSA Suite 2.0 timeline materials are updated | Phased quantum-resistant migration planning for specified systems |

## G.1 Historical interpretation

The timeline shows three recurring cycles. First, cryptographic primitives are deployed before all operational consequences are understood. Second, new analysis reveals weaknesses in mathematics, protocol composition, or implementation. Third, organizations face a long migration period because certificates, devices, data formats, clients, and trust anchors cannot be upgraded simultaneously.

The most durable lesson is to maintain algorithm inventories and versioned formats before a cryptographic emergency. Crypto-agility is an operational capability developed before it is needed.

---

# Appendix H. Expanded Glossary

| Term | Expanded definition |
|---|---|
| **AAD** | Associated authenticated data. Metadata authenticated by an AEAD scheme but not encrypted. |
| **AEAD** | Authenticated encryption with associated data. Provides confidentiality and ciphertext integrity under its nonce and key-use requirements. |
| **ACME** | Automatic Certificate Management Environment, a protocol for automating certificate issuance and lifecycle operations. |
| **Accumulator** | A compact cryptographic commitment to a set, often supporting membership or non-membership proofs. |
| **Adaptive corruption** | An adversary may choose which protocol participants to corrupt during execution based on information observed. |
| **AES-GCM** | Galois/Counter Mode using AES for encryption and a polynomial authenticator for ciphertext and associated data. |
| **Attestation** | Evidence, often signed by hardware, about a platform, module, or measured software state. |
| **BKZ** | Block Korkine-Zolotarev lattice reduction, a family of algorithms that improve a basis using block-SVP subroutines. |
| **Blind signature** | A digital signature protocol in which the signer does not learn the message being signed. |
| **CBOM** | Cryptographic Bill of Materials, an inventory of algorithms, keys, libraries, protocols, and their dependencies. |
| **Certificate Transparency** | Public logging and monitoring system for TLS certificates, designed to expose unauthorized issuance. |
| **CFRG** | Crypto Forum Research Group, an IRTF research group that publishes cryptographic protocol specifications and guidance. |
| **CMVP** | Cryptographic Module Validation Program, the NIST and Canadian program that validates cryptographic modules against applicable requirements. |
| **Core-SVP** | A lattice-estimation model that expresses the cost of a broader lattice attack in terms of a dimension-$`\beta`$ SVP core. |
| **Cryptoperiod** | Time interval during which a key is authorized for a specified cryptographic purpose. |
| **CSPRNG** | Cryptographically secure pseudorandom number generator, designed to produce outputs unpredictable without its internal state or seed. |
| **CVP** | Closest Vector Problem, finding the lattice point nearest to a target. |
| **DKG** | Distributed Key Generation, a protocol that creates a shared public key and secret shares without one trusted dealer holding the full key. |
| **DEK** | Data-encryption key, typically used to encrypt application data. |
| **DLP** | Discrete Logarithm Problem, recovering an exponent from a group element. |
| **Signature replay** | Replay of a valid signed message in a context where the original signature remains accepted; prevented with freshness and uniqueness controls. |
| **ECDLP** | Elliptic Curve Discrete Logarithm Problem. |
| **Envelope encryption** | Encrypt data with a DEK and wrap the DEK with a KEK. |
| **Entropy source** | A physical or system source intended to provide unpredictable samples to a random-bit generator. |
| **FIPS** | Federal Information Processing Standards, US federal standards including cryptographic algorithm and module requirements. |
| **FPE** | Format-Preserving Encryption, encryption that preserves a constrained input domain or format. |
| **FROST** | Flexible Round-Optimized Schnorr Threshold protocol, a two-round threshold signing scheme specified in RFC 9591. |
| **Gaussian heuristic** | A geometric estimate of typical shortest-vector length based on lattice determinant and dimension. |
| **GNFS** | General Number Field Sieve, the fastest known classical general-purpose integer factorization algorithm. |
| **Groebner basis** | A generating set for a polynomial ideal with useful elimination and reduction properties under a monomial order. |
| **Herding attack** | A hash commitment attack in which an attacker precomputes a structure and later links a chosen prefix to a previously committed digest. |
| **HNDL** | Harvest now, decrypt later. An adversary stores encrypted traffic today for future decryption. |
| **HSM** | Hardware Security Module, a protected device for generating, storing, and using cryptographic keys. |
| **HTLC** | Hashed Time-Locked Contract, a conditional payment mechanism using a hash preimage and timeout. |
| **HNP** | Hidden Number Problem, recovery of a secret from approximate modular information, often via lattices. |
| **KAT** | Known-answer test, a test comparing an implementation output with a published expected result. |
| **KEK** | Key-encryption key, used to wrap or protect another cryptographic key. |
| **Key transparency** | Auditable publication of identity-to-public-key bindings intended to reveal key substitution. |
| **KMS** | Key Management Service, a service for key creation, storage, use, rotation, policy, and audit. |
| **LLL** | Lenstra-Lenstra-Lovasz basis reduction algorithm. |
| **MCP** | Model Context Protocol, a protocol for connecting clients to tools and resources; cryptographic authentication does not replace tool authorization. |
| **Merkle-Patricia trie** | A prefix-based authenticated data structure that combines path compression with hash-linked nodes. |
| **ML-KEM** | Module-Lattice-Based Key-Encapsulation Mechanism standardized in NIST FIPS 203. |
| **MuSig2** | Two-round n-of-n Schnorr multisignature protocol compatible with BIP340, specified by BIP327. |
| **Nonce** | A value intended for one-time or unique use under a key. Reuse consequences depend on the primitive and mode. |
| **Oblivious RAM** | A storage construction intended to hide logical access patterns by transforming physical access sequences. |
| **ORE** | Order-Revealing Encryption, a scheme that enables comparison of encrypted values while leaking order information. |
| **PIR** | Private Information Retrieval, a protocol for retrieving a database item while hiding which item was selected. |
| **PSI** | Private Set Intersection, a protocol for computing the intersection of two private sets with a defined leakage profile. |
| **Primal lattice attack** | Lattice attack that embeds LWE equations and attempts to recover a short error or close vector. |
| **Dual lattice attack** | Lattice attack that finds short relations orthogonal to public sample structure and uses them to distinguish or recover secrets. |
| **QKD** | Quantum Key Distribution, a protocol family for establishing keys using quantum states and authenticated classical post-processing. |
| **Root-Hermite factor** | A basis-quality metric approximating the shortest basis vector relative to the determinant root. |
| **Secret sharing** | Splitting a secret into shares so that an authorized threshold can reconstruct it while smaller sets reveal no information. |
| **SSE** | Searchable Symmetric Encryption, encrypted search under a leakage-defined security model. |
| **STRIDE** | Threat-model mnemonic for Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, and Elevation of privilege. |
| **SVP** | Shortest Vector Problem, finding a shortest nonzero lattice vector. |
| **TPM** | Trusted Platform Module, a hardware component supporting platform measurements, key protection, and attestation. |
| **Transparency log** | An append-only authenticated record structure that supports inclusion and consistency proofs. |
| **Tweak** | Public context input to a tweakable block cipher, selecting a context-specific permutation under a secret key. |
| **Tweakable block cipher** | A block cipher that takes a key, tweak, and plaintext block. |
| **UC security** | Universal composability, a framework defining security under arbitrary protocol composition. |
| **White-box cryptography** | Techniques intended to conceal keys or cryptographic structure in software exposed to an attacker; not equivalent to hardware key custody. |
| **XTS** | A tweakable AES mode intended for storage data units; it does not provide authentication. |
| **Zero-knowledge proof** | A proof system in which a prover demonstrates statement validity without revealing the witness, subject to the proof system's assumptions. |

## H.1 Notational additions

| Symbol | Meaning |
|---|---|
| $`\beta`$ | Lattice BKZ block size or core-SVP dimension |
| $`\delta_0`$ | Root-Hermite factor |
| $`\lambda_i(\Lambda)`$ | $`i`$th successive minimum of lattice $`\Lambda`$ |
| $`\det(\Lambda)`$ | Lattice determinant or covolume |
| $`p_L`$ | Logical error probability under a stated quantum error model |
| $`p_{th}`$ | Physical error threshold parameter in a fitted error model |
| $`KEK`$ | Key-encryption key |
| $`DEK`$ | Data-encryption key |
| $`AAD`$ | Associated authenticated data |
| $`W`$ | Width of an interval in an interval discrete-log problem |
| $`\rho`$ | Migration throughput in records per second |
| $`\eta`$ | Migration worker utilization fraction |

---

*End of document.*
