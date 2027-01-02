import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import api from '../services/api';
import TurnstileWidget from '../components/TurnstileWidget';
import RecoveryCodeModal from '../components/RecoveryCodeModal';
import { LEGAL_CHECKS, LEGAL_VERSION } from '../utils/legal';
import { eventKind } from '../utils/eventKind';
import { formatDateInTimezone } from '../utils/timezoneUtils';
import { saveEventMeta } from '../utils/offlineEvent';

/**
 * /allow-event#<token>
 *
 * Opened from the link an admin sends after allowing a creation that spam protection blocked.
 * The event details are read-only: the server builds the event from its own saved copy, and this
 * page only sends the passwords and the consent. Like /organizer-link, the token stays in the URL
 * fragment (never in server logs) and is scrubbed from the address bar once read.
 */
const HELP = 'planit.userhelp@gmail.com';
const readToken = () => (window.location.hash || '').replace(/^#/, '').trim();

function PasswordField({ id, label, hint, error, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} autoComplete="new-password" value={value} onChange={e => onChange(e.target.value)}
          aria-invalid={!!error}
          className={`w-full px-3.5 py-2.5 pr-10 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/20 ${error ? 'border-red-400 bg-red-50' : 'border-neutral-200'}`} />
        <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <p className={`text-xs mt-1.5 ${error ? 'text-red-600' : 'text-neutral-500'}`}>{error || hint}</p>
    </div>
  );
}

const Shell = ({ children }) => (
  <main className="min-h-screen bg-neutral-100 flex items-start sm:items-center justify-center p-4 sm:p-6">
    <div className="w-full max-w-xl bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 sm:p-8">{children}</div>
  </main>
);

function Details({ d }) {
  const kind = eventKind(d);
  const rows = [
    ['Name', d.title],
    ['Type', kind.label],
    ['Date and time', d.date && `${formatDateInTimezone(d.date, d.timezone || 'UTC')} (${d.timezone || 'UTC'})`],
    ['Location', d.location],
    ['Web address', `/e/${d.subdomain}`],
    ['Description', d.description],
    ['Organizer', d.organizerName],
    ['Email', d.organizerEmail],
  ].filter(([, value]) => value);
  return (
    <dl className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
      {rows.map(([label, value]) => (
        <div key={label} className="py-2.5 sm:grid sm:grid-cols-[8.5rem_1fr] sm:gap-3 text-sm">
          <dt className="text-neutral-500">{label}</dt>
          <dd className="text-neutral-900 font-medium break-words whitespace-pre-wrap min-w-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AllowEvent() {
  const navigate = useNavigate();
  const [token] = useState(readToken);
  const [info, setInfo] = useState(null);
  const [gone, setGone] = useState('');
  const [passwords, setPasswords] = useState({ accountPassword: '', password: '', staffPassword: '' });
  const [agreed, setAgreed] = useState({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsHuman, setNeedsHuman] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [made, setMade] = useState(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname);
    if (!token) { setGone('This link is incomplete. Open it again from the email.'); return; }
    api.post('/events/allow/inspect', { token })
      .then(({ data }) => { setInfo(data); setNeedsHuman(data.needsHuman); })
      .catch(e => setGone(e.response?.data?.error || 'We couldn’t open this link. Check your connection, then open it again from the email.'));
  }, [token]);

  const venue = !!info?.details.isTableServiceMode;

  const submit = async (e) => {
    e.preventDefault();
    const bad = {};
    if (passwords.accountPassword.length < 4) bad.accountPassword = 'At least 4 characters.';
    if (!venue && passwords.password && passwords.password.length < 6) bad.password = 'At least 6 characters, or leave it empty.';
    if (venue && passwords.staffPassword && passwords.staffPassword.length < 4) bad.staffPassword = 'At least 4 characters, or leave it empty.';
    const missing = LEGAL_CHECKS.find(c => !agreed[c.key]);
    if (missing) bad.agreedToTerms = missing.error;
    setErrors(bad); setError('');
    if (Object.keys(bad).length) return;

    setBusy(true);
    try {
      const { data } = await api.post('/events/allow/redeem', {
        token,
        accountPassword: passwords.accountPassword,
        password: venue ? undefined : passwords.password || undefined,
        staffPassword: venue ? passwords.staffPassword || undefined : undefined,
        agreedToTerms: true, legalVersion: LEGAL_VERSION,
        turnstileToken: captcha || undefined,
      });
      localStorage.setItem('eventToken', data.token);
      localStorage.setItem('username', data.username);
      const { mode } = eventKind(data.event);
      saveEventMeta(data.event.subdomain, { id: data.event.id, eventType: mode, title: data.event.title, subdomain: data.event.subdomain });
      setMade({ ...data.event, mode });
      setCode(data.recoveryCode || '');
    } catch (err) {
      const d = err.response?.data || {};
      // A verification token only works once.
      setCaptcha(''); setCaptchaKey(k => k + 1);
      if (err.response?.status === 410) setGone(d.error);
      else if (d.requiresVerification) { setNeedsHuman(true); setError(d.userMessage); }
      else if (d.errors) {
        const mine = ['accountPassword', 'password', 'agreedToTerms'];
        if (d.errors.every(x => mine.includes(x.path))) setErrors(Object.fromEntries(d.errors.map(x => [x.path, x.msg])));
        else setError(`Some saved details are not valid. Email ${HELP} and we’ll sort it out.`);
      } else setError(d.error || d.userMessage || 'Your event wasn’t created. Please try again.');
    } finally { setBusy(false); }
  };

  if (gone) {
    return (
      <Shell>
        <h1 className="text-xl font-bold text-neutral-900 mb-2">This link can’t be used</h1>
        <p className="text-sm text-neutral-600 leading-relaxed">{gone}</p>
      </Shell>
    );
  }
  if (!info) return <Shell><p role="status" className="text-sm text-neutral-500">Opening your link…</p></Shell>;

  if (made) {
    const path = `/e/${made.subdomain}`;
    const open = { 'table-service': `${path}/floor`, rsvp: `${path}/rsvp-dashboard` }[made.mode] || `${path}?new=1`;
    return (
      <Shell>
        <h1 className="text-xl font-bold text-neutral-900 mb-2">{venue ? 'Venue created' : 'Event created'}</h1>
        <p className="text-sm text-neutral-600 break-words">{made.title} is ready at {path}.</p>
        {venue && passwords.staffPassword && (
          <p className="mt-3 text-sm text-neutral-600 break-words">Staff sign in at {path}/login with the username <b>staff</b> and the staff PIN you just chose.</p>
        )}
        <button onClick={() => navigate(open)}
          className="mt-6 w-full py-3 bg-neutral-900 text-white rounded-xl text-sm font-bold hover:bg-neutral-800 flex items-center justify-center gap-2">
          {venue ? 'Open my venue' : 'Open my event'} <ArrowRight className="w-4 h-4" />
        </button>
        {code && <RecoveryCodeModal code={code} onDismiss={() => setCode('')} eventSlug={made.subdomain} />}
      </Shell>
    );
  }

  const set = key => value => { setPasswords(p => ({ ...p, [key]: value })); setErrors(x => ({ ...x, [key]: '' })); };

  return (
    <Shell>
      <h1 className="text-2xl font-bold text-neutral-900">{venue ? 'Finish creating your venue' : 'Finish creating your event'}</h1>
      <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
        These are the details you submitted. They can’t be changed here. If something is wrong, email{' '}
        <a href={`mailto:${HELP}`} className="font-medium text-neutral-900 underline underline-offset-2">{HELP}</a>.
      </p>
      <Details d={info.details} />

      {info.problem ? (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{info.problem}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-6 space-y-5">
          <PasswordField id="account" label={venue ? 'Organizer password' : 'Account password'} value={passwords.accountPassword}
            onChange={set('accountPassword')} error={errors.accountPassword} hint="4 or more characters. You’ll use it to sign in as the organizer." />
          {venue ? (
            <PasswordField id="staff" label="Staff PIN (optional)" value={passwords.staffPassword} onChange={set('staffPassword')}
              error={errors.staffPassword} hint="4 or more characters. Your floor staff sign in with it." />
          ) : (
            <PasswordField id="event" label="Event password (optional)" value={passwords.password} onChange={set('password')}
              error={errors.password} hint="6 or more characters. Leave empty for open access." />
          )}

          <fieldset className="space-y-2.5 border-t border-neutral-200 pt-4">
            <legend className="sr-only">Terms</legend>
            {LEGAL_CHECKS.map(c => (
              <label key={c.key} className="flex items-start gap-2.5 text-sm text-neutral-700 leading-relaxed">
                <input type="checkbox" className="mt-1 shrink-0" checked={!!agreed[c.key]}
                  onChange={e => { const on = e.target.checked; setAgreed(a => ({ ...a, [c.key]: on })); setErrors(x => ({ ...x, agreedToTerms: '' })); }} />
                <span className="[&_a]:underline [&_a]:font-medium">{c.label}</span>
              </label>
            ))}
            {errors.agreedToTerms && <p role="alert" className="text-xs text-red-600">{errors.agreedToTerms}</p>}
          </fieldset>

          {needsHuman && <div className="flex justify-center"><TurnstileWidget onToken={setCaptcha} resetKey={captchaKey} theme="light" /></div>}
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}
            </p>
          )}

          <button type="submit" disabled={busy || (needsHuman && !captcha)}
            className="w-full py-3 bg-neutral-900 text-white rounded-xl text-sm font-bold hover:bg-neutral-800 disabled:opacity-50">
            {busy ? 'Creating…' : venue ? 'Create venue' : 'Create event'}
          </button>
          <p className="text-xs text-neutral-500 text-center">
            This link works once and expires on {new Date(info.expiresAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}.
          </p>
        </form>
      )}
    </Shell>
  );
}
