import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import api from '../../services/api';
import BrandedLoader from '../../components/BrandedLoader';
import { HOMEPAGE_TESTS } from './registry';

/* Only signed-in admins get this screen. The server confirms the token; a stale one goes back to /admin. */
function useAdmin() {
  const [state, setState] = useState(() => (localStorage.getItem('adminToken') ? 'checking' : 'no'));
  useEffect(() => {
    if (state !== 'checking') return;
    // Production: the frontend server checks the token and sets the cookie the test files require.
    // The Vite dev server has no such endpoint, so development only checks the token.
    const check = import.meta.env.DEV
      ? api.get('/admin/me').then(() => 204, (e) => e.response?.status)
      : fetch('/homepage-tests-session', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } }).then((r) => r.status);
    check.then((s) => setState(s === 204 ? 'yes' : s === 401 || s === 403 ? 'no' : 'error'), () => setState('error'));
  }, [state]);
  return [state, () => setState('checking')];
}

const shell = { minHeight: '100vh', background: '#050507', color: '#ececf1', padding: '48px 24px', fontFamily: 'system-ui, sans-serif' };

export default function HomepageTest() {
  const { testId } = useParams();
  const { search } = useLocation();
  const [admin, retry] = useAdmin();

  if (admin === 'no') return <Navigate to="/admin" replace />;
  if (admin === 'checking') return <BrandedLoader dark />;
  if (admin === 'error') return <div style={shell}><p>Could not reach the server to confirm your sign-in.</p><button type="button" onClick={retry}>Try again</button></div>;

  const test = testId && Object.hasOwn(HOMEPAGE_TESTS, testId) ? HOMEPAGE_TESTS[testId] : null;
  if (test) {
    // Preview switches such as ?weather=snow&holiday=halloween&sky=night pass straight through.
    return <iframe key={testId} title={`Homepage test: ${test.name}`} src={test.src + search} allow="geolocation" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0 }} />;
  }
  return (
    <div style={shell}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>Homepage tests</h1>
        {testId && <p role="alert">There is no test called &ldquo;{testId}&rdquo;.</p>}
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {Object.entries(HOMEPAGE_TESTS).map(([id, t]) => (
            <li key={id} style={{ border: '1px solid rgba(255,255,255,.14)', borderRadius: 12, padding: 18, marginTop: 12 }}>
              <Link to={`/admin/homepage-test/${id}`} style={{ color: '#b9c1ff', fontWeight: 600 }}>{t.name}</Link>
              <p style={{ margin: '6px 0 0', color: '#8d8fa0' }}>{t.about}</p>
            </li>
          ))}
        </ul>
        <p><Link to="/admin" style={{ color: '#8d8fa0' }}>Back to admin</Link></p>
      </div>
    </div>
  );
}
