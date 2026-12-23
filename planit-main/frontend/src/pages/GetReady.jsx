import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Printer, DoorOpen, ChefHat, ClipboardList, Monitor, Camera, Lock, UserCheck, LayoutGrid, Clock, PartyPopper } from 'lucide-react';
import { canSetup, confirm, getRole, inMac, run, saveRole, testedOk, useMacState } from '../utils/macSetup';
import { useConnection } from '../components/MacAlerts';
import { useVenue } from '../utils/venue';
import '../styles/getready.css';

const ROLES = {
  host: ['Host stand', 'Seat parties and manage the wait', LayoutGrid],
  door: ['Front door', 'Check guests in and print badges', DoorOpen],
  kitchen: ['Kitchen', 'Print order tickets and show the kitchen screen', ChefHat],
  manager: ['Manager', 'Look after the floor, the team and the door', ClipboardList],
};
// Venues and events are different jobs, so they never share roles or steps.
const rolesFor = (venue) => (venue ? ['host', 'kitchen', 'manager'] : ['door', 'manager']);
const stepsFor = (role, venue) => {
  if (venue) return role === 'host' ? ['floor', 'wait', 'camera'] : role === 'kitchen' ? ['ticket', 'kitchen'] : ['floor', 'server', 'wait', 'kitchen'];
  return role === 'door' ? ['badge', 'welcome', 'checkin', 'camera', 'door'] : ['checkin', 'door'];
};

// name, icon, heading, explanation, help article
const STEPS = {
  badge: ['Badge printing', Printer, 'Set up name badges', 'Turn the printer on and load labels first.', 'mac-printing'],
  welcome: ['Guest welcome screen', Monitor, 'Greet guests on a second screen', 'Connect a screen facing your guests, then show a test guest.', 'mac-welcome'],
  checkin: ['Practice check-in', UserCheck, 'Check in a practice guest', 'This saves a real check-in, so use a guest named Test. Come back with the Get ready button.', 'mac-checkin'],
  camera: ['QR scanner camera', Camera, 'Test the camera', 'Hold any QR code up to the Mac.', 'mac-camera'],
  door: ['Door lock (optional)', Lock, 'Lock the door station', 'Set a staff PIN. Then unlock once with Command, Shift and D to prove you know it.', 'mac-door'],
  ticket: ['Kitchen tickets', Printer, 'Set up kitchen tickets', 'Use an 80 mm receipt printer.', 'mac-kitchen'],
  kitchen: ['Kitchen screen', ChefHat, 'Open the kitchen screen', 'Keep it open all service. Tickets only print while it is open.', 'mac-kitchen'],
  floor: ['Floor plan', LayoutGrid, 'Check the floor plan', 'Tables and numbers should match the room.', 'ts-floor'],
  server: ['Server view', ClipboardList, 'Try the server view', 'This is what your servers use.', 'ts-overview'],
  wait: ['Wait board', Clock, 'Show the wait board', 'Guests can see this, so put it where they wait.', 'ts-waitlist'],
};
const FIX = {
  none: 'Check the printer is on, has paper and is connected. Open its queue on the Mac and remove stuck jobs. Then print again.',
  bad: 'Check the paper matches the size you chose and the roll is the right way up. Then print again.',
  other: 'Check the cable and your connection, reopen it and try again. The help article below covers each case.',
};

export default function GetReady() {
  const base = useLocation().pathname.replace(/\/get-ready\/?$/, '');
  const navigate = useNavigate();
  const state = useMacState();
  const online = useConnection(base);
  const { venue, failed, retry } = useVenue(base);
  const [picked, setRole] = useState(() => (getRole()?.base === base ? getRole().role : null));
  // A role saved for the wrong kind of event is ignored.
  const role = venue !== undefined && rolesFor(venue).includes(picked) ? picked : null;
  const [at, setAt] = useState(null); // step id, or null for the readiness list
  const [asking, setAsking] = useState(false);
  const [fix, setFix] = useState('');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({});
  const video = useRef(null);
  const stream = useRef(null);

  const stopCamera = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => stopCamera, []);
  const go = (next) => { stopCamera(); setAt(next); setAsking(false); setFix(''); setDraft({}); };

  if (!inMac()) return <Navigate to={base} replace />;
  if (venue === undefined && failed) return <div className="gr"><div style={{ padding: 24 }}><p>Cannot reach PlanIt to load this event.</p><button type="button" className="gr-btn go" onClick={retry}>Try again</button></div></div>;
  if (!state || venue === undefined) return <div className="gr"><p style={{ padding: 24 }}>Checking this Mac…</p></div>;

  const old = !canSetup();
  const list = role ? stepsFor(role, venue) : [];
  const testKey = (id) => (['badge', 'ticket', 'door', 'camera'].includes(id) ? id : `${id}:${base}`);
  const sig = (id) => (old ? '' : id === 'badge' ? `${state.printer}|${state.size}` : id === 'ticket' ? state.ticketPrinter : '');
  // Green only for what PlanIt can see now, or what the person confirmed.
  const status = (id) => {
    if (id === 'kitchen' && !old) {
      const open = state.screens.includes(`${base}/kitchen`);
      const fresh = Object.values(state.kitchenAt).some((t) => Date.now() - t < 30000);
      return open && fresh ? { ok: true, note: 'PlanIt checked: open and receiving' } : { note: open ? 'Open, but not receiving orders yet' : 'Not open' };
    }
    const t = testedOk(state, testKey(id), sig(id));
    if (!t) return { note: 'Not tested yet' };
    if (!old && id === 'badge' && !state.print) return { note: 'Badge printing is off' };
    if (!old && id === 'ticket' && !state.tickets) return { note: 'Ticket printing is off' };
    if (!old && id === 'welcome' && !state.welcome) return { note: 'Welcome screen is closed' };
    return { ok: true, note: t.how };
  };
  const nextOf = (id) => list[list.indexOf(id) + 1] || null;
  const attempt = async (work) => {
    setBusy(true); setFix('');
    try {
      const r = await work();
      if (r && r.ok === false) setFix(r.reason ? `${r.reason}. ${FIX.none}` : FIX.other); else setAsking(true);
    } catch (e) { setFix(`${e.message}. ${FIX.other}`); }
    setBusy(false);
  };
  const open = (page, name) => window.open(`${base}/${page}`, name);

  const test = {
    badge: ['Print test badge', () => (old ? window.planitMac.tour?.('badge') : run('testBadge'))],
    ticket: ['Print test ticket', () => {
      if (!old) return run('testTicket');
      // Older apps print new orders only: send an empty list first, then one marked TEST.
      const id = `test-${Date.now()}`;
      window.planitMac.kitchen?.(id, []);
      window.planitMac.kitchen?.(id, [{ tableLabel: 'TEST', orders: [{ id, itemName: 'TEST TICKET, DO NOT COOK', status: 'pending', dietary: ['Sample peanut allergy'] }] }]);
      return undefined;
    }],
    welcome: ['Show a test guest', () => (old ? window.planitMac.tour?.('welcome') : run('welcomeTest'))],
    checkin: ['Open check-in', () => { navigate(`${base}/checkin`); }],
    camera: ['Test camera', async () => {
      stopCamera();
      stream.current = await navigator.mediaDevices.getUserMedia({ video: true });
      if (video.current) video.current.srcObject = stream.current;
    }],
    door: ['Set PIN and lock', () => (old ? window.planitMac.tour?.('door') : run('door', `${base}/checkin`))],
    kitchen: ['Open kitchen screen', () => { open('kitchen', 'planit-kitchen'); }],
    floor: ['Open floor plan', () => { open('floor', 'planit-floor'); }],
    server: ['Open server view', () => { open('server', 'planit-server'); }],
    wait: ['Open wait board', () => { open('wait', 'planit-wait'); }],
  };

  const answer = async (yes, why) => {
    await confirm(testKey(at), sig(at), 'you', yes);
    if (yes) return go(nextOf(at));
    setAsking(false); setFix(FIX[why]);
    return undefined;
  };

  const printing = at === 'badge' || at === 'ticket';
  const chosen = at === 'badge' ? { printer: draft.printer ?? state.printer, size: draft.size ?? state.size } : { ticketPrinter: draft.ticketPrinter ?? state.ticketPrinter };
  const printerKey = at === 'badge' ? 'printer' : 'ticketPrinter';
  const isOn = at === 'badge' ? state.print && !draft.printer && !draft.size : state.tickets && !draft.ticketPrinter;
  const required = list.filter((id) => id !== 'door');
  const left = required.filter((id) => !status(id).ok).length + (online ? 0 : 1);
  const done = role && !at && !left;
  const [, Icon, heading, text, article] = at ? STEPS[at] : [];

  return (
    <div className={`gr gr-${role || 'door'}`}>
      <header className="gr-head"><div>
        <button type="button" onClick={() => navigate('/')}>All events</button>
        {role && <button type="button" onClick={() => { setRole(null); saveRole(null); go(null); }}>Change what this Mac does</button>}
        {at && <button type="button" onClick={() => go(null)}>Readiness list</button>}
        <h1>{!role ? 'What is this Mac for?' : at ? heading : done ? `${ROLES[role][0]} is ready!` : 'Get ready for your event'}</h1>
        {at && <div className="gr-dots" role="img" aria-label={`Step ${list.indexOf(at) + 1} of ${list.length}`}>{list.map((id, i) => <i key={id} className={i <= list.indexOf(at) ? 'on' : ''} />)}</div>}
      </div></header>

      <main className="gr-main">
        <div className="gr-card">
          {old && <div className="gr-box warn" style={{ margin: '0 0 1rem' }}>This copy of the Mac app is older. To choose printers and turn printing on, use Front Desk in the menu bar, then update PlanIt (PlanIt menu, Check for Updates).</div>}

          {!role && rolesFor(venue).map((k) => [k, ROLES[k]]).map(([k, [title, sub, RoleIcon]]) => (
            <button key={k} type="button" className={`gr-btn gr-role ${k}`} onClick={() => { setRole(k); saveRole({ role: k, base }); go(stepsFor(k, venue)[0]); }}>
              <RoleIcon size={36} aria-hidden="true" /><span>{title}<small>{k === 'manager' && !venue ? 'Look after the door and check-in' : sub}</small></span>
            </button>
          ))}

          {role && at && (
            <>
              <div className="gr-icon"><Icon size={38} aria-hidden="true" /></div>
              <p>{text}</p>
              {printing && !old && (
                <>
                  <label>Printer
                    <select value={chosen[printerKey]} onChange={(e) => setDraft({ ...draft, [printerKey]: e.target.value })}>
                      <option value="">The Mac’s default printer</option>
                      {state.printers.map((p) => <option key={p.name} value={p.name}>{p.label}</option>)}
                    </select>
                  </label>
                  {at === 'badge' && <label>Badge size<select value={chosen.size} onChange={(e) => setDraft({ ...draft, size: e.target.value })}>{state.sizes.map((s) => <option key={s}>{s}</option>)}</select></label>}
                  {!state.printers.length && <div className="gr-box bad">No printer found. Add one in System Settings, Printers and Scanners.</div>}
                  {!isOn && <button type="button" className="gr-btn go" onClick={async () => { await run('set', { ...chosen, [at === 'badge' ? 'print' : 'tickets']: true }); setDraft({}); }}>Use this printer and turn printing on</button>}
                </>
              )}
              {at === 'welcome' && !old && state.displays < 2 && <div className="gr-box warn">Only one screen is connected. Guests need a second one to see this.</div>}
              {at === 'door' && state.door && <div className="gr-box">Door mode is on. Press Command, Shift and D to unlock.</div>}
              {(!printing || old || isOn) && <button type="button" className="gr-btn go" disabled={busy} onClick={() => attempt(test[at][1])}>{busy ? 'Working…' : test[at][0]}</button>}
              {at === 'camera' && <video ref={video} autoPlay muted playsInline aria-label="Camera preview" />}

              {asking && (old || (at !== 'door' && at !== 'kitchen')) && (
                <div className="gr-box" role="status">
                  <b>{printing ? 'Did it print correctly?' : at === 'checkin' ? 'Did the guest show as checked in?' : 'Did it look right?'}</b>
                  <button type="button" className="gr-btn go" onClick={() => answer(true)}>Yes</button>
                  {printing ? (
                    <>
                      <button type="button" className="gr-btn" onClick={() => answer(false, 'none')}>No, nothing came out</button>
                      <button type="button" className="gr-btn" onClick={() => answer(false, 'bad')}>No, it was cut off or blank</button>
                    </>
                  ) : <button type="button" className="gr-btn" onClick={() => answer(false, 'other')}>No</button>}
                </div>
              )}
              {fix && <div className="gr-box bad" role="alert"><b>Try this.</b> {fix}</div>}
              <a className="help" href={`/help/${article}`} target="_blank" rel="noreferrer">How this works and what to do if it fails</a>
              <button type="button" className="gr-btn" onClick={() => go(nextOf(at))}>{status(at).ok ? 'Next' : 'Skip for now'}</button>
            </>
          )}

          {role && !at && (
            <>
              <p>{done ? 'Everything on this list has been checked. Nice work.' : `${left} still to check. A green tick means PlanIt checked it or you told us it worked.`}</p>
              <div className={`gr-row ${online ? 'ok' : ''}`}><span><b>{online ? '✓ ' : ''}Internet connection</b><br />{online ? 'PlanIt checked' : online === false ? 'Cannot reach PlanIt' : 'Checking…'}</span></div>
              {list.map((id) => {
                const s = status(id);
                return (
                  <div key={id} className={`gr-row ${s.ok ? 'ok' : ''}`}>
                    <span><b>{s.ok ? '✓ ' : ''}{STEPS[id][0]}</b><br />{s.note}</span>
                    <button type="button" onClick={() => go(id)}>{s.ok ? 'Test again' : 'Test'}</button>
                  </div>
                );
              })}
              {role === 'kitchen' && <div className="gr-box warn">Printed tickets are a backup, not your only allergy check. Read the kitchen screen and confirm allergies with the server.</div>}
              <button type="button" className="gr-btn go" onClick={() => navigate(!venue ? `${base}/checkin` : `${base}/${role === 'kitchen' ? 'kitchen' : 'floor'}`)}>
                {done ? <><PartyPopper aria-hidden="true" /> Start the event</> : 'Start anyway'}
              </button>
            </>
          )}
        </div>
      </main>
      {done && <div className="gr-party" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) / 12}s`, background: `var(${['--pi-blue-500', '--pi-venue', '--pi-live', '--pi-wait'][i % 4]})` }} />)}</div>}
    </div>
  );
}
