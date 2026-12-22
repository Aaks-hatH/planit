import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CheckCircle2, DoorOpen, Plus, UtensilsCrossed, X } from 'lucide-react';
import { listSavedEvents, forgetSavedEvent, saveEventMeta } from '../utils/offlineEvent';

// The Mac app's own front screen: your events and the door, no marketing page.
const VENUE = [['floor', 'Floor'], ['server', 'Server'], ['kitchen', 'Kitchen screen'], ['wait', 'Wait board']];
const chip = 'rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100';
const path = (e) => (e.subdomain ? `/e/${e.subdomain}` : `/event/${e.id}`);

export default function MacHome() {
  const navigate = useNavigate();
  const [events, setEvents] = useState(() => listSavedEvents(50));
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const open = (ev) => {
    ev.preventDefault();
    const found = link.match(/\/(e|event)\/([\w-]+)(\/(?:checkin|floor|server|kitchen|wait))?/);
    // A venue link ending in /floor is remembered, so its floor buttons show next time.
    if (found?.[3] === '/floor') saveEventMeta(found[2], { id: found[2], eventType: 'table-service', title: found[2], subdomain: found[1] === 'e' ? found[2] : '' });
    if (found) navigate(`/${found[1]}/${found[2]}${found[3] || ''}`);
    else if (/^[a-f0-9]{24}$/i.test(link.trim())) navigate(`/event/${link.trim()}`);
    else setError('Paste the full event link, such as planitapp.onrender.com/event/…');
  };
  const side = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm';

  return (
    <div className="flex h-screen select-none bg-blue-50 font-sans text-neutral-900">
      <nav className="flex w-52 flex-shrink-0 flex-col gap-1 bg-blue-700 p-3 text-white">
        <p className="px-3 pb-3 pt-1 font-display text-lg font-bold">PlanIt</p>
        <span aria-current="page" className={`${side} bg-white font-semibold text-blue-700`}><CalendarDays size={16} /> Events</span>
        <button type="button" className={`${side} hover:bg-neutral-800`} onClick={() => navigate('/?new=1')}><Plus size={16} /> New event</button>
        <button type="button" className={`${side} hover:bg-neutral-800`} onClick={() => navigate('/?new=1&mode=table-service')}><UtensilsCrossed size={16} /> New table service venue</button>
      </nav>

      <main className="flex-1 overflow-y-auto p-8">
        <h1 className="font-display text-2xl font-bold">Events on this Mac</h1>
        <form onSubmit={open} className="mt-4 flex max-w-2xl gap-2">
          <input value={link} onChange={(e) => { setLink(e.target.value); setError(''); }} aria-label="Event link" placeholder="Paste an event link to open it"
            className="min-w-0 flex-1 select-text rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
          <button type="submit" className="rounded-md bg-neutral-900 px-4 text-sm font-semibold text-white">Open</button>
        </form>
        {error && <p role="alert" className="mt-2 text-sm text-amber-700">{error}</p>}

        {events.length === 0 ? (
          <p className="mt-10 text-sm text-neutral-500">No events yet. Paste a link above, or choose New event.</p>
        ) : (
          <ul className="mt-6 max-w-2xl space-y-3">
            {events.map((e) => (
              <li key={e.id} className={`flex flex-wrap items-center gap-2 rounded-xl border-l-8 bg-white p-4 shadow-md ${e.eventType === 'table-service' ? 'border-orange-500' : 'border-blue-500'}`}>
                <button type="button" onClick={() => navigate(e.eventType === 'table-service' ? `${path(e)}/floor` : path(e))} className="min-w-[10rem] flex-1 truncate text-left font-medium hover:text-blue-600">{e.title || e.subdomain || 'Event'}</button>
                <button type="button" onClick={() => navigate(`${path(e)}/get-ready`)} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"><CheckCircle2 size={16} /> Get ready</button>
                {e.eventType === 'table-service' ? VENUE.map(([page, label]) => (
                  <button key={page} type="button" className={chip}
                    onClick={() => (page === 'kitchen' || page === 'wait' ? window.open(`${path(e)}/${page}`, '_blank') : navigate(`${path(e)}/${page}`))}>{label}</button>
                )) : (
                  <button type="button" onClick={() => navigate(`${path(e)}/checkin`)} className={`${chip} flex items-center gap-1.5`}><DoorOpen size={14} /> Check-in</button>
                )}
                <button type="button" aria-label={`Remove ${e.title || 'event'} from this list`} onClick={() => { forgetSavedEvent(e.id); setEvents(listSavedEvents(50)); }} className="p-2 text-neutral-500 hover:text-neutral-900"><X size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
