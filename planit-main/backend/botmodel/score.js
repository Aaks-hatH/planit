// Shared by training, the app and PlanIt: score(input[, model])
const LABELS = ['normal','spam','bot','probing'];
const mask = s => String(s ?? '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'<email>').replace(/\+?\d[\d ().-]{7,}\d/g,'<phone>');
const clamp = x => Math.min(1, Math.max(0, x));
const BAD = /('\s*(or|and)\s|union\s+select|<script|\.\.\/|%2e%2e|\$(ne|gt|where|regex)|javascript:|;\s*drop\s|<\s*(svg|img|iframe)\b|\bon(error|load|click)\s*=|\{\{.*\}\}|\$\{.*\})/i;
const FREE = ['gmail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','aol.com','proton.me','protonmail.com'];
const THROWAWAY = /^(mailinator\.com|guerrillamail\.com|10minutemail\.com|tempmail\.\w+|temp-mail\.\w+|yopmail\.com|trashmail\.com|sharklasers\.com|getnada\.com)$/;
const RESERVED = /(^|\.)(example\.(com|net|org)|test|invalid|localhost|example)$/;

// Shape of a name or email handle. Shape generalises; memorising names does not.
function shape(f, tag, s) {
  const letters = s.replace(/[^\p{L}]/gu, ''), n = s.length || 1;
  const longest = (s.match(/[bcdfghjklmnpqrstvwxz]+/gi) || []).reduce((m, x) => Math.max(m, x.length), 0);
  f[tag + ' length'] = clamp(n / 30);
  f[tag + ' digit share'] = (s.match(/\d/g) || []).length / n;
  f[tag + ' ends in digits'] = /\d{3,}$/.test(s) ? 1 : 0;
  f[tag + ' no vowels'] = letters.length > 3 && !/[aeiouyàáâäéèêëíîïóôöúûü]/i.test(letters) ? 1 : 0;
  f[tag + ' consonant pile-up'] = clamp((longest - 3) / 4);
  f[tag + ' repeated character'] = /(.)\1\1/.test(s) ? 1 : 0;
  f[tag + ' keyboard mash'] = /asdf|sdfg|dfgh|fghj|hjkl|qwer|zxcv|qazwsx/i.test(s) ? 1 : 0;
  f[tag + ' test word'] = /(^|[^a-z])(test|testing|canary|pentest|bot|admin|qa|fake|probe)([^a-z]|\d|$)/i.test(s) ? 1 : 0;
}

function identityFeatures(f, input) {
  const name = String(input.name ?? '').trim().slice(0, 120), email = String(input.email ?? '').trim().toLowerCase().slice(0, 160);
  if (name) {
    shape(f, 'name', name);
    f['name single word'] = /\s/.test(name) ? 0 : 1;
    f['name has a link'] = /https?:|www\.|\.(com|xyz|top|info)\b/i.test(name) ? 1 : 0;
    f['name has odd symbols'] = /[<>{}$;=\\\/|]/.test(name) ? 1 : 0;
    f['injection in name'] = BAD.test(name) ? 1 : 0;
  }
  if (/\b(organi[sz]er|validator|tester|attacker|victim|mapper|authz?|org [a-z0-9])\b/i.test(name)) f['name is a role'] = 1;
  if (/\b(?=[a-z]*\d)(?=\d*[a-z])[a-z\d]{5,}\b/i.test(name + ' ' + (input.title || ''))) f['random tag in name or title'] = 1;
  if (!email) return;
  const [local, domain = ''] = email.split('@');
  if (/(^|[._-])(qa|test|tester|pentest)([._-]|\d|$)/.test(local)) f['email says qa or test'] = 1;
  f['email badly formed'] = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 0 : 1;
  f['injection in email'] = BAD.test(email) ? 1 : 0;
  shape(f, 'email handle', local);
  if (FREE.includes(domain)) f['email free provider'] = 1;
  else if (THROWAWAY.test(domain)) f['email throwaway provider'] = 1;
  else if (RESERVED.test(domain)) f['email reserved domain'] = 1;
  else f['email other domain'] = 1;
  if (/\.(xyz|top|click|icu|gq|tk)$/.test(domain)) f['email risky ending'] = 1;
  const parts = name.toLowerCase().split(/\s+/).filter(p => p.length > 2);
  if (parts.length) f[parts.some(p => local.includes(p.slice(0, 4))) ? 'email matches name' : 'email unrelated to name'] = 1;
}

// For real guest data: swaps letters and digits but keeps the shape and domain.
// Deliberate test words and keyboard mashing are lost, so leave made-up data unmasked.
function anonymize(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  const next = n => (h = Math.imul(h ^ (h >>> 13), 16777619) >>> 0) % n;
  return String(s).replace(/[a-z0-9]/gi, c => {
    const set = /\d/.test(c) ? '0123456789' : /[aeiou]/i.test(c) ? 'aeiou' : 'bcdfghjklmnpqrstvwxyz';
    const out = set[next(set.length)];
    return c === c.toUpperCase() ? out.toUpperCase() : out;
  });
}
const anonymizeEmail = e => { const [l, d] = String(e).split('@'); return d ? anonymize(l) + '@' + d : anonymize(l); };

function features(input = {}) {
  const f = { bias: 1 }, text = mask([input.title, input.text].filter(Boolean).join('\n')).slice(0, 4000);
  if (input.kind) f['kind ' + input.kind] = 1;
  identityFeatures(f, input);
  const words = text.toLowerCase().match(/<\w+>|https?|[\p{L}]+|\d+|[$!?]/gu) || [];
  const grams = [...new Set(words.flatMap((w,i) => i ? [w, words[i-1]+' '+w] : [w]))];
  for (const g of grams) f['text "'+g+'"'] = 1 / Math.sqrt(grams.length);
  // Letter chunks: many more parameters, and catches odd spellings.
  const parts = words.flatMap(w => { const s = ' '+w+' '; return Array.from({length: Math.max(0,s.length-2)}, (_,i) => s.slice(i,i+3)); });
  for (const g of new Set(parts)) f['part "'+g+'"'] = 0.5 / Math.sqrt(parts.length);
  f['links in text'] = clamp((text.match(/https?:|www\./gi)||[]).length / 3);
  f['capital letters'] = (text.match(/[A-Z]/g)||[]).length / (text.length || 1);
  f['injection in text'] = BAD.test(text) ? 1 : 0;
  const r = [...(input.requests || [])].sort((a,b) => a.t - b.t).slice(0, 500), n = r.length;
  if (!n) return f;
  const share = fn => r.filter(fn).length / n;
  const gaps = r.slice(1).map((x,i) => x.t - r[i].t), mean = gaps.reduce((a,b)=>a+b,0) / (gaps.length || 1);
  const cv = Math.sqrt(gaps.reduce((a,g)=>a+(g-mean)**2,0) / (gaps.length || 1)) / (mean || 1);
  Object.assign(f, {
    'request count': clamp(Math.log2(n+1)/8),
    'request rate': gaps.length ? clamp(Math.log10(1 + 60000/(mean+1))/4) : 0,
    'very fast gaps': gaps.filter(g=>g<300).length / (gaps.length || 1),
    'machine-regular timing': gaps.length > 3 ? clamp(1-cv) : 0,
    'failed requests': share(x => x.status >= 400),
    'auth failures': share(x => x.status === 401 || x.status === 403),
    'not found': share(x => x.status === 404),
    'rate limited': share(x => x.status === 429),
    'distinct paths': new Set(r.map(x=>x.path)).size / n,
    'write requests': share(x => x.method !== 'GET'),
    'writes without reading first': r[0].method !== 'GET' ? 1 : 0,
    'sensitive paths': share(x => /\.env|\.git|wp-|admin|phpmyadmin|config|backup|swagger/i.test(x.path)),
    'injection in paths': share(x => BAD.test(x.path))
  });
  return f;
}
const H1 = 96, H2 = 32;
const relu = a => a.map(x => x > 0 ? x : 0);
const dense = (x, w, b) => b.map((bias, o) => x.reduce((s, v, i) => s + v * w[i*b.length+o], bias));
// Neural network: features -> 96 -> 32 -> 4. Returns the raw output scores.
function forward(model, sum) {
  return dense(relu(dense(relu(sum), model.w2, model.b2)), model.w3, model.b3);
}
function predict(model, input, f = features(input), explain = true) {
  if (!model.f) throw new Error('This model is the old type. Train a new version.');
  const keys = Object.keys(f).filter(k => Object.hasOwn(model.f, k)), hidden = [...model.b1];
  for (const k of keys) model.f[k].forEach((w, i) => hidden[i] += w * f[k]);
  const z = forward(model, hidden);
  const max = Math.max(...z), e = z.map(v => Math.exp(v-max)), sum = e.reduce((a,b)=>a+b);
  const p = e.map(v => v/sum), c = p.indexOf(Math.max(...p)), label = LABELS[c], confidence = p[c];
  // A clue's weight in the answer = how much the score drops without it.
  const margin = o => o[c] - o.reduce((a,b) => a+b) / 4, base = margin(z);
  const reasons = (explain ? keys : []).map(k => [k, base - margin(forward(model, hidden.map((s, i) => s - model.f[k][i] * f[k])))])
    .filter(x => x[1] > 0).sort((a,b) => b[1]-a[1]).slice(0,6).map(x => x[0]);
  // Advice only: never block, never replace permissions, rate limits or Turnstile.
  const action = label === 'normal' || confidence < 0.6 ? 'allow' : label === 'bot' ? 'slow' : 'review';
  return { label, confidence, action, reasons, probs: p };
}
// The model is not in the code. The app loads it encrypted from MongoDB (services/modelStore.js).
const score = (input, model) => predict(model, input);
// The model on its own only blocks when it is this sure. test.js checks the same number.
const BLOCK_AT = 0.97;
module.exports = { BLOCK_AT, H1, H2, forward, LABELS, mask, anonymize, anonymizeEmail, features, predict, score };
