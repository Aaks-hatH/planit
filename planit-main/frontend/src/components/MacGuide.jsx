import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Front desk setup, done on the real event page. Only shown inside the Mac app.
const STEPS = [
  { title: 'Find a guest', body: 'Type a name in the highlighted search box.', target: 'search' },
  { title: 'Check someone in', body: 'Check in a guest from the list. This is a real check-in, so add a test guest if nobody has arrived.', target: 'guests' },
  { title: 'Show guests their table', body: 'Connect a second screen, then turn on the welcome screen.', action: 'welcome', button: 'Turn on welcome screen' },
  { title: 'Test your badge printer', body: 'Choose the printer in the Front Desk menu, then print a test.', action: 'badge', button: 'Print test badge' },
  { title: 'Lock the door station', body: 'Door mode keeps this Mac on check-in until someone enters your staff PIN.', action: 'door', button: 'Set PIN and lock' },
];
const KEY = 'planit_mac_guide_step';
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

export default function MacGuide() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [step, setStep] = useState(read);
  const current = STEPS[step];
  const onCheckin = /^\/(event|e)\/[^/]+\/checkin\/?$/.test(pathname);
  const eventId = pathname.match(/^\/event\/([^/]+)\/?$/)?.[1];

  useEffect(() => { try { localStorage.setItem(KEY, step); } catch { /* private mode */ } }, [step]);

  useEffect(() => {
    const restart = () => setStep(0);
    const typed = (e) => { if (step === 0 && e.target.dataset?.guide === 'search' && e.target.value.length > 1) setStep(1); };
    const admitted = () => setStep((s) => (s <= 1 ? 2 : s));
    window.addEventListener('planit-guide', restart);
    window.addEventListener('planit-checked-in', admitted);
    document.addEventListener('input', typed);
    return () => {
      window.removeEventListener('planit-guide', restart);
      window.removeEventListener('planit-checked-in', admitted);
      document.removeEventListener('input', typed);
    };
  }, [step]);

  if (!window.planitMac?.guide || !current || !(onCheckin || eventId)) return null;

  const run = () => { window.planitMac.tour(current.action); setStep(step + 1); };
  const primary = 'mt-3 w-full rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-neutral-950 hover:bg-emerald-400';

  return (
    <aside aria-label="Front desk setup" className="fixed bottom-4 left-4 z-40 w-72 rounded-2xl bg-neutral-900 p-4 text-neutral-100 shadow-xl">
      {onCheckin && current.target && (
        <style>{`[data-guide="${current.target}"]{outline:3px solid #10b981;outline-offset:3px}`}</style>
      )}
      <div className="flex gap-1" role="img" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => <span key={s.title} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-emerald-500' : 'bg-neutral-700'}`} />)}
      </div>
      <h2 className="mt-3 text-base font-bold">{onCheckin ? current.title : 'Set up your front desk'}</h2>
      <p className="mt-1 text-sm text-neutral-400">{onCheckin ? current.body : 'Practise on this event’s check-in page. It takes five short steps.'}</p>
      {!onCheckin && <button type="button" className={primary} onClick={() => navigate(`/event/${eventId}/checkin`)}>Open check-in</button>}
      {onCheckin && current.action && <button type="button" className={primary} onClick={run}>{current.button}</button>}
      <div className="mt-3 flex justify-between text-xs text-neutral-400">
        <button type="button" onClick={() => setStep(STEPS.length)}>Close guide</button>
        {onCheckin && <button type="button" onClick={() => setStep(step + 1)}>Skip step</button>}
      </div>
    </aside>
  );
}
