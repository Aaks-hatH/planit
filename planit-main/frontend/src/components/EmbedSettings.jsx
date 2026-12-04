/**
 * EmbedSettings — organizer panel: "Embed on your website".
 *
 *  1. Pick a widget (RSVP button, Join button, event card, inline RSVP form, event listing),
 *     tweak it, watch a live preview, copy the snippet.
 *  2. Control who may embed: master switch + optional list of allowed sites.
 *
 * The snippets and the protocol they speak are documented in docs/embedding.html.
 */
import { useEffect, useMemo, useState } from 'react';
import { Code2, Copy, Check, Globe, Lock, AlertTriangle } from 'lucide-react';
import toast from '../utils/toast';
import { embedAPI } from '../services/api';
import { KINDS, buildSnippets } from '../utils/embedSnippets';
import { readableOn } from '../utils/color';

const card = 'bg-white rounded-2xl border border-neutral-200/80 p-4 sm:p-5';
const label = 'block text-xs font-semibold text-neutral-500 mb-1';
const input = 'w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 bg-white focus:outline-none focus:border-neutral-400';

function Seg({ value, onChange, options, name }) {
  return (
    <div className="inline-flex rounded-lg border border-neutral-200 overflow-hidden" role="radiogroup" aria-label={name}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`px-3 py-1.5 text-xs font-semibold ${value === v ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-500 hover:bg-neutral-50'}`}>{text}</button>
      ))}
    </div>
  );
}

function CopyBox({ title, hint, text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); }
    catch { toast.error('Copy failed — select the text and copy it by hand.'); }
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div><p className="text-xs font-bold text-neutral-800">{title}</p>{hint && <p className="text-[11px] text-neutral-400">{hint}</p>}</div>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-700">
          {done ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}{done ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="text-[11.5px] leading-relaxed bg-neutral-950 text-neutral-100 rounded-xl p-3 overflow-x-auto whitespace-pre-wrap break-all"><code>{text}</code></pre>
    </div>
  );
}

const DEFAULTS = {
  label: '', style: 'solid', size: 'md', accent: '', radius: undefined, mode: undefined, block: false,
  theme: 'auto', bg: 'card', compact: false, cta: 'auto', open: 'modal', show: [],
  events: '', tag: '', limit: 6, layout: 'grid',
};

export default function EmbedSettings({ eventId, slug, isPublic, eventType }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const [kind, setKind] = useState('rsvp-button');
  const [o, setO] = useState(DEFAULTS);
  const set = (patch) => setO((p) => ({ ...p, ...patch }));

  const [enabled, setEnabled] = useState(true);
  const [sites, setSites] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    embedAPI.getSettings(eventId)
      .then((r) => { if (!alive) return; setEnabled(r.data.enabled !== false); setSites((r.data.allowedOrigins || []).join('\n')); setLoaded(true); })
      .catch(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, [eventId]);

  const save = async (patch) => {
    setSaving(true);
    try {
      const r = await embedAPI.updateSettings(eventId, patch);
      setEnabled(r.data.enabled !== false);
      setSites((r.data.allowedOrigins || []).join('\n'));
      toast.success('Embed settings saved');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save embed settings.');
    } finally { setSaving(false); }
  };

  const meta = KINDS.find((k) => k.id === kind);
  const rsvpOnly = eventType === 'rsvpOnly';
  const kinds = KINDS.filter((k) => !(rsvpOnly && k.id === 'join-button'));
  const needsPublic = meta.public && !isPublic;

  const out = useMemo(() => buildSnippets({ origin, kind, slug, o }), [origin, kind, slug, o]);
  const isButton = kind === 'rsvp-button' || kind === 'join-button';
  const accent = o.accent || '#2f5bff';
  const previewLabel = o.label || (kind === 'join-button' ? 'Join the event' : 'RSVP');

  return (
    <div className="space-y-4">
      <div className={card}>
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center flex-shrink-0"><Code2 className="w-[18px] h-[18px]" /></div>
          <div>
            <h3 className="text-sm font-bold text-neutral-900">Embed on your website</h3>
            <p className="text-xs text-neutral-500 mt-0.5">Add this event to any site — your own, Wix, Squarespace, WordPress, Webflow, Notion — by pasting a snippet. Guests never leave your page to RSVP.</p>
          </div>
        </div>

        {!enabled && (
          <div className="mt-3 flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-px" />
            <span>Embedding is switched off. Buttons still work as links, but the pop-up, card and listing won't show on other sites until you switch it back on below.</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2" role="tablist" aria-label="What to embed">
          {kinds.map((k) => (
            <button key={k.id} role="tab" aria-selected={kind === k.id} type="button" onClick={() => setKind(k.id)}
              className={`text-left p-3 rounded-xl border text-xs transition-colors ${kind === k.id ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-300'}`}>
              <span className="block font-bold text-neutral-900">{k.label}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-neutral-500 mt-2">{meta.blurb}</p>

        {needsPublic && (
          <div className="mt-3 flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <Lock className="w-4 h-4 flex-shrink-0 mt-px" />
            <span>This widget only shows <b>public</b> events. Turn on “Public” in <b>General</b> settings (it also lists the event on Discover), or use the RSVP button instead.</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* ── Options ───────────────────────────────────────────────────── */}
        <div className={`${card} space-y-4`}>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Customise</h4>

          {isButton && (
            <>
              <div><label className={label} htmlFor="emb-label">Button text</label>
                <input id="emb-label" className={input} maxLength={40} placeholder={kind === 'join-button' ? 'Join the event' : 'RSVP'} value={o.label} onChange={(e) => set({ label: e.target.value })} /></div>
              <div className="flex flex-wrap gap-4">
                <div><span className={label}>Style</span><Seg name="Style" value={o.style} onChange={(v) => set({ style: v })} options={[['solid', 'Solid'], ['outline', 'Outline'], ['link', 'Link']]} /></div>
                <div><span className={label}>Size</span><Seg name="Size" value={o.size} onChange={(v) => set({ size: v })} options={[['sm', 'S'], ['md', 'M'], ['lg', 'L']]} /></div>
              </div>
              <div><span className={label}>{kind === 'rsvp-button' ? 'When clicked' : 'Opens in'}</span>
                {kind === 'rsvp-button'
                  ? <Seg name="Mode" value={o.mode || 'modal'} onChange={(v) => set({ mode: v })} options={[['modal', 'Pop-up on your site'], ['tab', 'New tab']]} />
                  : <Seg name="Mode" value={o.mode || 'tab'} onChange={(v) => set({ mode: v })} options={[['tab', 'New tab'], ['popup', 'Small window']]} />}
                {kind === 'join-button' && <p className="text-[11px] text-neutral-400 mt-1">The Event Space is a full app (chat, polls, files, camera), so it opens in its own tab or window rather than inside your page.</p>}
              </div>
              <label className="flex items-center gap-2 text-xs text-neutral-700"><input type="checkbox" checked={o.block} onChange={(e) => set({ block: e.target.checked })} /> Full width</label>
            </>
          )}

          {(kind === 'event' || kind === 'discover' || kind === 'rsvp-form') && (
            <div className="flex flex-wrap gap-4">
              <div><span className={label}>Theme</span><Seg name="Theme" value={o.theme} onChange={(v) => set({ theme: v })} options={[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]} /></div>
              {kind !== 'rsvp-form' && <div><span className={label}>Background</span><Seg name="Background" value={o.bg} onChange={(v) => set({ bg: v })} options={[['card', 'Card'], ['transparent', 'Transparent']]} /></div>}
            </div>
          )}

          {kind === 'event' && (
            <>
              <label className="flex items-center gap-2 text-xs text-neutral-700"><input type="checkbox" checked={o.compact} onChange={(e) => set({ compact: e.target.checked })} /> Compact (title, date, place and button only)</label>
              <div><span className={label}>Choose what to show</span>
                <div className="flex flex-wrap gap-1.5">
                  {['cover', 'tags', 'description', 'highlights', 'agenda', 'faq', 'host', 'links', 'spots'].map((k) => {
                    const on = !o.show.length || o.show.includes(k);
                    return (
                      <button key={k} type="button" aria-pressed={on}
                        onClick={() => {
                          const all = ['cover', 'tags', 'description', 'highlights', 'agenda', 'faq', 'host', 'links', 'spots'];
                          const base = o.show.length ? o.show : all;
                          const next = base.includes(k) ? base.filter((x) => x !== k) : [...base, k];
                          // Always keep the essentials; an explicit list replaces the defaults entirely.
                          const withCore = ['title', 'tagline', 'date', 'location', 'countdown', 'sections', ...next.filter((x) => !['title', 'tagline', 'date', 'location', 'countdown', 'sections'].includes(x))];
                          set({ show: next.length === all.length ? [] : withCore });
                        }}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${on ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-neutral-400 border-neutral-200'}`}>{k}</button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {(kind === 'event' || kind === 'discover') && (
            <div><span className={label}>Button on the {kind === 'event' ? 'card' : 'cards'}</span>
              <Seg name="Button" value={o.cta} onChange={(v) => set({ cta: v })} options={[['auto', 'Automatic'], ['rsvp', 'RSVP'], ['join', 'Join'], ['none', 'None']]} />
              <p className="text-[11px] text-neutral-400 mt-1">Automatic follows the button you chose on your landing page.</p></div>
          )}

          {kind === 'discover' && (
            <>
              <div><label className={label} htmlFor="emb-events">Which events</label>
                <input id="emb-events" className={input} placeholder={`${slug}, another-event-1a2b  (leave empty for every public event)`} value={o.events} onChange={(e) => set({ events: e.target.value })} />
                <p className="text-[11px] text-neutral-400 mt-1">Event ids separated by commas. Only public events appear.</p></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={label} htmlFor="emb-tag">Only tag</label><input id="emb-tag" className={input} maxLength={30} value={o.tag} onChange={(e) => set({ tag: e.target.value })} placeholder="e.g. music" /></div>
                <div><label className={label} htmlFor="emb-limit">How many</label><input id="emb-limit" type="number" min={1} max={24} className={input} value={o.limit} onChange={(e) => set({ limit: Math.min(24, Math.max(1, parseInt(e.target.value, 10) || 6)) })} /></div>
              </div>
              <div><span className={label}>Layout</span><Seg name="Layout" value={o.layout} onChange={(v) => set({ layout: v })} options={[['grid', 'Grid'], ['list', 'List']]} /></div>
            </>
          )}

          <div className="flex items-end gap-3">
            <div><label className={label} htmlFor="emb-accent">Accent colour</label>
              <input id="emb-accent" type="color" value={o.accent || '#2f5bff'} onChange={(e) => set({ accent: e.target.value })} className="h-9 w-14 rounded-lg border border-neutral-200 bg-white p-1" /></div>
            {o.accent && <button type="button" className="text-xs text-neutral-500 underline pb-2" onClick={() => set({ accent: '' })}>Use my event's colour</button>}
          </div>
        </div>

        {/* ── Preview ───────────────────────────────────────────────────── */}
        <div className={card}>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Preview</h4>
          <div className="rounded-xl bg-neutral-100 p-4 min-h-[140px] flex items-start justify-center">
            {isButton ? (
              <span
                className={`inline-flex items-center justify-center font-semibold ${o.block ? 'w-full' : ''}`}
                style={{
                  fontSize: { sm: 13, md: 15, lg: 17 }[o.size], padding: { sm: '8px 14px', md: '11px 20px', lg: '14px 28px' }[o.size], borderRadius: 10,
                  border: `2px solid ${o.style === 'link' ? 'transparent' : accent}`,
                  background: o.style === 'solid' ? accent : 'transparent',
                  color: o.style === 'solid' ? readableOn(accent) : accent,
                  textDecoration: o.style === 'link' ? 'underline' : 'none',
                }}>{previewLabel}</span>
            ) : needsPublic && kind !== 'rsvp-form' ? (
              <p className="text-xs text-neutral-500 self-center">Make the event public to preview this widget.</p>
            ) : (
              <iframe key={out.previewUrl} title="Embed preview" src={out.previewUrl} className="w-full bg-transparent" style={{ height: kind === 'discover' ? 460 : 560, border: 0 }} />
            )}
          </div>
          <p className="text-[11px] text-neutral-400 mt-2">The pop-up and live status (“Join waitlist”, “Event full”) appear on your site once the snippet is pasted.</p>
        </div>
      </div>

      {/* ── Snippets ───────────────────────────────────────────────────── */}
      <div className={`${card} space-y-4`}>
        <CopyBox title="Paste into your page's HTML" hint="Works in any site builder with a “custom code” or “embed” block." text={out.script} />
        {isButton && (
          <CopyBox
            title="Use your own button or link instead"
            hint="Any element with data-planit-open opens the pop-up. Keep your own design."
            text={kind === 'rsvp-button'
              ? `<a href="${origin}/rsvp/${slug}" data-planit-open="rsvp" data-event="${slug}">Reserve my spot</a>\n<script async src="${origin}/embed.js"></script>`
              : `<a href="${origin}/e/${slug}" data-planit-open="join" data-event="${slug}">Enter the event</a>\n<script async src="${origin}/embed.js"></script>`}
          />
        )}
        {out.iframe && <CopyBox title="No JavaScript? Plain iframe" hint="Fixed height, scrolls inside. Can't open the RSVP pop-up or resize itself." text={out.iframe} />}
        <CopyBox title="Plain link" hint="For email, social bios, QR codes." text={out.link} />
      </div>

      {/* ── Who may embed ──────────────────────────────────────────────── */}
      <div className={`${card} space-y-3`}>
        <div className="flex items-start gap-3">
          <Globe className="w-5 h-5 text-neutral-400 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-bold text-neutral-900">Who can embed this event</h4>
            <p className="text-xs text-neutral-500">Applies to the pop-up, event card, listing and inline form. Buttons always work as plain links.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
            <input type="checkbox" checked={enabled} disabled={!loaded || saving} onChange={(e) => save({ enabled: e.target.checked })} />
            Allow embedding
          </label>
        </div>
        <div className={enabled ? '' : 'opacity-50 pointer-events-none'}>
          <label className={label} htmlFor="emb-sites">Only these sites <span className="font-normal text-neutral-400">(one per line — leave empty to allow any site)</span></label>
          <textarea id="emb-sites" rows={3} className={`${input} font-mono text-xs`} placeholder={'https://www.yourband.com\nhttps://*.yourcompany.com'} value={sites} onChange={(e) => setSites(e.target.value)} />
          <div className="mt-2 flex items-center gap-3">
            <button type="button" disabled={!loaded || saving} onClick={() => save({ allowedOrigins: sites.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean) })}
              className="px-3 py-2 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-700 disabled:opacity-50">Save allowed sites</button>
          </div>
        </div>
      </div>
    </div>
  );
}
