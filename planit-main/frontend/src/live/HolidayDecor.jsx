/* String lights along the top of the page in the colours of the current celebration, with an off switch. */
import { PartyPopper } from 'lucide-react';
import { HOLIDAYS } from './holidays';
import './live.css';

export default function HolidayDecor({ holiday, on, onToggle }) {
  const h = HOLIDAYS[holiday];
  if (!h) return null;
  return (
    <>
      {on && (
        <div className="live-lights" aria-hidden="true">
          {Array.from({ length: 48 }, (_, i) => <i key={i} style={{ '--c': h.colors[i % h.colors.length], '--d': `${(i % 4) * -0.6}s`, '--y': `${Math.round(Math.sin(((i % 8) / 8) * Math.PI) * 12)}px` }} />)}
        </div>
      )}
      <button type="button" className="live-toggle" aria-pressed={on} onClick={onToggle}
        aria-label={`${h.name} decorations`} title={on ? `Turn off ${h.name} decorations` : `Turn on ${h.name} decorations`}>
        <PartyPopper size={17} />
      </button>
    </>
  );
}

/* A hat for the logo, for the holidays that have one. */
export function HolidayHat({ holiday }) {
  const hat = HOLIDAYS[holiday]?.hat;
  if (!hat) return null;
  return (
    <svg className="live-hat" viewBox="0 0 30 24" aria-hidden="true">
      {hat === 'santa' && <><path d="M4 19C5 8 12 2 23 3c-2 3-1 6 3 8 1 3 1 6 0 8z" fill="#d62839" /><rect x="2" y="16.5" width="26" height="6" rx="3" fill="#fff" /><circle cx="24.5" cy="4" r="3.6" fill="#fff" /></>}
      {hat === 'witch' && <><path d="M8 19L17 2l5 17z" fill="#1a1424" /><rect x="10" y="14" width="11" height="3" fill="#8a4bd6" /><ellipse cx="15" cy="20" rx="14" ry="3" fill="#1a1424" /></>}
      {hat === 'party' && <><path d="M7 21L15 3l8 18z" fill="#8a4bd6" /><path d="M10 14h10M12 10h6" stroke="#ffd34d" strokeWidth="2.5" /><circle cx="15" cy="3" r="3" fill="#ffd34d" /></>}
    </svg>
  );
}
