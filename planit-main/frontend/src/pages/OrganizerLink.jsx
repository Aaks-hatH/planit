import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ArrowRight, AlertCircle, Eye, EyeOff, ShieldCheck, Copy, Check } from 'lucide-react';
import { eventAPI } from '../services/api';
import toast from '../utils/toast';

/**
 * Landing page for the secure link an admin emails to an event's organizer.
 *
 *   /organizer-link#<token>
 *
 * The token sits in the URL fragment so it is never sent to a server, written to access logs or
 * leaked through the Referer header. It is read once, then scrubbed from the address bar.
 * The page works whether or not the visitor is logged in; the emailed link is the authentication.
 */
const inputCls = (bad) =>
  `w-full px-3.5 py-2.5 pr-10 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10 ${bad ? 'border-red-400 bg-red-50' : 'border-neutral-200'}`;

function PasswordField({ label, value, onChange, placeholder, error, hint }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label} <span className="text-red-500">*</span></label>
      <div className="relative">
        <input type={show ? 'text' : 'password'} required autoComplete="new-password" placeholder={placeholder}
          value={value} onChange={onChange} className={inputCls(!!error)} />
        <button type="button" tabIndex={-1} onClick={() => setShow(v => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error
        ? <p className="flex items-center gap-1.5 text-xs text-red-600 mt-1.5"><AlertCircle className="w-3.5 h-3.5" />{error}</p>
        : hint && <p className="text-xs text-neutral-400 mt-1.5">{hint}</p>}
    </div>
  );
}

export default function OrganizerLink() {
  const navigate = useNavigate();
  const [token, setToken]     = useState('');
  const [info, setInfo]       = useState(null);
  const [state, setState]     = useState('loading');   // loading | ready | invalid | done
  const [invalidMsg, setInvalidMsg] = useState('');
  const [eventPassword, setEventPassword]     = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [busy, setBusy]       = useState(false);
  const [fieldErr, setFieldErr] = useState({});
  const [error, setError]     = useState('');
  const [result, setResult]   = useState(null);
  const [copied, setCopied]   = useState(false);

  useEffect(() => {
    const t = (window.location.hash || '').replace(/^#/, '').trim();
    // Scrub the token from the address bar / history straight away.
    window.history.replaceState(null, '', window.location.pathname);
    if (!t) { setInvalidMsg('This link is incomplete. Open it again from the email.'); setState('invalid'); return; }
    setToken(t);
    eventAPI.inspectOrganizerLink(t)
      .then(({ data }) => { setInfo(data); setState('ready'); })
      .catch((err) => {
        setInvalidMsg(err.response?.data?.error || 'This link is invalid or has expired.');
        setState('invalid');
      });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setFieldErr({});
    const errs = {};
    if (info.needsEventPassword && eventPassword.length < 6) errs.eventPassword = 'At least 6 characters.';
    if (info.needsAccountPassword && accountPassword.length < 4) errs.accountPassword = 'At least 4 characters.';
    if (Object.keys(errs).length) { setFieldErr(errs); return; }
    setBusy(true);
    try {
      const { data } = await eventAPI.redeemOrganizerLink({
        token,
        eventPassword: info.needsEventPassword ? eventPassword : undefined,
        accountPassword: info.needsAccountPassword ? accountPassword : undefined,
      });
      localStorage.setItem('eventToken', data.token);
      localStorage.setItem('username', data.username);
      setResult(data);
      setState('done');
      if (!data.recoveryCode) {
        toast.success(data.message);
        navigate(`/event/${data.event.id}`);
      }
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 410) { setInvalidMsg(d?.error); setState('invalid'); }
      else if (d?.field) setFieldErr({ [d.field]: d.error });
      else setError(d?.error || 'Something went wrong. Please try again.');
    } finally { setBusy(false); }
  };

  const shell = (children) => (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );

  if (state === 'loading') {
    return shell(<div className="flex justify-center"><span className="w-6 h-6 border-2 border-neutral-300 border-t-neutral-800 rounded-full animate-spin" /></div>);
  }

  if (state === 'invalid') {
    return shell(
      <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center mb-5">
          <AlertCircle className="w-6 h-6 text-red-500" />
        </div>
        <h1 className="text-xl font-bold text-neutral-900 mb-2">Link not valid</h1>
        <p className="text-sm text-neutral-500 leading-relaxed">{invalidMsg}</p>
      </div>
    );
  }

  if (state === 'done') {
    const copy = async () => {
      try { await navigator.clipboard.writeText(result.recoveryCode); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
    };
    return shell(
      <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-8">
        <div className="w-14 h-14 mx-auto rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6 text-green-600" />
        </div>
        <h1 className="text-xl font-bold text-neutral-900 text-center mb-1">{result.message}</h1>
        <p className="text-sm text-neutral-500 text-center mb-5">Save your new recovery code. It is shown only once and replaces any older one.</p>
        <div className="flex items-center justify-between gap-3 p-3 bg-neutral-50 border border-neutral-200 rounded-xl mb-5">
          <code className="text-sm font-mono font-semibold text-neutral-900 break-all">{result.recoveryCode}</code>
          <button type="button" onClick={copy} className="shrink-0 text-neutral-500 hover:text-neutral-900" aria-label="Copy recovery code">
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        <button onClick={() => navigate(`/event/${result.event.id}`)}
          className="w-full py-3 bg-neutral-900 text-white rounded-xl text-sm font-bold hover:bg-neutral-800 flex items-center justify-center gap-2">
          Continue to my event <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const isEventPw = info.needsEventPassword;
  return shell(
    <>
      <div className="text-center mb-8">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-900 flex items-center justify-center mb-4">
          <KeyRound className="w-8 h-8 text-white" />
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-900 mb-1">
          {isEventPw ? 'Set a new event password' : 'Set a new account password'}
        </h1>
        <p className="text-sm text-neutral-600 font-medium mb-1">{info.eventTitle}</p>
        <p className="text-sm text-neutral-500">Organizer: {info.username}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-8">
        <form onSubmit={submit} className="space-y-5">
          {isEventPw && (
            <PasswordField label="New event password" value={eventPassword}
              onChange={e => { setEventPassword(e.target.value); setFieldErr(p => ({ ...p, eventPassword: '' })); }}
              placeholder="The password guests will use to join" error={fieldErr.eventPassword}
              hint="6 or more characters. Share it with your guests." />
          )}
          {info.needsAccountPassword && (
            <PasswordField label={isEventPw ? 'New account password' : 'New password'} value={accountPassword}
              onChange={e => { setAccountPassword(e.target.value); setFieldErr(p => ({ ...p, accountPassword: '' })); }}
              placeholder="Your personal organizer password" error={fieldErr.accountPassword}
              hint={isEventPw ? 'Your organizer password was reset, so you also need a new one to log in.' : '4 or more characters. You will log in with this and your organizer name.'} />
          )}
          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          <button type="submit" disabled={busy}
            className="w-full py-3 bg-neutral-900 text-white rounded-xl text-sm font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
            {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <>Save and continue <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>
        <p className="text-xs text-neutral-400 text-center mt-5">This link works once. Saving uses it up.</p>
      </div>
    </>
  );
}
