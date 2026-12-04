/**
 * EmbedFrame — the chromeless shell every embedded widget renders inside.
 *
 * Applies the theme/accent/radius the host asked for (utils/embed.js validates them), keeps the
 * host's <iframe> exactly as tall as the content, and tells the host when the page is ready.
 * No nav, footer, consent banner or install prompt: the host site owns the page around it.
 */
import { useEffect, useState } from 'react';
import { embedParams, useAutoResize, postToHost } from '../../utils/embed';
import { readableOn, textOnLight } from '../../utils/color';
import './embed.css';

const prefersDark = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;

function useTheme(pref) {
  const [dark, setDark] = useState(prefersDark);
  useEffect(() => {
    if (pref !== 'auto' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = (e) => setDark(e.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [pref]);
  return pref === 'auto' ? (dark ? 'dark' : 'light') : pref;
}

/**
 * @param {string}  [accent]         fallback accent (the event's own colour); the host's `accent` param wins
 * @param {string}  [themeOverride]  'light' | 'dark' — used by widgets whose look comes from the event itself
 * @param {boolean} [ready]          flip to true once content has rendered; sends `ready` to the host
 */
export default function EmbedFrame({ accent, themeOverride, ready = true, children, className = '' }) {
  const p = embedParams();
  const theme = useTheme(themeOverride ? 'x' : p.theme);
  const resolved = themeOverride || theme;
  const color = p.accent || accent || '#2f5bff';
  const ref = useAutoResize(true);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('pe-embed');
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => { html.classList.remove('pe-embed'); meta.remove(); };
  }, []);

  useEffect(() => { if (ready) postToHost('ready'); }, [ready]);

  const style = {
    '--pe-accent': color,
    '--pe-on-accent': readableOn(color),
    '--pe-accent-text': resolved === 'light' ? (textOnLight(color) || color) : color,
    '--pe-radius': `${p.radius}px`,
  };

  return (
    <main ref={ref} className={`pe-root ${className}`} data-theme={resolved} data-bg={p.bg} style={style}>
      {children}
    </main>
  );
}
