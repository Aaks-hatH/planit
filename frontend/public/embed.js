/*!
 * PlanIt embed loader — v1
 * Put PlanIt events on any website: RSVP button, join button, event card, event listing.
 * Docs: /docs/embedding.html   ·   Source of truth for the protocol: frontend/src/utils/embed.js
 *
 *   <div data-planit="rsvp" data-event="summer-gala-a3f2"></div>
 *   <script async src="https://planitapp.onrender.com/embed.js"></script>
 *
 * No dependencies, no cookies, no tracking. This file only ever talks to the origin it was
 * loaded from (its own iframes + one small JSON status call).
 */
(function (window, document) {
  'use strict';

  // Loaded twice? Keep the first copy, just look for new placeholders.
  if (window.PlanIt && window.PlanIt.__loader) { window.PlanIt.scan(); return; }

  var PROTOCOL = 1;                                   // bump only for breaking changes to the postMessage contract
  var SELECTOR = '[data-planit]';
  var SLUG_RE  = /^[A-Za-z0-9_-]{2,100}$/;
  var HEX_RE   = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
  var TYPES    = { rsvp: 1, join: 1, event: 1, discover: 1 };

  // ── Where we were loaded from ───────────────────────────────────────────────
  var scriptEl = document.currentScript;
  if (!scriptEl) {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) { if (/\/embed\.js(\?|#|$)/.test(all[i].src)) { scriptEl = all[i]; break; } }
  }
  var ORIGIN = 'https://planitapp.onrender.com';
  try { if (scriptEl && scriptEl.src) ORIGIN = new URL(scriptEl.src, location.href).origin; } catch (e) { /* keep default */ }

  var HOST_ORIGIN = location.origin && location.origin !== 'null' ? location.origin : '';

  // ── Tiny helpers ────────────────────────────────────────────────────────────
  var uid = 0;
  function newId() { uid += 1; return 'pe' + uid + Math.random().toString(36).slice(2, 7); }
  function bool(v, dflt) { if (v === undefined || v === null || v === '') return dflt; return !(String(v) === 'false' || String(v) === '0'); }
  function clamp(n, lo, hi, dflt) { n = parseFloat(n); return isNaN(n) ? dflt : Math.min(hi, Math.max(lo, n)); }
  function hex(v) { if (typeof v !== 'string' || !HEX_RE.test(v.trim())) return ''; v = v.trim(); return v.charAt(0) === '#' ? v : '#' + v; }
  function oneOf(v, list, dflt) { return list.indexOf(v) > -1 ? v : dflt; }
  function warn(msg) { try { console.warn('[PlanIt embed] ' + msg); } catch (e) { /* no console */ } }

  function readableOn(h) {                             // black or white text, whichever reads on this colour
    var m = HEX_RE.exec(h || ''); if (!m) return '#ffffff';
    var s = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], c = [0, 2, 4].map(function (k) {
      var v = parseInt(s.substr(k, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) > 0.179 ? '#0a0a0a' : '#ffffff';
  }

  // Options come from data-* attributes (kebab-case) or from PlanIt.mount() (camelCase).
  function optionsFrom(el) {
    var d = el.dataset || {}, o = {};
    for (var k in d) { if (Object.prototype.hasOwnProperty.call(d, k) && k.indexOf('planit') !== 0) o[k] = d[k]; }
    o.type = d.planit;
    o.event = d.event || d.planitEvent;
    return o;
  }

  // ── Event bus (global) ──────────────────────────────────────────────────────
  var listeners = {};
  function on(type, fn) { (listeners[type] = listeners[type] || []).push(fn); return api; }
  function off(type, fn) { listeners[type] = (listeners[type] || []).filter(function (f) { return f !== fn; }); return api; }
  function emit(type, detail, el) {
    var d = detail || {};
    (listeners[type] || []).slice().forEach(function (fn) { try { fn(d); } catch (e) { warn('listener for "' + type + '" threw: ' + e.message); } });
    (listeners['*'] || []).slice().forEach(function (fn) { try { fn(type, d); } catch (e) { /* ignore */ } });
    try { (el || document).dispatchEvent(new CustomEvent('planit:' + type, { detail: d, bubbles: true, composed: true })); } catch (e) { /* old browser */ }
  }

  // ── Live status (one small cached call per event) ───────────────────────────
  var statusCache = {};
  function getStatus(slug) {
    var hit = statusCache[slug];
    if (hit && Date.now() - hit.t < 30000) return hit.p;
    var url = ORIGIN + '/embed/status/' + encodeURIComponent(slug) + (HOST_ORIGIN ? '?origin=' + encodeURIComponent(HOST_ORIGIN) : '');
    var p = (window.fetch ? fetch(url, { credentials: 'omit', mode: 'cors' }) : Promise.reject(new Error('no fetch')))
      .then(function (r) {
        if (r.status === 404) return { notFound: true };
        if (!r.ok) throw new Error('status ' + r.status);
        return r.json();
      });
    statusCache[slug] = { t: Date.now(), p: p };
    p.catch(function () { delete statusCache[slug]; });   // don't cache failures
    return p;
  }
  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) { var t = setTimeout(function () { reject(new Error('timeout')); }, ms); p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); }); });
  }

  // ── URLs ────────────────────────────────────────────────────────────────────
  var urls = {
    rsvp: function (slug) { return ORIGIN + '/rsvp/' + encodeURIComponent(slug); },
    join: function (slug) { return ORIGIN + '/e/' + encodeURIComponent(slug); },
    page: function (slug) { return ORIGIN + '/discover/' + encodeURIComponent(slug); }
  };

  function frameUrl(path, params) {
    var q = [];
    for (var k in params) { if (params[k] !== '' && params[k] !== undefined && params[k] !== null) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k])); }
    return ORIGIN + path + (q.length ? '?' + q.join('&') : '');
  }

  // Parameters shared by every iframe page.
  function common(id, o) {
    return {
      v: PROTOCOL, id: id, loader: 1, origin: HOST_ORIGIN,
      theme: oneOf(o.theme, ['light', 'dark', 'auto'], ''),
      accent: hex(o.accent).replace('#', ''),
      bg: oneOf(o.bg, ['card', 'transparent'], ''),
      radius: o.radius !== undefined ? clamp(o.radius, 0, 32, '') : ''
    };
  }
  function extend(a, b) { for (var k in b) a[k] = b[k]; return a; }

  var SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals';

  function makeFrame(src, title) {
    var f = document.createElement('iframe');
    f.src = src; f.title = title;
    f.setAttribute('sandbox', SANDBOX);
    f.setAttribute('allow', 'clipboard-write; fullscreen');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.setAttribute('frameborder', '0');
    f.style.border = '0'; f.style.display = 'block'; f.style.width = '100%'; f.style.colorScheme = 'normal';
    return f;
  }

  // ── Shadow-DOM styling (adoptedStyleSheets first, so strict style-src still works) ──
  function styled(root, css) {
    try { if (root.adoptedStyleSheets !== undefined && window.CSSStyleSheet && CSSStyleSheet.prototype.replaceSync) { var s = new CSSStyleSheet(); s.replaceSync(css); root.adoptedStyleSheets = [s]; return; } } catch (e) { /* fall through */ }
    var st = document.createElement('style'); st.textContent = css; root.appendChild(st);
  }
  function shadowOf(el) { return el.attachShadow ? el.attachShadow({ mode: 'open' }) : null; }

  // ═══════════════════════════════════════════════════════════════════════════
  //  RSVP modal
  // ═══════════════════════════════════════════════════════════════════════════
  var MODAL_CSS =
    ':host{all:initial}' +
    '.ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(8,8,14,.62);opacity:0;transition:opacity .18s ease;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.ov.in{opacity:1}' +
    '.pn{position:relative;width:min(540px,calc(100vw - 32px));height:min(880px,calc(100vh - 48px));height:min(880px,calc(100dvh - 48px));background:#0a0a12;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5);transform:translateY(12px) scale(.985);transition:transform .2s ease}' +
    '.ov.in .pn{transform:none}' +
    '.fr{position:absolute;inset:0;width:100%;height:100%;border:0;background:#0a0a12}' +
    '.sp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;transition:opacity .2s}' +
    '.sp i{width:26px;height:26px;border-radius:50%;border:3px solid rgba(255,255,255,.18);border-top-color:#fff;animation:r .8s linear infinite}' +
    '.sp.off{opacity:0}' +
    '@keyframes r{to{transform:rotate(360deg)}}' +
    '.x{position:absolute;top:10px;right:10px;z-index:2;width:36px;height:36px;border-radius:50%;border:0;cursor:pointer;background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)}' +
    '.x:hover{background:rgba(0,0,0,.75)}' +
    '.x:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '@media(max-width:600px){.pn{width:100vw;height:100vh;height:100dvh;border-radius:0}}' +
    '@media(prefers-reduced-motion:reduce){.ov,.pn{transition:none}.sp i{animation-duration:2s}}';

  var modal = null;

  function closeModal() {
    if (!modal) return;
    var m = modal; modal = null;
    document.removeEventListener('keydown', m.onKey, true);
    delete frames[m.id];
    m.overlay.classList.remove('in');
    document.documentElement.style.overflow = m.prevOverflow;
    setTimeout(function () { if (m.host.parentNode) m.host.parentNode.removeChild(m.host); }, 190);
    if (m.opener && m.opener.focus) { try { m.opener.focus(); } catch (e) { /* element gone */ } }
    emit('close', { type: 'rsvp', slug: m.slug }, m.trigger);
  }

  function openRsvp(slug, o, trigger) {
    o = o || {};
    if (!SLUG_RE.test(slug || '')) { warn('PlanIt.rsvp() needs an event, e.g. PlanIt.rsvp("summer-gala-a3f2")'); return null; }
    if (modal) closeModal();

    var id = newId();
    var host = document.createElement('div');
    host.setAttribute('data-planit-modal', '');
    var root = shadowOf(host);
    if (!root) { window.open(urls.rsvp(slug), '_blank'); return null; }       // ancient browser: just open the page
    styled(root, MODAL_CSS);

    var overlay = document.createElement('div');
    overlay.className = 'ov'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'RSVP');
    var panel = document.createElement('div'); panel.className = 'pn';
    var spin  = document.createElement('div'); spin.className = 'sp'; spin.innerHTML = '<i></i>';
    var close = document.createElement('button'); close.className = 'x'; close.type = 'button'; close.setAttribute('aria-label', 'Close');
    close.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';

    var frame = makeFrame(frameUrl('/embed/rsvp/' + encodeURIComponent(slug), extend(common(id, o), { view: 'page' })), 'RSVP');
    frame.className = 'fr';
    frame.addEventListener('load', function () { spin.className = 'sp off'; });

    panel.appendChild(spin); panel.appendChild(frame); panel.appendChild(close);
    overlay.appendChild(panel); root.appendChild(overlay);
    document.body.appendChild(host);

    var m = modal = {
      id: id, slug: slug, host: host, overlay: overlay, trigger: trigger || null,
      opener: document.activeElement, prevOverflow: document.documentElement.style.overflow,
      onKey: function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); closeModal(); return; }
        if (e.key !== 'Tab') return;
        // Two stops: the close button and the page inside the frame. Keep focus from leaking to the site underneath.
        var inShadow = root.activeElement;
        if (e.shiftKey && inShadow === close) { e.preventDefault(); frame.focus(); }
        else if (!e.shiftKey && inShadow === frame) { e.preventDefault(); close.focus(); }
        else if (!inShadow) { e.preventDefault(); close.focus(); }
      }
    };
    frames[id] = { frame: frame, el: trigger || document, type: 'rsvp', slug: slug, modal: true };

    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', m.onKey, true);
    close.addEventListener('click', closeModal);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeModal(); });
    requestAnimationFrame(function () { overlay.classList.add('in'); close.focus(); });

    emit('open', { type: 'rsvp', slug: slug, mode: 'modal' }, trigger);
    return { close: closeModal };
  }

  function openJoin(slug, o, trigger) {
    o = o || {};
    if (!SLUG_RE.test(slug || '')) { warn('PlanIt.join() needs an event, e.g. PlanIt.join("summer-gala-a3f2")'); return null; }
    var url = urls.join(slug), mode = oneOf(o.mode, ['tab', 'popup'], 'tab'), w = null;
    // The event space is a full app (chat, polls, files, camera). It opens in its own tab or popup window, not in an iframe.
    if (mode === 'popup') {
      var W = 480, H = 800, L = Math.max(0, (screen.width - W) / 2), T = Math.max(0, (screen.height - H) / 2);
      w = window.open(url, 'planit-join-' + slug, 'popup=yes,width=' + W + ',height=' + H + ',left=' + L + ',top=' + T);
    } else {
      w = window.open(url, '_blank');
    }
    if (w) { try { w.opener = null; } catch (e) { /* cross-origin already */ } }
    else { location.href = url; }                      // popup blocked → plain navigation
    emit('open', { type: 'join', slug: slug, mode: mode }, trigger);
    return w;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  Buttons (rsvp / join)
  // ═══════════════════════════════════════════════════════════════════════════
  var BTN_CSS =
    ':host{display:inline-block;vertical-align:middle}:host([data-block]){display:block}' +
    '.b{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;text-align:center;' +
    'font:600 var(--fs,15px)/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:var(--py,11px) var(--px,20px);border-radius:var(--r,10px);' +
    'background:var(--a);color:var(--t);border:2px solid var(--a);transition:filter .15s,transform .05s,background .2s,border-color .2s;-webkit-tap-highlight-color:transparent}' +
    ':host([data-block]) .b{display:flex;width:100%}' +
    '.b:hover{filter:brightness(1.08)}.b:active{transform:translateY(1px)}' +
    '.b:focus-visible{outline:3px solid var(--a);outline-offset:3px}' +
    '.b.ol{background:transparent;color:var(--a)}.b.ol:hover{background:color-mix(in srgb,var(--a) 12%,transparent);filter:none}' +
    '.b.ln{background:transparent;border-color:transparent;color:var(--a);text-decoration:underline;padding-left:2px;padding-right:2px}' +
    '.b[aria-disabled=true]{cursor:not-allowed;opacity:.55;filter:none;transform:none}' +
    '.s{font-weight:500;font-size:.8em;opacity:.8}' +
    '@media(prefers-reduced-motion:reduce){.b{transition:none}}';

  var DEFAULT_LABEL = {
    rsvp: { open: 'RSVP', waitlist: 'Join waitlist', full: 'Event full', closed: 'RSVPs closed', ended: 'Event ended', unavailable: 'RSVP unavailable', missing: 'Event unavailable' },
    join: { open: 'Join the event', full: 'Event full', ended: 'Event ended', unavailable: 'Not available', missing: 'Event unavailable' }
  };

  function mountButton(el, o) {
    var type = o.type, slug = o.event;
    var host = document.createElement('span');
    var root = shadowOf(host);
    if (!root) return mountFallback(el, o);
    styled(root, BTN_CSS);

    var custom = hex(o.accent);
    var size = oneOf(o.size, ['sm', 'md', 'lg'], 'md');
    var sz = { sm: ['13px', '8px', '14px'], md: ['15px', '11px', '20px'], lg: ['17px', '14px', '28px'] }[size];
    var style = oneOf(o.style, ['solid', 'outline', 'link'], 'solid');
    var mode = type === 'rsvp' ? oneOf(o.mode, ['modal', 'tab'], 'modal') : oneOf(o.mode, ['tab', 'popup'], 'tab');
    var href = type === 'rsvp' ? urls.rsvp(slug) : urls.join(slug);

    host.style.setProperty('--fs', sz[0]); host.style.setProperty('--py', sz[1]); host.style.setProperty('--px', sz[2]);
    host.style.setProperty('--r', clamp(o.radius, 0, 999, 10) + 'px');
    if (bool(o.block, false)) host.setAttribute('data-block', '');
    function paint(accent) { host.style.setProperty('--a', accent); host.style.setProperty('--t', style === 'solid' ? readableOn(accent) : accent); }
    paint(custom || '#2f5bff');

    var btn = document.createElement('a');
    btn.className = 'b' + (style === 'outline' ? ' ol' : style === 'link' ? ' ln' : '');
    btn.setAttribute('part', 'button');
    btn.href = href;
    btn.rel = 'noopener';
    if (mode !== 'modal' || type === 'join') btn.target = '_blank';
    var label = document.createElement('span');
    var sub = document.createElement('span'); sub.className = 's';
    label.textContent = o.label || DEFAULT_LABEL[type].open;
    btn.appendChild(label); btn.appendChild(sub);
    root.appendChild(btn);

    var state = { value: 'open', embeddable: true };

    btn.addEventListener('click', function (e) {
      if (btn.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // let "open in new tab" work
      if (type === 'rsvp' && mode === 'modal' && state.embeddable) { e.preventDefault(); openRsvp(slug, o, el); }
      else if (type === 'join' && mode === 'popup') { e.preventDefault(); openJoin(slug, { mode: 'popup' }, el); }
      else { emit('open', { type: type, slug: slug, mode: 'tab' }, el); }
    });

    function setDisabled(on, text) {
      btn.setAttribute('aria-disabled', on ? 'true' : 'false');
      if (on) { btn.removeAttribute('href'); btn.setAttribute('role', 'link'); } else { btn.href = href; btn.removeAttribute('role'); }
      if (text) label.textContent = text;
    }

    // Replace whatever was inside the placeholder (its no-JS fallback link) with the real button.
    el.textContent = ''; el.appendChild(host);

    if (bool(o.status, true)) {
      withTimeout(getStatus(slug), 6000).then(function (s) {
        var labels = DEFAULT_LABEL[type];
        if (s.notFound) { setDisabled(true, o.labelClosed || labels.missing); warn('No event found for "' + slug + '". Check data-event.'); emit('state', { type: type, slug: slug, state: 'missing' }, el); return; }
        state.embeddable = s.embeddable !== false;
        if (!custom && s.event && s.event.accent) paint(s.event.accent);
        var st = type === 'rsvp' ? s.rsvp : s.join, v = st && st.state || 'open';
        state.value = v;
        if (v === 'open' || v === 'waitlist') {
          setDisabled(false, v === 'waitlist' ? labels.waitlist : (o.label || labels.open));
          if (type === 'rsvp' && st.spotsLeft !== null && st.spotsLeft !== undefined && st.spotsLeft <= 10 && bool(o.hint, false)) sub.textContent = st.spotsLeft + ' left';
        } else {
          setDisabled(true, o.labelClosed || labels[v] || labels.unavailable);
        }
        emit('state', { type: type, slug: slug, state: v, spotsLeft: st && st.spotsLeft }, el);
      }).catch(function () { /* network hiccup: leave the button working, the destination page explains itself */ });
    }

    emit('ready', { type: type, slug: slug }, el);
    return { el: el, destroy: function () { el.textContent = ''; el.removeAttribute('data-planit-mounted'); } };
  }

  // Shown when we can't render the real widget (no Shadow DOM, or embedding is switched off for this site).
  function mountFallback(el, o, text) {
    var a = document.createElement('a');
    a.href = o.type === 'join' ? urls.join(o.event) : o.type === 'rsvp' ? urls.rsvp(o.event) : urls.page(o.event);
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = text || o.label || 'View event';
    el.textContent = ''; el.appendChild(a);
    return { el: el, destroy: function () { el.textContent = ''; el.removeAttribute('data-planit-mounted'); } };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  Inline iframe widgets (rsvp form / event card / discover)
  // ═══════════════════════════════════════════════════════════════════════════
  var frames = {};                                     // id → { frame, el, type, slug, fixed }

  function mountFrame(el, o) {
    var type = o.type, slug = o.event, id = newId(), p, path, title;
    var base = common(id, o);

    if (type === 'discover') {
      path = '/embed/discover'; title = 'PlanIt events';
      p = extend(base, {
        events: (o.events || '').replace(/\s+/g, ''), tag: o.tag || '', limit: o.limit ? clamp(o.limit, 1, 24, '') : '',
        layout: oneOf(o.layout, ['grid', 'list'], ''), cta: oneOf(o.cta, ['auto', 'rsvp', 'join', 'none'], ''),
        open: oneOf(o.open, ['modal', 'tab'], ''), cols: o.cols ? clamp(o.cols, 1, 4, '') : ''
      });
    } else if (type === 'event') {
      path = '/embed/event/' + encodeURIComponent(slug); title = 'Event details';
      p = extend(base, {
        cta: oneOf(o.cta, ['auto', 'rsvp', 'join', 'none'], ''), open: oneOf(o.open, ['modal', 'tab'], ''),
        show: (o.show || '').replace(/\s+/g, ''), compact: bool(o.compact, false) ? 1 : ''
      });
    } else {                                           // rsvp, inline form
      path = '/embed/rsvp/' + encodeURIComponent(slug); title = 'RSVP form';
      p = extend(base, { view: 'form' });
    }

    var fixed = o.height ? clamp(o.height, 120, 5000, 0) : 0;
    var wrap = document.createElement('div');
    wrap.style.width = '100%'; wrap.style.maxWidth = o.maxWidth ? clamp(o.maxWidth, 200, 2000, 2000) + 'px' : '';
    if (o.align === 'center') { wrap.style.marginLeft = 'auto'; wrap.style.marginRight = 'auto'; }
    var frame = makeFrame(frameUrl(path, p), title);
    frame.style.height = (fixed || clamp(o.minHeight, 80, 2000, type === 'discover' ? 420 : 320)) + 'px';
    frame.setAttribute('loading', 'lazy');
    wrap.appendChild(frame);

    function go() {
      el.textContent = ''; el.appendChild(wrap);
      frames[id] = { frame: frame, el: el, type: type, slug: slug, fixed: fixed, min: clamp(o.minHeight, 0, 2000, 0), max: clamp(o.maxHeight, 100, 20000, 20000) };
    }

    // Single-event widgets: ask first whether this site may frame the event, so a refusal becomes a link, not a broken box.
    if (slug && bool(o.status, true)) {
      withTimeout(getStatus(slug), 3000).then(function (s) {
        if (s.notFound) { warn('No event found for "' + slug + '". Check data-event.'); mountFallback(el, o, 'Event unavailable'); return; }
        if (s.embeddable === false) { warn('The organizer of "' + slug + '" has not allowed embedding on ' + (HOST_ORIGIN || 'this site') + '. Showing a link instead.'); mountFallback(el, o, (s.event && s.event.title) || 'View event'); return; }
        go();
      }).catch(go);
    } else { go(); }

    return { el: el, destroy: function () { delete frames[id]; el.textContent = ''; el.removeAttribute('data-planit-mounted'); } };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  Messages from our iframes
  // ═══════════════════════════════════════════════════════════════════════════
  window.addEventListener('message', function (e) {
    if (e.origin !== ORIGIN) return;                                   // only ever listen to PlanIt
    var d = e.data;
    if (!d || d.source !== 'planit-embed' || d.v !== PROTOCOL || typeof d.id !== 'string') return;
    var inst = frames[d.id];
    if (!inst || inst.frame.contentWindow !== e.source) return;        // must come from the exact frame we created

    switch (d.type) {
      case 'resize':
        if (inst.modal || inst.fixed) return;
        var h = Math.ceil(clamp(d.height, 0, 100000, 0));
        if (h) inst.frame.style.height = Math.min(inst.max, Math.max(inst.min || 0, h)) + 'px';
        break;
      case 'ready':
        emit('ready', { type: inst.type, slug: inst.slug }, inst.el);
        break;
      case 'open':                                                     // a button inside a card/listing was clicked
        if (d.target === 'rsvp' && SLUG_RE.test(d.slug || '')) openRsvp(d.slug, {}, inst.el);
        else if (d.target === 'join' && SLUG_RE.test(d.slug || '')) openJoin(d.slug, { mode: 'tab' }, inst.el);
        break;
      case 'rsvp:submitted':
      case 'rsvp:waitlisted':
        emit(d.type, { slug: d.slug || inst.slug, response: d.response || null, status: d.status || null }, inst.el);
        break;
      case 'close':
        if (inst.modal) closeModal();
        break;
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  //  Mounting
  // ═══════════════════════════════════════════════════════════════════════════
  function mount(target, options) {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el || el.nodeType !== 1) { warn('mount(): element not found'); return null; }
    var o = options ? extend(optionsFrom(el), options) : optionsFrom(el);

    if (!TYPES[o.type]) { warn('data-planit must be one of: rsvp, join, event, discover (got "' + o.type + '")'); return null; }
    if (o.type !== 'discover' && !SLUG_RE.test(o.event || '')) { warn('Missing or invalid data-event on a "' + o.type + '" widget. Copy the event id from your PlanIt embed settings.'); return null; }
    if (el.getAttribute('data-planit-mounted')) return null;
    el.setAttribute('data-planit-mounted', o.type);

    if (o.type === 'join') return mountButton(el, o);
    if (o.type === 'rsvp' && oneOf(o.view, ['button', 'form'], 'button') === 'button') return mountButton(el, o);
    return mountFrame(el, o);
  }

  function scan(root) {
    var list = (root || document).querySelectorAll(SELECTOR + ':not([data-planit-mounted])');
    for (var i = 0; i < list.length; i++) { try { mount(list[i]); } catch (err) { warn('could not render a widget: ' + err.message); } }
  }

  // "Bring your own button": <a href="…" data-planit-open="rsvp" data-event="slug">Reserve a seat</a>
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target && e.target.closest ? e.target.closest('[data-planit-open]') : null;
    if (!t) return;
    var kind = t.getAttribute('data-planit-open'), slug = t.getAttribute('data-event');
    if (!SLUG_RE.test(slug || '')) { warn('data-planit-open needs data-event="your-event-id"'); return; }
    if (kind === 'rsvp') { e.preventDefault(); openRsvp(slug, optionsFrom(t), t); }
    else if (kind === 'join') { e.preventDefault(); openJoin(slug, { mode: t.getAttribute('data-mode') }, t); }
  });

  var api = window.PlanIt = {
    __loader: true,
    version: PROTOCOL,
    origin: ORIGIN,
    mount: mount, embed: mount, scan: scan,
    rsvp: function (slug, o) { return openRsvp(slug, o); },
    join: function (slug, o) { return openJoin(slug, o); },
    close: closeModal,
    on: on, off: off
  };

  // Pick up placeholders now, when the DOM is ready, and whenever a site builder / SPA adds one later.
  function boot() {
    scan();
    if (window.MutationObserver && document.body) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return; queued = true;
        (window.requestAnimationFrame || setTimeout)(function () { queued = false; scan(); });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
