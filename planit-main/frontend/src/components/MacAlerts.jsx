import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { eventAPI } from '../services/api';
import { canSetup, confirm, getRole, inMac, run, useMacState } from '../utils/macSetup';
import '../styles/getready.css';

// true or false once known. A 4xx answer still means the server was reached.
export function useConnection(base) {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    const [, kind, id] = base?.match(/^\/(e|event)\/([^/]+)/) || [];
    if (!inMac() || !id) return undefined;
    let live = true;
    const ping = () => (kind === 'e' ? eventAPI.getBySubdomain(id) : eventAPI.getPublicInfo(id))
      .then(() => live && setOnline(true))
      .catch((e) => live && setOnline(!!e?.response && e.response.status < 500));
    const offline = () => setOnline(false);
    ping();
    const timer = setInterval(ping, 20000);
    window.addEventListener('offline', offline);
    window.addEventListener('online', ping);
    return () => { live = false; clearInterval(timer); window.removeEventListener('offline', offline); window.removeEventListener('online', ping); };
  }, [base]);
  return online;
}

const LABEL = { sent: 'Sent to printer', failed: 'Did not print', off: 'Not printed', printing: 'Printing…', done: 'Closed' };

// Warnings on event pages, inside the Mac app only.
function Alerts() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const match = pathname.match(/^(\/(?:event|e)\/[^/]+)(?:\/([\w-]+))?\/?$/);
  const base = match?.[1];
  const page = match?.[2] || '';
  const state = useMacState();
  const online = useConnection(base);
  const [show, setShow] = useState(false);
  const mine = base && getRole()?.base === base ? getRole().role : null;

  useEffect(() => {
    // The app menu's "Get Ready" (and the old guide item) sends this event.
    const open = () => base && navigate(`${base}/get-ready`);
    const admitted = () => base && confirm(`checkin:${base}`, '', 'app');
    window.addEventListener('planit-guide', open);
    window.addEventListener('planit-checked-in', admitted);
    return () => { window.removeEventListener('planit-guide', open); window.removeEventListener('planit-checked-in', admitted); };
  }, [base, navigate]);

  if (!base || ['wait', 'table', 'reserve', 'get-ready', 'login'].includes(page)) return null;
  const full = canSetup() && state && !state.old;
  const jobs = full ? state.jobs : [];
  const kitchenMac = mine === 'kitchen' || page === 'kitchen';
  const failed = jobs.filter((j) => j.status === 'failed');
  const skipped = kitchenMac ? jobs.filter((j) => j.status === 'off') : [];
  const kitchenOpen = full && state.screens.includes(`${base}/kitchen`);

  return (
    <>
      <div className="gr-alerts">
        {online === false && <div className="gr-alert bad" role="alert">Connection lost. New orders and check-ins from other devices are not arriving. What you see may be out of date.</div>}
        {failed.map((j) => (
          <div key={j.key} className="gr-alert bad" role="alert">
            <span>Ticket did not print. Tell the kitchen: table {j.table}, {j.qty} × {j.item}{j.diet.length ? `. ALLERGY: ${j.diet.join(', ')}` : ''}</span>
            <span><button type="button" onClick={() => run('reprint', j.key)}>Print again</button>{' '}<button type="button" onClick={() => run('told', j.key)}>I told the kitchen</button></span>
          </div>
        ))}
        {full && state.badgeError && (
          <div className="gr-alert bad" role="alert">
            <span>Badge did not print for {state.badgeError.name}: {state.badgeError.reason}</span>
            <span><button type="button" onClick={() => run('retryBadge')}>Print it again</button>{' '}<button type="button" onClick={() => run('clearBadge')}>Dismiss</button></span>
          </div>
        )}
        {full && kitchenMac && !state.tickets && <div className="gr-alert" role="alert">Kitchen ticket printing is off.<button type="button" onClick={() => run('set', { tickets: true })}>Turn printing on</button></div>}
        {full && mine === 'door' && page === 'checkin' && !state.print && <div className="gr-alert" role="alert">Badge printing is off.<button type="button" onClick={() => run('set', { print: true })}>Turn printing on</button></div>}
        {full && mine === 'kitchen' && !kitchenOpen && <div className="gr-alert bad" role="alert">The kitchen screen is closed. Tickets are not printing.<button type="button" onClick={() => window.open(`${base}/kitchen`, 'planit-kitchen')}>Open kitchen screen</button></div>}
        {skipped.length > 0 && <div className="gr-alert" role="alert">{skipped.length} order(s) not printed.<button type="button" onClick={() => setShow(true)}>See them</button></div>}
      </div>

      {!window.opener && !state?.door && (
        <div className="gr-pill">
          {jobs.length > 0 && <button type="button" aria-expanded={show} onClick={() => setShow(!show)}>Tickets</button>}
          <Link to={`${base}/get-ready`}>Get ready</Link>
        </div>
      )}
      {window.opener && jobs.length > 0 && <div className="gr-pill"><button type="button" aria-expanded={show} onClick={() => setShow(!show)}>Tickets</button></div>}
      {show && (
        <aside className="gr-drawer" aria-label="Recent tickets">
          <b>Recent tickets</b>
          {[...jobs].reverse().slice(0, 30).map((j) => (
            <div key={j.key} className={`gr-row ${j.status === 'sent' ? 'ok' : ''}`}>
              <span>Table {j.table}, {j.qty} × {j.item}<br /><small>{LABEL[j.status]}{j.diet.length ? ` · Allergy: ${j.diet.join(', ')}` : ''}</small></span>
              <button type="button" disabled={j.status === 'printing'} onClick={() => run('reprint', j.key)}>{j.status === 'off' ? 'Print' : 'Print again'}</button>
            </div>
          ))}
          <button type="button" className="gr-btn" onClick={() => setShow(false)}>Close</button>
        </aside>
      )}
    </>
  );
}

export default function MacAlerts() {
  return inMac() ? <Alerts /> : null;
}
