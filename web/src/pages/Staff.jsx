// Staff application: receptionist queue (real-time SSE), patients, payments,
// news CMS, users, audit, reports — role-aware navigation, server-enforced RBAC.
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, get, post, patch, auth, connectEvents, tryRefresh } from '../lib/api.js';
import HRCredentialsView from '../components/HRCredentialsView.jsx';
import ResearchDocumentsView from '../components/ResearchDocumentsView.jsx';

const NAV = [
  ['dashboard', '▦ Dashboard', ['receptionist', 'doctor', 'nurse', 'finance', 'content_manager', 'pharmacy', 'laboratory']],
  ['appointments', '🗓 Appointments', ['receptionist', 'doctor', 'nurse']],
  ['patients', '👥 Patients', ['receptionist', 'doctor', 'nurse']],
  ['payments', '₵ Payments', ['finance', 'receptionist']],
  ['news', '📰 News CMS', ['content_manager']],
  ['research', '📚 Research & Documents', ['content_manager']],
  ['procurement', '📄 Tenders', ['content_manager']],
  ['doctors', '🩺 Doctor images', ['content_manager']],
  ['messages', '✉ Messages', ['content_manager']],
  ['leadership', '🏛 Leadership', ['content_manager']],
  ['users', '♟ Staff users', []],
  ['credentials', '🎓 Staff credentials', ['hr_admin', 'hospital_admin', 'super_admin']],
  ['settings', '⚙ Site settings', []],
  ['audit', '≡ Audit log', []],
  ['reports', '📈 Reports', ['finance', 'receptionist']],
];

const canSee = (role, roles) => roles === null || ['super_admin', 'hospital_admin'].includes(role) || roles.includes(role);

function Toasts({ items }) {
  return <div className="toast-stack" aria-live="polite">{items.map(t => <div className="toast" key={t.id}>{t.text}</div>)}</div>;
}

function Login({ onDone }) {
  const [f, setF] = useState({ username: '', password: '' });
  const [state, setState] = useState({ busy: false, error: '' });
  const [lampOn, setLampOn] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryState, setRecoveryState] = useState({ busy: false, error: '', message: '' });
  const lampPullStart = useRef(null);
  const suppressLampClickUntil = useRef(0);

  const finish = (d) => {
    auth.set(d);
    if (d.user.role === 'patient') { window.location.href = '/portal'; return; }
    onDone();
  };
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: '' });
    try { finish(await post('/auth/login', f)); }
    catch (err) { setState({ busy: false, error: err.message }); }
  };
  const requestReset = async (e) => {
    e.preventDefault();
    setRecoveryState({ busy: true, error: '', message: '' });
    try {
      const result = await post('/auth/password-reset/request', {});
      setRecoveryState({ busy: false, error: '', message: result.message });
    } catch (err) {
      setRecoveryState({ busy: false, error: err.message, message: '' });
    }
  };
  const startLampPull = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    lampPullStart.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const finishLampPull = (e) => {
    if (lampPullStart.current === null) return;
    const distance = e.clientY - lampPullStart.current;
    lampPullStart.current = null;
    if (Math.abs(distance) > 8) {
      suppressLampClickUntil.current = Date.now() + 300;
      if (distance > 18) setLampOn(value => !value);
    }
  };
  const toggleLamp = (e) => {
    const isDragClick = e.detail > 0 && Date.now() < suppressLampClickUntil.current;
    suppressLampClickUntil.current = 0;
    if (isDragClick) return;
    setLampOn(value => !value);
  };

  return (
    <main className={`staff-login-page${lampOn ? '' : ' is-lamp-off'}`}>
      <div className="staff-login-wrap">
        <header className="staff-login-brand">
          <img src="/logo-192.png" alt="Adare General Hospital logo" width="54" height="54" />
          <div>
            <p className="staff-login-kicker">Secure staff workspace</p>
            <h1>Adare General Hospital</h1>
          </div>
        </header>

        <div className="staff-login-shell">
          <section className="staff-login-editor" aria-label="Adare staff portal">
            <div className="staff-editor-copy">
              <p className="staff-login-kicker">One team. Better care.</p>
              <h2>Care begins with <span>our team.</span></h2>
              <p>Sign in to support patients and keep hospital services moving.</p>
            </div>
            <div className="staff-bedside-scene">
              <svg viewBox="0 0 360 220" aria-hidden="true" focusable="false">
                <defs>
                  <radialGradient id="staff-lamp-glow">
                    <stop offset="0" stopColor="#d7a64c" stopOpacity=".3" />
                    <stop offset="1" stopColor="#d7a64c" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="staff-lamp-shade" x1="0" x2="1">
                    <stop offset="0" stopColor="#242b33" />
                    <stop offset=".5" stopColor="#303741" />
                    <stop offset="1" stopColor="#1c232b" />
                  </linearGradient>
                </defs>
                <ellipse className="staff-lamp-glow" cx="136" cy="112" rx="134" ry="98" fill="url(#staff-lamp-glow)" />
                <path d="M218 103v75m0-42c34-6 71 1 112 22v20H218" fill="#131a22" stroke="#313a45" strokeWidth="2" />
                <path d="M231 135c10-15 28-17 42-4l8 9h-50z" fill="#252d36" />
                <path d="M79 146h99v12H79z" fill="#303741" />
                <path d="M87 158h83v39H87z" fill="#1d252e" stroke="#343d48" strokeWidth="2" />
                <path d="M87 174h83" stroke="#343d48" strokeWidth="2" />
                <circle cx="128" cy="166" r="2" fill="#d7a64c" />
                <path d="M98 197v12m61-12v12" stroke="#252d36" strokeWidth="5" strokeLinecap="round" />
                <path d="M123 144V103m-10 2h20m-26 39h32" stroke="#737d88" strokeWidth="3" strokeLinecap="round" />
                <path d="M92 60c4-16 17-24 39-24s35 8 39 24l-9 43h-60z" fill="url(#staff-lamp-shade)" stroke="#414a55" strokeWidth="2" />
                <path d="M166 61v49" stroke="#85817a" strokeWidth="1.5" />
                <path className="staff-lamp-rim" d="M101 103h61" stroke="#d7a64c" strokeOpacity=".7" strokeWidth="2" />
                <ellipse cx="123" cy="144" rx="20" ry="5" fill="#424b55" />
              </svg>
              <button
                type="button"
                className="staff-lamp-pull"
                aria-label={lampOn ? 'Turn off bedside lamp and hide sign-in' : 'Turn on bedside lamp and reveal sign-in'}
                aria-pressed={lampOn}
                title={lampOn ? 'Pull down or tap to turn the lamp off' : 'Pull down or tap to turn the lamp on'}
                onPointerDown={startLampPull}
                onPointerUp={finishLampPull}
                onPointerCancel={() => { lampPullStart.current = null; }}
                onClick={toggleLamp}
              />
            </div>
            <p className="staff-lamp-hint" role="status">
              {lampOn ? 'Sign-in is ready. Pull the cord down or tap it to switch off the light.' : 'Pull the cord down or tap it to reveal staff sign-in.'}
            </p>
            <p className="staff-login-security"><span aria-hidden="true">●</span> Authorized staff access</p>
          </section>

          <section className="staff-login-panel" aria-hidden={!lampOn} inert={!lampOn}>
            <div className="staff-login-panel-heading">
              <p className="staff-login-kicker">{recoveryMode ? 'Account recovery' : 'Staff & administrator access'}</p>
              <h2>{recoveryMode ? 'Reset administrator password' : 'Sign in'}</h2>
              <p>
                {recoveryMode
                  ? 'Request a one-time reset link for the administrator account.'
                  : 'Use your staff username or patient phone number/email.'}
              </p>
            </div>

            {!recoveryMode && state.error && <div className="alert error" role="alert">{state.error}</div>}

            {recoveryMode ? (
              <form className="staff-login-form" onSubmit={requestReset}>
                <p className="staff-login-help">
                  If the administrator account is available, a reset link will be sent to the configured recovery mailbox.
                </p>
                {recoveryState.error && <div className="alert error" role="alert">{recoveryState.error}</div>}
                {recoveryState.message && <div className="alert success" role="status">{recoveryState.message}</div>}
                <button className="btn btn-primary staff-login-submit" disabled={recoveryState.busy}>
                  {recoveryState.busy ? 'Sending…' : 'Send reset link'}
                </button>
                <button type="button" className="btn btn-ghost staff-login-recovery"
                  onClick={() => { setRecoveryMode(false); setRecoveryState({ busy: false, error: '', message: '' }); }}>
                  Back to sign in
                </button>
              </form>
            ) : (
              <form className="staff-login-form" onSubmit={submit}>
                <div className="field">
                  <label htmlFor="s-user">Username / Phone / Email</label>
                  <input id="s-user" required autoComplete="username" value={f.username}
                    onChange={e => setF(v => ({ ...v, username: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="s-pass">Password</label>
                  <input id="s-pass" required type="password" autoComplete="current-password" value={f.password}
                    onChange={e => setF(v => ({ ...v, password: e.target.value }))} />
                </div>
                <button className="btn btn-primary staff-login-submit" disabled={state.busy}>
                  {state.busy ? 'Signing in…' : 'Sign in securely'}
                </button>
                <button type="button" className="btn btn-ghost staff-login-recovery"
                  onClick={() => { setRecoveryMode(true); setRecoveryState({ busy: false, error: '', message: '' }); }}>
                  Forgot password?
                </button>
              </form>
            )}
          </section>
        </div>

        <div className="staff-login-footer">
          <p>Need a patient account? <a href="/portal">Register to book appointments and manage your care →</a></p>
          <a href="/">← Public website</a>
        </div>
      </div>
    </main>
  );
}

function ResetPassword({ token }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [resetToken] = useState(token);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [state, setState] = useState({ busy: false, error: '', success: false });

  useEffect(() => {
    if (location.hash) navigate(location.pathname, { replace: true });
  }, [location.hash, location.pathname, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirmation) {
      setState({ busy: false, error: 'The passwords do not match.', success: false });
      return;
    }
    setState({ busy: true, error: '', success: false });
    try {
      await post('/auth/password-reset/confirm', { token: resetToken, password });
      setState({ busy: false, error: '', success: true });
    } catch (err) {
      setState({ busy: false, error: err.message, success: false });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, var(--navy-deep), var(--navy))', padding: '34px 18px' }}>
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', color: '#fff', marginBottom: 26 }}>
          <img src="/logo-192.png" alt="Adare General Hospital logo" width="64" height="64"
            style={{ borderRadius: '50%', background: '#fff', border: '3px solid var(--ochre)', margin: '0 auto 12px', display: 'block' }} />
          <h1 style={{ fontSize: 'clamp(22px,3.4vw,30px)' }}>Adare General Hospital Portal</h1>
        </div>
        <form onSubmit={submit} style={{ background: 'var(--surface)', borderRadius: 12, padding: '26px 24px', borderTop: '5px solid var(--red)' }}>
          <h2 style={{ fontSize: 18, color: 'var(--navy)', marginBottom: 12 }}>Set a new administrator password</h2>
          {state.error && <div className="alert error" role="alert">{state.error}</div>}
          {state.success ? (
            <>
              <div className="alert success" role="status">Your password has been updated. You can now sign in.</div>
              <button type="button" className="btn btn-primary" style={{ width: '100%' }}
                onClick={() => navigate('/staff', { replace: true })}>Return to sign in</button>
            </>
          ) : !resetToken ? (
            <>
              <div className="alert error" role="alert">This reset link is invalid or expired. Request a new one from the sign-in page.</div>
              <button type="button" className="btn btn-outline" style={{ width: '100%' }}
                onClick={() => navigate('/staff', { replace: true })}>Back to sign in</button>
            </>
          ) : (
            <>
              <div className="field"><label htmlFor="reset-password">New password</label>
                <input id="reset-password" required type="password" autoComplete="new-password" minLength={10} maxLength={200}
                  value={password} onChange={e => setPassword(e.target.value)} /></div>
              <div className="field"><label htmlFor="reset-password-confirm">Confirm new password</label>
                <input id="reset-password-confirm" required type="password" autoComplete="new-password" minLength={10} maxLength={200}
                  value={confirmation} onChange={e => setConfirmation(e.target.value)} /></div>
              <button className="btn btn-primary" style={{ width: '100%' }} disabled={state.busy}>
                {state.busy ? 'Updating…' : 'Update password'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

/* -------------------- Dashboard -------------------- */
function Bars({ rows, labelKey, valueKey, blue }) {
  const max = Math.max(...rows.map(r => Number(r[valueKey]) || 0), 1);
  if (!rows.length) return <p className="muted">No data yet</p>;
  return (
    <div className="bars">
      {rows.map((r, i) => {
        const v = Number(r[valueKey]) || 0;
        return (
          <div className="bar-i" key={i}>
            <span className="bar-v">{v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v}</span>
            <div className={`bar ${blue ? 'blue' : ''}`} style={{ height: `${Math.max(3, v / max * 100)}%` }} />
            <span className="bar-l">{String(r[labelKey]).slice(5, 10)}</span>
          </div>
        );
      })}
    </div>
  );
}

function DashboardView({ go, toast }) {
  const [d, setD] = useState(null);
  const [systems, setSystems] = useState([]);
  const [fullankeUrl, setFullankeUrl] = useState('http://192.168.1.250/iemrs/');
  const [fullankeBusy, setFullankeBusy] = useState(false);
  const [fullankeError, setFullankeError] = useState('');
  useEffect(() => {
    get('/admin/dashboard').then(setD).catch(() => {});
    get('/admin/internal-systems').then(x => {
      const loadedSystems = x.systems || [];
      setSystems(loadedSystems);
      setFullankeUrl(loadedSystems.find(system => system.name === 'Fullanke')?.url || 'http://192.168.1.250/iemrs/');
    }).catch(err => setFullankeError(err.message));
  }, []);
  if (!d) return <div className="skeleton" style={{ height: 300 }} />;
  const k = d.kpi;
  const role = auth.user?.role;
  const isAdmin = ['super_admin', 'hospital_admin'].includes(role);
  const saveFullankeUrl = async event => {
    event.preventDefault();
    if (fullankeBusy) return;
    setFullankeBusy(true);
    setFullankeError('');
    try {
      const url = fullankeUrl.trim();
      await patch('/admin/settings', { key: 'internal_fullanke_url', value: url });
      setSystems(current => {
        const found = current.some(system => system.name === 'Fullanke');
        if (found) return current.map(system => system.name === 'Fullanke' ? { ...system, url } : system);
        return [...current, { name: 'Fullanke', url, note: 'Integrated electronic medical records system' }];
      });
      setFullankeUrl(url);
      toast('Fullanke address updated');
    } catch (err) {
      setFullankeError(err.message);
    } finally {
      setFullankeBusy(false);
    }
  };
  return (
    <>
      {/* quick actions */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        {(isAdmin || ['receptionist', 'nurse', 'doctor'].includes(role)) &&
          <button className="btn btn-primary btn-sm" onClick={() => go('patients')}>＋ Register Patient</button>}
        {isAdmin &&
          <button className="btn btn-navy btn-sm" onClick={() => go('users')}>＋ Register Staff</button>}
        {(isAdmin || role === 'content_manager') &&
          <button className="btn btn-outline btn-sm" onClick={() => go('news')}>📰 CMS News &amp; Tenders</button>}
        {(isAdmin || ['receptionist', 'doctor', 'nurse'].includes(role)) &&
          <button className="btn btn-outline btn-sm" onClick={() => go('appointments')}>🗓 Appointment Queue</button>}
      </div>

      {/* internal hospital systems — LAN links (open only inside the hospital network) */}
      {(systems.length > 0 || isAdmin) && (
        <div className="panel" style={{ borderTop: '4px solid var(--ochre)' }}>
          <h3>Internal Systems <span className="muted" style={{ fontWeight: 400, fontSize: 12.5 }}>hospital network (LAN) only</span></h3>
          {fullankeError && <div className="alert error" role="alert" style={{ marginBottom: 14 }}>{fullankeError}</div>}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {systems.map(s => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer"
                className="btn btn-outline btn-sm" title={`${s.note} — ${s.url}`}>
                🔗 {s.name}
              </a>
            ))}
          </div>
          {isAdmin && (
            <form className="internal-system-editor" onSubmit={saveFullankeUrl}>
              <div className="field">
                <label htmlFor="dashboard-fullanke-url">Fullanke address</label>
                <input
                  id="dashboard-fullanke-url"
                  type="url"
                  required
                  maxLength={4000}
                  value={fullankeUrl}
                  onChange={event => setFullankeUrl(event.target.value)}
                  disabled={fullankeBusy}
                />
                <small className="muted">Admins can update this staff-only link. Use a private hospital-network IPv4 address.</small>
              </div>
              <button className="btn btn-primary btn-sm" type="submit" disabled={fullankeBusy}>
                {fullankeBusy ? 'Saving…' : 'Save Fullanke address'}
              </button>
            </form>
          )}
          <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>
            These systems run on the hospital's private network (192.168.x.x) and only open from computers
            connected to the hospital LAN/Wi-Fi.
          </p>
        </div>
      )}
      <div className="kpi-row">
        <div className="kpi"><div className="v">{k.total_patients}</div><div className="l">Total patients</div></div>
        <div className="kpi ochre"><div className="v">{k.todays_appointments}</div><div className="l">Today's appointments</div></div>
        <div className="kpi red"><div className="v">{k.pending_appointments}</div><div className="l">Pending appointments</div></div>
        <div className="kpi green"><div className="v">{Number(k.today_revenue).toLocaleString()}</div><div className="l">Today's revenue (ETB)</div></div>
        <div className="kpi red"><div className="v">{k.pending_payments}</div><div className="l">Pending payments</div></div>
        <div className="kpi"><div className="v">{k.active_staff}</div><div className="l">Active staff</div></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))', gap: 16 }}>
        <div className="panel"><h3>Appointments · 14 days</h3><Bars rows={d.appointments_by_day} labelKey="day" valueKey="c" /></div>
        <div className="panel"><h3>Revenue · 14 days</h3><Bars rows={d.revenue_by_day} labelKey="day" valueKey="v" blue /></div>
        <div className="panel"><h3>Patient registrations</h3><Bars rows={d.registrations_by_day} labelKey="day" valueKey="c" /></div>
        <div className="panel"><h3>Appointment status</h3>
          {d.appointment_status.map(s => (
            <div key={s.status} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 14 }}>
              <span className={`status-pill st-${s.status}`}>{s.status}</span><strong>{s.c}</strong>
            </div>
          ))}
          {!d.appointment_status.length && <p className="muted">No appointments yet</p>}
        </div>
      </div>
      <div className="panel">
        <h3>Recent activity</h3>
        <div className="table-wrap"><table>
          <thead><tr><th>Reference</th><th>Patient</th><th>Department</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {d.recent.map(r => (
              <tr key={r.reference}><td className="mono">{r.reference}</td><td>{r.patient_name}</td>
                <td>{r.department || '—'}</td><td>{String(r.preferred_date).slice(0, 10)}</td>
                <td><span className={`status-pill st-${r.status}`}>{r.status}</span></td></tr>
            ))}
            {!d.recent.length && <tr><td colSpan={5} className="muted">No activity yet.</td></tr>}
          </tbody>
        </table></div>
      </div>
    </>
  );
}

/* -------------------- Appointments -------------------- */
const ACTIONS = {
  PENDING: [['confirm', 'Confirm', 'btn-navy'], ['reject', 'Reject', 'btn-outline'], ['reschedule', 'Reschedule', 'btn-outline']],
  RESCHEDULED: [['confirm', 'Confirm', 'btn-navy'], ['checkin', 'Check-in', 'btn-navy'], ['cancel', 'Cancel', 'btn-outline'], ['noshow', 'No-show', 'btn-outline']],
  CONFIRMED: [['checkin', 'Check-in', 'btn-navy'], ['reschedule', 'Reschedule', 'btn-outline'], ['cancel', 'Cancel', 'btn-outline'], ['noshow', 'No-show', 'btn-outline']],
  CHECKED_IN: [['start', 'Start consult', 'btn-navy'], ['complete', 'Complete', 'btn-navy']],
  IN_CONSULTATION: [['complete', 'Complete', 'btn-navy']],
};

function AppointmentsView({ toast }) {
  const [rows, setRows] = useState(null);
  const [filters, setFilters] = useState({ status: '', date: '', q: '' });
  const [confirmBox, setConfirmBox] = useState(null); // {reference, action}
  const [receipt, setReceipt] = useState(null);
  useEffect(() => {
    if (!receipt) return undefined;
    document.body.classList.add('printing-appointment-receipt');
    return () => document.body.classList.remove('printing-appointment-receipt');
  }, [receipt]);
  const load = useCallback(() => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    get(`/appointments?${p}`).then(d => setRows(d.appointments)).catch(e => toast(e.message));
  }, [filters, toast]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  useEffect(() => {
    const stop = connectEvents((ev) => { if (ev === 'appointment') load(); });
    return () => stop && stop();
  }, [load]);

  const run = async (reference, action) => {
    let body = { action };
    if (action === 'reject' || action === 'cancel') {
      const note = prompt('Note for the patient (required):');
      if (note === null) return;
      if (!note) { toast('A note is required.'); return; }
      body.note = note;
    }
    if (action === 'reschedule') {
      const date = prompt('New date (YYYY-MM-DD):');
      if (!date) return;
      body.scheduled_date = date;
      const time = prompt('Time HH:MM (optional):') || undefined;
      if (time) body.scheduled_time = time;
    }
    try {
      await patch(`/appointments/${reference}`, body);
      toast(`${reference} → ${action}`);
      load();
    } catch (e) { toast(e.message); }
  };

  return (
    <>
      <div className="filter-row">
        <select aria-label="Status" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {['PENDING', 'CONFIRMED', 'RESCHEDULED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'REJECTED', 'NO_SHOW'].map(s => <option key={s}>{s}</option>)}
        </select>
        <input aria-label="Date" type="date" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value }))} />
        <input aria-label="Search" placeholder="Name / phone / reference…" value={filters.q} onChange={e => setFilters(f => ({ ...f, q: e.target.value }))} style={{ flex: '1 1 200px' }} />
        <button className="btn btn-outline btn-sm" onClick={load}>Refresh</button>
        <button className="btn btn-outline btn-sm" onClick={() => window.print()}>Print</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Reference</th><th>Patient</th><th>Department / Doctor</th><th>Date</th><th>Status</th><th>Actions</th><th>Receipt</th></tr></thead>
          <tbody>
            {rows === null && <tr><td colSpan={7}><div className="skeleton" style={{ height: 60 }} /></td></tr>}
            {rows?.map(a => (
              <tr key={a.reference} style={a.is_emergency ? { background: 'rgba(200,37,44,.05)' } : undefined}>
                <td className="mono">{a.reference}{a.is_emergency && <><br /><span className="tag red">URGENT</span></>}</td>
                <td><strong>{a.patient_name}</strong><br /><span className="muted mono" style={{ fontSize: 12 }}>{a.phone}</span></td>
                <td>{a.department || '—'}{a.doctor && <><br /><span className="muted" style={{ fontSize: 13 }}>{a.doctor}</span></>}</td>
                <td>{String(a.scheduled_date || a.preferred_date).slice(0, 10)}<br /><span className="muted" style={{ fontSize: 12 }}>{a.scheduled_time || a.preferred_time || ''}</span></td>
                <td><span className={`status-pill st-${a.status}`}>{a.status}</span>{a.status_note && <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>{a.status_note}</p>}</td>
                <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(ACTIONS[a.status] || []).map(([act, label, cls]) => (
                    <button key={act} className={`btn btn-sm ${cls}`} onClick={() => run(a.reference, act)}>{label}</button>
                  ))}
                </div></td>
                <td><button className="btn btn-outline btn-sm no-print" onClick={() => setReceipt(a)}>View / print</button></td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={7} className="muted">No appointments match the filters.</td></tr>}
          </tbody>
        </table>
      </div>
      {receipt && (
        <div className="appointment-receipt-backdrop no-print" onMouseDown={event => {
          if (event.target === event.currentTarget) setReceipt(null);
        }}>
          <article className="appointment-receipt" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
            <div className="appointment-receipt-actions no-print">
              <button className="btn btn-outline btn-sm" onClick={() => setReceipt(null)}>Close</button>
              <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Print receipt</button>
            </div>
            <header className="appointment-receipt-header">
              <img src="/logo-192.png" alt="" width="58" height="58" />
              <div><strong>Adare General Hospital</strong><span>Hawassa · Sidama · Ethiopia</span></div>
            </header>
            <p className="appointment-receipt-kicker">PATIENT APPOINTMENT</p>
            <h2 id="receipt-title">Appointment receipt</h2>
            <p className="appointment-receipt-reference">{receipt.reference}</p>
            <div className="appointment-receipt-status">
              <span className={`status-pill st-${receipt.status}`}>{receipt.status}</span>
              {receipt.is_emergency && <span className="tag red">Urgent</span>}
            </div>
            <dl className="appointment-receipt-details">
              <div><dt>Patient</dt><dd>{receipt.patient_name}</dd></div>
              <div><dt>Phone</dt><dd>{receipt.phone}</dd></div>
              {receipt.email && <div><dt>Email</dt><dd>{receipt.email}</dd></div>}
              <div><dt>Department</dt><dd>{receipt.department || 'General visit'}</dd></div>
              {receipt.doctor && <div><dt>Doctor</dt><dd>{receipt.doctor}</dd></div>}
              {receipt.service && <div><dt>Service</dt><dd>{receipt.service}</dd></div>}
              <div><dt>Visit date</dt><dd>{receipt.scheduled_date || receipt.preferred_date ? String(receipt.scheduled_date || receipt.preferred_date).slice(0, 10) : 'To be scheduled'}</dd></div>
              <div><dt>Preferred time</dt><dd>{receipt.scheduled_time || receipt.preferred_time || 'Any time'}</dd></div>
              <div><dt>Request received</dt><dd>{new Date(receipt.created_at).toLocaleString()}</dd></div>
            </dl>
            <p className="appointment-receipt-note">
              {receipt.status === 'PENDING'
                ? 'This document confirms receipt of your request. Your appointment is pending and is not confirmed until the hospital contacts you.'
                : receipt.status === 'REJECTED'
                  ? 'This appointment request was declined. Please contact the hospital if you need assistance.'
                  : receipt.status === 'CANCELLED'
                    ? 'This appointment has been cancelled. Please contact the hospital if you need to book another visit.'
                    : receipt.status === 'NO_SHOW'
                      ? 'Hospital records indicate that this appointment was missed. Please contact the hospital to arrange another visit.'
                      : 'Please bring this receipt when you visit the hospital.'}
            </p>
            <footer>Adare General Hospital · 046 221 1661 · Emergency services available 24/7</footer>
          </article>
        </div>
      )}
    </>
  );
}

/* -------------------- Patients -------------------- */
function PatientsView({ toast }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ full_name: '', phone: '', gender: '', date_of_birth: '', insurance_type: 'none' });
  const search = async () => {
    if (q.trim().length < 2) return toast('Enter at least 2 characters');
    try { const d = await get(`/patients?q=${encodeURIComponent(q.trim())}`); setRows(d.patients); }
    catch (e) { toast(e.message); }
  };
  const create = async (e) => {
    e.preventDefault();
    try {
      const d = await post('/patients', { ...form, gender: form.gender || undefined, date_of_birth: form.date_of_birth || undefined });
      toast(`Registered ${d.patient.patient_number}`);
      setForm({ full_name: '', phone: '', gender: '', date_of_birth: '', insurance_type: 'none' });
    } catch (err) { toast(err.message); }
  };
  const open = async (pn) => {
    try { setProfile(await get(`/patients/${pn}`)); } catch (e) { toast(e.message); }
  };
  return (
    <>
      <div className="panel">
        <h3>Register patient</h3>
        <form onSubmit={create} className="form-grid">
          <div className="field"><label>Full name *</label><input required value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
          <div className="field"><label>Phone *</label><input required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
          <div className="field"><label>Gender</label><select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
            <option value="">—</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></div>
          <div className="field"><label>Date of birth</label><input type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
          <div className="full"><button className="btn btn-primary btn-sm">Register patient</button></div>
        </form>
      </div>
      <div className="panel">
        <h3>Patient search</h3>
        <div className="filter-row">
          <input placeholder="Name, number, phone or appointment reference…" value={q}
            onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} style={{ flex: 1 }} />
          <button className="btn btn-navy btn-sm" onClick={search}>Search</button>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Number</th><th>Name</th><th>Phone</th><th>DOB</th><th>Insurance</th><th></th></tr></thead>
          <tbody>
            {rows.map(p => (
              <tr key={p.patient_number}><td className="mono">{p.patient_number}</td><td>{p.full_name}</td>
                <td className="mono">{p.phone}</td><td>{p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : '—'}</td>
                <td>{p.insurance_type || '—'}</td>
                <td><button className="btn btn-outline btn-sm" onClick={() => open(p.patient_number)}>Profile</button></td></tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="muted">Search to find patients.</td></tr>}
          </tbody>
        </table></div>
      </div>
      {profile && (
        <div className="panel">
          <h3>{profile.patient.full_name} <span className="mono muted" style={{ fontSize: 13 }}>{profile.patient.patient_number}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setProfile(null)}>✕ Close</button></h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))', gap: 16 }}>
            <div><h4 style={{ marginBottom: 8 }}>Appointments</h4>
              <div className="table-wrap"><table><tbody>
                {profile.appointments.map(a => <tr key={a.reference}><td className="mono">{a.reference}</td><td>{a.department || '—'}</td><td><span className={`status-pill st-${a.status}`}>{a.status}</span></td></tr>)}
                {!profile.appointments.length && <tr><td className="muted">None</td></tr>}
              </tbody></table></div></div>
            <div><h4 style={{ marginBottom: 8 }}>Payments</h4>
              <div className="table-wrap"><table><tbody>
                {profile.payments.map(p => <tr key={p.reference}><td className="mono">{p.reference}</td><td>{Number(p.amount).toFixed(2)} ETB</td><td><span className={`status-pill st-${p.status}`}>{p.status}</span></td></tr>)}
                {!profile.payments.length && <tr><td className="muted">None</td></tr>}
              </tbody></table></div></div>
          </div>
        </div>
      )}
    </>
  );
}

/* -------------------- Payments -------------------- */
function PaymentsView({ toast }) {
  const [rows, setRows] = useState(null);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({ status: '', method: '', q: '' });
  const load = useCallback(() => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    get(`/payments?${p}`).then(d => setRows(d.payments)).catch(e => toast(e.message));
    get('/payments/summary').then(setSummary).catch(() => {});
  }, [filters, toast]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  useEffect(() => { const stop = connectEvents((ev) => { if (ev === 'payment') load(); }); return () => stop && stop(); }, [load]);
  const act = async (reference, status) => {
    const note = prompt(`${status} note${['FAILED', 'CANCELLED'].includes(status) ? ' (required)' : ' (optional)'}:`);
    if (note === null) return;
    try { await patch(`/payments/${reference}`, { status, note }); toast(`${reference} → ${status}`); load(); }
    catch (e) { toast(e.message); }
  };
  return (
    <>
      {summary && (
        <div className="kpi-row">
          <div className="kpi green"><div className="v">{Number(summary.today_revenue).toLocaleString()}</div><div className="l">Today (ETB)</div></div>
          <div className="kpi"><div className="v">{Number(summary.month_revenue).toLocaleString()}</div><div className="l">This month (ETB)</div></div>
          <div className="kpi red"><div className="v">{summary.counts.PENDING || 0}</div><div className="l">Pending</div></div>
          <div className="kpi green"><div className="v">{summary.counts.SUCCESSFUL || 0}</div><div className="l">Successful</div></div>
          <div className="kpi ochre"><div className="v">{summary.counts.FAILED || 0}</div><div className="l">Failed</div></div>
        </div>
      )}
      <div className="filter-row">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))} aria-label="Status">
          <option value="">All statuses</option>
          {['PENDING', 'PROCESSING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED'].map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.method} onChange={e => setFilters(f => ({ ...f, method: e.target.value }))} aria-label="Method">
          <option value="">All methods</option>
          {['telebirr', 'bank_transfer', 'card', 'cash', 'cbhi', 'other'].map(m => <option key={m}>{m}</option>)}
        </select>
        <input placeholder="Payer / reference…" value={filters.q} onChange={e => setFilters(f => ({ ...f, q: e.target.value }))} style={{ flex: '1 1 200px' }} />
        <a className="btn btn-outline btn-sm" href="/api/payments/export/csv" onClick={(e) => {
          e.preventDefault();
          fetch('/api/payments/export/csv', { headers: { Authorization: `Bearer ${auth.token}` } })
            .then(r => r.blob()).then(b => {
              const a = document.createElement('a');
              a.href = URL.createObjectURL(b); a.download = 'adare-payments.csv'; a.click();
            });
        }}>Export CSV</a>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Reference</th><th>Payer</th><th>Amount</th><th>Method</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows === null && <tr><td colSpan={6}><div className="skeleton" style={{ height: 50 }} /></td></tr>}
          {rows?.map(p => (
            <tr key={p.reference}>
              <td className="mono">{p.reference}<br /><span className="muted" style={{ fontSize: 11 }}>{p.provider_ref || ''}</span></td>
              <td><strong>{p.payer_name}</strong><br /><span className="muted mono" style={{ fontSize: 12 }}>{p.phone}</span></td>
              <td><strong>{Number(p.amount).toFixed(2)}</strong> {p.currency}</td>
              <td>{p.method}</td>
              <td><span className={`status-pill st-${p.status}`}>{p.status}</span>{p.status_note && <p className="muted" style={{ fontSize: 12 }}>{p.status_note}</p>}</td>
              <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {p.status === 'PENDING' && <>
                  <button className="btn btn-navy btn-sm" onClick={() => act(p.reference, 'SUCCESSFUL')}>Verify</button>
                  <button className="btn btn-outline btn-sm" onClick={() => act(p.reference, 'FAILED')}>Fail</button>
                </>}
                {p.status === 'SUCCESSFUL' && <button className="btn btn-outline btn-sm" onClick={() => act(p.reference, 'REFUNDED')}>Refund</button>}
              </div></td>
            </tr>
          ))}
          {rows?.length === 0 && <tr><td colSpan={6} className="muted">No payments match.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}

/* -------------------- News CMS -------------------- */
function NewsView({ toast }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ title: '', excerpt: '', body_html: '', category_id: '', status: 'DRAFT' });
  const load = useCallback(() => get('/admin/news').then(setData).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);
  const create = async (e) => {
    e.preventDefault();
    try {
      await post('/admin/news', { ...form, category_id: form.category_id ? Number(form.category_id) : null });
      toast('Article created'); setForm({ title: '', excerpt: '', body_html: '', category_id: '', status: 'DRAFT' }); load();
    } catch (err) { toast(err.message); }
  };
  const action = async (id, act) => {
    if (act === 'delete' && !confirm('Delete this article? This cannot be undone.')) return;
    try { await patch(`/admin/news/${id}`, { action: act }); toast(`Article ${act}ed`); load(); }
    catch (e) { toast(e.message); }
  };
  return (
    <>
      <div className="panel">
        <h3>Create article</h3>
        <form onSubmit={create}>
          <div className="form-grid">
            <div className="field"><label>Title *</label><input required maxLength={200} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="field"><label>Category</label>
              <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}>
                <option value="">—</option>
                {data?.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            <div className="field full"><label>Excerpt</label><input maxLength={500} value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} /></div>
            <div className="field full"><label>Body (basic HTML allowed — sanitized on save)</label>
              <textarea rows={6} value={form.body_html} onChange={e => setForm(f => ({ ...f, body_html: e.target.value }))} /></div>
          </div>
          <button className="btn btn-primary btn-sm">Save draft</button>
        </form>
      </div>
      <div className="panel">
        <h3>Articles</h3>
        <div className="table-wrap"><table>
          <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Author</th><th>Actions</th></tr></thead>
          <tbody>
            {data?.news.map(n => (
              <tr key={n.id}>
                <td><strong>{n.title}</strong><br /><span className="muted" style={{ fontSize: 12.5 }}>{n.excerpt}</span></td>
                <td>{n.category || '—'}</td>
                <td><span className={`status-pill st-${n.status}`}>{n.status}</span></td>
                <td className="muted">{n.author || '—'}</td>
                <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {n.status !== 'PUBLISHED' && <button className="btn btn-navy btn-sm" onClick={() => action(n.id, 'publish')}>Publish</button>}
                  {n.status === 'PUBLISHED' && <button className="btn btn-outline btn-sm" onClick={() => action(n.id, 'unpublish')}>Unpublish</button>}
                  <button className="btn btn-outline btn-sm" onClick={() => action(n.id, 'delete')}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}

/* -------------------- Messages -------------------- */
function MessagesView({ toast }) {
  const [rows, setRows] = useState([]);
  const load = useCallback(() => get('/admin/contact-messages').then(d => setRows(d.messages)).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="panel">
      <h3>Contact messages</h3>
      {rows.map(m => (
        <div key={m.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', opacity: m.is_read ? .65 : 1 }}>
          <strong>{m.name}</strong> <span className="muted" style={{ fontSize: 13 }}>{m.email || m.phone || ''} · {new Date(m.created_at).toLocaleString()}</span>
          {m.subject && <p style={{ fontWeight: 600, fontSize: 14 }}>{m.subject}</p>}
          <p style={{ fontSize: 14.5 }}>{m.message}</p>
          {!m.is_read && <button className="btn btn-outline btn-sm" onClick={async () => { await post(`/admin/contact-messages/${m.id}/read`, {}); load(); }}>Mark read</button>}
        </div>
      ))}
      {!rows.length && <p className="muted">No messages.</p>}
    </div>
  );
}


/* -------------------- Leadership CMS -------------------- */
function LeadershipView({ toast }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ full_name: '', position: 'Hospital Manager', manager_number: '', period: '', description: '', display_order: 100 });
  const load = useCallback(() => get('/leadership?all=1').then(d => setRows(d.leadership)).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await post('/leadership', { ...form, display_order: Number(form.display_order) || 100 });
      toast('Leader added');
      setForm({ full_name: '', position: 'Hospital Manager', manager_number: '', period: '', description: '', display_order: 100 });
      load();
    } catch (err) { toast(err.message); }
  };
  const update = async (id, body, msg) => {
    try { await patch(`/leadership/${id}`, body); toast(msg); load(); } catch (e) { toast(e.message); }
  };
  const hide = async (l) => {
    if (!confirm(`Hide ${l.full_name} from the public carousel?`)) return;
    try {
      await api(`/leadership/${l.id}`, { method: 'DELETE' });
      toast('Leader hidden'); load();
    } catch (e) { toast(e.message); }
  };
  const uploadPhoto = async (l, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    try {
      await api(`/leadership/${l.id}/photo`, { method: 'POST', body: fd });
      toast('Photo uploaded'); load();
    } catch (e) { toast(e.message); }
  };
  const editText = async (l) => {
    const description = prompt('Description / era note:', l.description || '');
    if (description === null) return;
    const period = prompt('Period label (e.g. Adare Primary Hospital era):', l.period || '');
    if (period === null) return;
    update(l.id, { description, period }, 'Leader updated');
  };

  return (
    <>
      <div className="panel">
        <h3>Add leader</h3>
        <form onSubmit={create} className="form-grid">
          <div className="field"><label>Full name *</label><input required maxLength={150} value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
          <div className="field"><label>Position *</label><input required maxLength={150} value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} /></div>
          <div className="field"><label>Manager number (e.g. 7th)</label><input maxLength={20} value={form.manager_number} onChange={e => setForm(f => ({ ...f, manager_number: e.target.value }))} /></div>
          <div className="field"><label>Period / era</label><input maxLength={80} value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value }))} /></div>
          <div className="field"><label>Display order</label><input type="number" min="0" max="1000" value={form.display_order} onChange={e => setForm(f => ({ ...f, display_order: e.target.value }))} /></div>
          <div className="field full"><label>Description</label><input maxLength={4000} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          <div className="full"><button className="btn btn-primary btn-sm">Add leader</button></div>
        </form>
      </div>
      <div className="panel">
        <h3>Leadership timeline <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>drives the homepage carousel</span></h3>
        <div className="table-wrap"><table>
          <thead><tr><th>Photo</th><th>#</th><th>Name</th><th>Period</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map(l => (
              <tr key={l.id} style={!l.active ? { opacity: .5 } : undefined}>
                <td>{l.photo_url
                  ? <img src={l.photo_url} alt="" width={44} height={55} style={{ objectFit: 'cover', borderRadius: 8, border: '2px solid var(--ochre)' }} />
                  : <span className="muted">—</span>}</td>
                <td className="mono">{l.manager_number}</td>
                <td><strong>{l.full_name}</strong><br /><span className="muted" style={{ fontSize: 12.5 }}>{l.position}</span>
                  {l.is_current && <span className="tag red" style={{ marginInlineStart: 6 }}>Current</span>}</td>
                <td className="muted" style={{ fontSize: 13 }}>{l.period || '—'}</td>
                <td className="mono">{l.display_order}</td>
                <td><span className={`status-pill ${l.active ? 'st-CONFIRMED' : 'st-REJECTED'}`}>{l.active ? 'visible' : 'hidden'}</span></td>
                <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden
                      onChange={e => uploadPhoto(l, e.target.files?.[0])} />
                  </label>
                  <button className="btn btn-outline btn-sm" onClick={() => editText(l)}>Edit</button>
                  {!l.is_current && <button className="btn btn-navy btn-sm" onClick={() => update(l.id, { is_current: true }, 'Marked current')}>Mark current</button>}
                  {l.active
                    ? <button className="btn btn-outline btn-sm" onClick={() => hide(l)}>Hide</button>
                    : <button className="btn btn-outline btn-sm" onClick={() => update(l.id, { active: true }, 'Leader shown')}>Show</button>}
                </div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="muted">No leaders yet.</td></tr>}
          </tbody>
        </table></div>
      </div>
    </>
  );
}

/* -------------------- Users -------------------- */
function UsersView({ toast }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ username: '', full_name: '', role: 'receptionist', password: '' });
  const [editingId, setEditingId] = useState(null);
  const canCreateSuperAdmin = auth.user?.role === 'super_admin';
  const load = useCallback(() => get('/admin/users').then(d => setRows(d.users)).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);
  const create = async (e) => {
    e.preventDefault();
    try {
      if (editingId === null) {
        await post('/admin/users', form);
        toast('User created');
      } else {
        await patch(`/admin/users/${editingId}`, { action: 'update', full_name: form.full_name, role: form.role });
        toast('User updated');
      }
      setEditingId(null);
      setForm({ username: '', full_name: '', role: 'receptionist', password: '' });
      load();
    }
    catch (err) { toast(err.message); }
  };
  const act = async (u, action) => {
    if (action === 'disable' && !confirm(`Disable ${u.username}?`)) return;
    if (action === 'delete' && !confirm(`Delete ${u.username}? This removes the account from staff lists but preserves audit history.`)) return;
    let body = { action };
    if (action === 'reset_password') {
      const pw = prompt('New temporary password (min 10 chars):');
      if (!pw) return;
      body.password = pw;
    }
    try { await patch(`/admin/users/${u.id}`, body); toast(action === 'delete' ? 'User deleted' : 'User updated'); load(); }
    catch (e) { toast(e.message); }
  };
  const edit = user => {
    setEditingId(user.id);
    setForm({ username: user.username, full_name: user.full_name, role: user.role, password: '' });
  };
  const cancelEdit = () => {
    setEditingId(null);
    setForm({ username: '', full_name: '', role: 'receptionist', password: '' });
  };
  return (
    <>
      <div className="panel">
        <h3>{editingId === null ? 'Create staff user' : 'Edit staff user'}</h3>
        <form onSubmit={create} className="form-grid">
          <div className="field"><label>Username *</label><input required pattern="[a-z0-9._-]{3,60}" value={form.username} disabled={editingId !== null} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>
          <div className="field"><label>Full name *</label><input required value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
          <div className="field"><label>Role *</label>
            <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              {['receptionist', 'doctor', 'nurse', 'pharmacy', 'laboratory', 'finance', 'content_manager', 'hr_admin', 'hospital_admin',
                ...(canCreateSuperAdmin ? ['super_admin'] : [])].map(r => <option key={r}>{r}</option>)}
            </select></div>
          {editingId === null && <div className="field"><label>Temp password * (min 10)</label><input type="password" autoComplete="new-password" required minLength={10} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>}
          {form.role === 'super_admin' && <p className="muted full">Only a super administrator can create or manage super administrator accounts.</p>}
          <div className="full">
            <button className="btn btn-primary btn-sm">{editingId === null ? 'Create user' : 'Save changes'}</button>
            {editingId !== null && <button type="button" className="btn btn-outline btn-sm" style={{ marginInlineStart: 8 }} onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>
      </div>
      <div className="panel">
        <h3>Staff accounts</h3>
        <div className="table-wrap"><table>
          <thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Last login</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map(u => (
              <tr key={u.id}>
                <td className="mono">{u.username}</td><td>{u.full_name}</td><td>{u.role}</td>
                <td className="muted">{u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'never'}</td>
                <td><span className={`status-pill ${u.is_active ? 'st-CONFIRMED' : 'st-REJECTED'}`}>{u.is_active ? 'active' : 'disabled'}</span></td>
                <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(canCreateSuperAdmin || u.role !== 'super_admin') && <button className="btn btn-outline btn-sm" onClick={() => edit(u)}>Edit</button>}
                  <button className="btn btn-outline btn-sm" disabled={!canCreateSuperAdmin && u.role === 'super_admin'} onClick={() => act(u, 'reset_password')}>Reset pw</button>
                  <button className="btn btn-outline btn-sm" disabled={u.id === auth.user?.id || (!canCreateSuperAdmin && u.role === 'super_admin')} onClick={() => act(u, u.is_active ? 'disable' : 'enable')}>{u.is_active ? 'Disable' : 'Enable'}</button>
                  <button className="btn btn-outline btn-sm doctor-delete-button" disabled={u.id === auth.user?.id || (!canCreateSuperAdmin && u.role === 'super_admin')} onClick={() => act(u, 'delete')}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}

/* -------------------- Audit -------------------- */
function AuditView({ toast }) {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ action: '', user: '' });
  useEffect(() => {
    const id = setTimeout(() => {
      const p = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
      get(`/admin/audit?${p}`).then(d => setRows(d.logs)).catch(e => toast(e.message));
    }, 250);
    return () => clearTimeout(id);
  }, [filters, toast]);
  return (
    <div className="panel">
      <h3>Audit log</h3>
      <div className="filter-row">
        <input placeholder="Action e.g. LOGIN" value={filters.action} onChange={e => setFilters(f => ({ ...f, action: e.target.value }))} />
        <input placeholder="Actor" value={filters.user} onChange={e => setFilters(f => ({ ...f, user: e.target.value }))} />
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Entity</th><th>Detail</th><th>IP</th></tr></thead>
        <tbody>
          {rows.map(l => (
            <tr key={l.id}><td className="mono" style={{ fontSize: 12 }}>{new Date(l.created_at).toLocaleString()}</td>
              <td>{l.actor}</td><td className="muted">{l.role_code || '—'}</td><td className="mono" style={{ fontSize: 12 }}>{l.action}</td>
              <td className="mono" style={{ fontSize: 12 }}>{l.entity}{l.entity_id ? `#${l.entity_id}` : ''}</td>
              <td className="muted" style={{ fontSize: 13 }}>{l.detail || ''}</td><td className="mono" style={{ fontSize: 11 }}>{l.ip || ''}</td></tr>
          ))}
          {!rows.length && <tr><td colSpan={7} className="muted">No entries.</td></tr>}
        </tbody>
      </table></div>
    </div>
  );
}

/* -------------------- Procurement -------------------- */
function ProcurementView({ toast }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', price: '', deadline: '', document: null });
  const load = useCallback(() => get('/admin/procurement').then(d => setRows(d.tenders)).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);
  const upload = async (event) => {
    event.preventDefault();
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => { if (value !== null && value !== '') body.append(key, value); });
    try {
      const response = await fetch('/api/admin/procurement', { method: 'POST', headers: { Authorization: `Bearer ${auth.token}` }, body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Upload failed.');
      toast('Tender uploaded'); setForm({ title: '', description: '', price: '', deadline: '', document: null }); event.target.reset(); load();
    } catch (e) { toast(e.message); }
  };
  const release = async (row) => { try { await patch(`/admin/procurement/${row.id}/release`, {}); toast(`${row.reference} released`); load(); } catch (e) { toast(e.message); } };
  return <>
    <form className="panel" onSubmit={upload}>
      <h3>Upload tender / procurement document</h3>
      <p className="muted" style={{ marginBottom: 14 }}>Buyers must submit payment. Finance verifies it, then an administrator releases the file.</p>
      <div className="form-grid"><div className="field"><label htmlFor="td-title">Title</label><input id="td-title" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div className="field"><label htmlFor="td-price">Price (ETB, optional)</label><input id="td-price" type="number" min="0.01" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></div><div className="field"><label htmlFor="td-deadline">Deadline</label><input id="td-deadline" type="datetime-local" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></div><div className="field"><label htmlFor="td-file">Tender file</label><input id="td-file" required type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.zip" onChange={e => setForm({ ...form, document: e.target.files?.[0] || null })} /></div></div>
      <div className="field"><label htmlFor="td-description">Description</label><textarea id="td-description" rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      <button className="btn btn-primary">Upload and publish</button>
    </form>
    <div className="panel"><h3>Tender documents</h3><div className="table-wrap"><table><thead><tr><th>Reference</th><th>Title</th><th>Price</th><th>Payments</th><th>Release</th><th>Action</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td className="mono">{row.reference}</td><td>{row.title}</td><td>{row.price ? `${row.price} ${row.currency}` : 'Not set'}</td><td>{row.payment_count} total · {row.pending_payments} pending</td><td>{row.released_at ? new Date(row.released_at).toLocaleString() : 'Locked'}</td><td>{row.released_at ? <span className="status-pill st-CONFIRMED">released</span> : <button className="btn btn-outline btn-sm" onClick={() => release(row)}>Release file</button>}</td></tr>)}{!rows.length && <tr><td colSpan="6" className="muted">No tender documents.</td></tr>}</tbody></table></div></div>
  </>;
}

const emptyDoctorForm = {
  full_name: '', title: '', specialty: '', department_id: '',
  qualifications: '', languages: 'Amharic, English',
  working_days: 'Mon–Fri', working_hours: '8:00–17:00',
  accepts_appointments: true, biography: '',
};

function DoctorImagesView({ toast }) {
  const [rows, setRows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentError, setDepartmentError] = useState('');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [deletingDoctorId, setDeletingDoctorId] = useState(null);
  const [form, setForm] = useState({ ...emptyDoctorForm });
  const canAddDoctor = ['hospital_admin', 'super_admin'].includes(auth.user?.role);
  const load = useCallback(() => get('/doctors').then(d => setRows(d.doctors || [])).catch(e => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!canAddDoctor) return;
    get('/departments').then(data => setDepartments(data.departments || [])).catch(error => setDepartmentError(error.message));
  }, [canAddDoctor]);
  const saveDoctor = async event => {
    event.preventDefault();
    if (!canAddDoctor || creating) return;
    const doctorId = editingDoctorId;
    setCreating(true);
    setFormError('');
    try {
      const payload = { ...form, department_id: form.department_id ? Number(form.department_id) : null };
      const data = doctorId
        ? await patch(`/admin/doctors/${doctorId}`, payload)
        : await post('/admin/doctors', payload);
      setEditingDoctorId(null);
      setForm({ ...emptyDoctorForm });
      toast(`${data.doctor.full_name} ${doctorId ? 'updated' : 'added to the doctor directory'}`);
      load();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setCreating(false);
    }
  };
  const editDoctor = doctor => {
    setEditingDoctorId(doctor.id);
    setForm({
      full_name: doctor.full_name,
      title: doctor.title || '',
      specialty: doctor.specialty || '',
      department_id: doctor.department_id ? String(doctor.department_id) : '',
      qualifications: doctor.qualifications || '',
      languages: doctor.languages || '',
      working_days: doctor.working_days || '',
      working_hours: doctor.working_hours || '',
      accepts_appointments: Boolean(doctor.accepts_appointments),
      biography: doctor.biography || '',
    });
    setFormError('');
  };
  const cancelEdit = () => {
    setEditingDoctorId(null);
    setForm({ ...emptyDoctorForm });
    setFormError('');
  };
  const deleteDoctor = async doctor => {
    if (!canAddDoctor || !window.confirm(`Remove ${doctor.full_name} from the public doctor directory? Existing appointments will be retained.`)) return;
    setDeletingDoctorId(doctor.id);
    try {
      await api(`/admin/doctors/${doctor.id}`, { method: 'DELETE' });
      if (editingDoctorId === doctor.id) cancelEdit();
      toast(`${doctor.full_name} removed from the public directory`);
      load();
    } catch (error) {
      toast(error.message);
    } finally {
      setDeletingDoctorId(null);
    }
  };
  const upload = async (doctor, file) => {
    if (!file) return;
    const body = new FormData(); body.append('photo', file);
    try {
      const response = await fetch(`/api/admin/doctors/${doctor.id}/photo`, { method: 'POST', headers: { Authorization: `Bearer ${auth.token}` }, body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Upload failed.');
      toast(`Photo uploaded for ${doctor.full_name}`); load();
    } catch (error) { toast(error.message); }
  };
  return (
    <>
      <div className="panel">
        <h3>Doctor images</h3>
        <p className="muted" style={{ marginBottom: 14 }}>Upload hospital-approved portraits for doctors. JPEG, PNG and WebP up to 5 MB.</p>
        {canAddDoctor && (
          <form className="doctor-create-form" onSubmit={saveDoctor}>
            <h4>{editingDoctorId ? `Edit ${rows.find(doctor => doctor.id === editingDoctorId)?.full_name || 'doctor'}` : 'Add a doctor'}</h4>
            <p className="muted">Hospital administrators can add or edit a professional profile, then upload the portrait below.</p>
            {departmentError && <div className="alert error" role="alert">Departments could not be loaded: {departmentError}</div>}
            {formError && <div className="alert error" role="alert">{formError}</div>}
            <div className="doctor-create-grid">
              <div className="field">
                <label htmlFor="doctor-full-name">Full name *</label>
                <input id="doctor-full-name" required minLength={2} maxLength={150} value={form.full_name}
                  onChange={event => setForm(current => ({ ...current, full_name: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-title">Professional title</label>
                <input id="doctor-title" maxLength={120} placeholder="e.g. General Surgeon" value={form.title}
                  onChange={event => setForm(current => ({ ...current, title: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-specialty">Specialty</label>
                <input id="doctor-specialty" maxLength={150} value={form.specialty}
                  onChange={event => setForm(current => ({ ...current, specialty: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-department">Department</label>
                <select id="doctor-department" value={form.department_id}
                  onChange={event => setForm(current => ({ ...current, department_id: event.target.value }))}>
                  <option value="">No department selected</option>
                  {departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="doctor-qualifications">Qualifications</label>
                <input id="doctor-qualifications" maxLength={255} value={form.qualifications}
                  onChange={event => setForm(current => ({ ...current, qualifications: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-languages">Languages</label>
                <input id="doctor-languages" maxLength={150} value={form.languages}
                  onChange={event => setForm(current => ({ ...current, languages: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-working-days">Working days</label>
                <input id="doctor-working-days" maxLength={120} value={form.working_days}
                  onChange={event => setForm(current => ({ ...current, working_days: event.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="doctor-working-hours">Working hours</label>
                <input id="doctor-working-hours" maxLength={120} value={form.working_hours}
                  onChange={event => setForm(current => ({ ...current, working_hours: event.target.value }))} />
              </div>
              <div className="field doctor-create-wide">
                <label htmlFor="doctor-biography">Biography</label>
                <textarea id="doctor-biography" maxLength={5000} rows={3} value={form.biography}
                  onChange={event => setForm(current => ({ ...current, biography: event.target.value }))} />
              </div>
              <label className="doctor-create-appointments">
                <input type="checkbox" checked={form.accepts_appointments}
                  onChange={event => setForm(current => ({ ...current, accepts_appointments: event.target.checked }))} />
                Accepts online appointments
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
              {creating ? 'Saving doctor…' : editingDoctorId ? 'Save changes' : 'Add doctor'}
            </button>
            {editingDoctorId !== null && <button type="button" className="btn btn-outline btn-sm" style={{ marginInlineStart: 8 }} onClick={cancelEdit}>Cancel</button>}
          </form>
        )}
      </div>
      <div className="panel">
        <h3>Current doctor portraits</h3>
        <div className="table-wrap"><table><thead><tr><th>Doctor</th><th>Current image</th><th>Upload</th><th>Profile actions</th></tr></thead><tbody>
          {rows.map(doctor => (
            <tr key={doctor.id}>
              <td><strong>{doctor.full_name}</strong><br /><span className="muted">{doctor.title}</span></td>
              <td>{doctor.photo_path ? <img src={doctor.photo_path} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: '50%' }} /> : <span className="muted">No photo</span>}</td>
              <td><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Upload photo for ${doctor.full_name}`} onChange={event => upload(doctor, event.target.files?.[0])} /></td>
              <td>{canAddDoctor ? <div className="doctor-profile-actions">
                <button type="button" className="btn btn-outline btn-sm" disabled={creating || deletingDoctorId !== null} onClick={() => editDoctor(doctor)}>Edit</button>
                <button type="button" className="btn btn-outline btn-sm doctor-delete-button" disabled={deletingDoctorId !== null} onClick={() => deleteDoctor(doctor)}>{deletingDoctorId === doctor.id ? 'Removing…' : 'Delete'}</button>
              </div> : <span className="muted">—</span>}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={4} className="muted">No active doctors found.</td></tr>}
        </tbody></table></div>
      </div>
    </>
  );
}

/* -------------------- Reports -------------------- */
function ReportsView({ toast }) {
  const [report, setReport] = useState(null);
  const [range, setRange] = useState(() => {
    const to = new Date().toISOString().slice(0, 10);
    return { from: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), to };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (range.from && range.to && range.from > range.to) {
      setError('Start date must be on or before the end date.');
      return;
    }
    const p = new URLSearchParams();
    if (range.from) p.set('from', range.from);
    if (range.to) p.set('to', range.to);
    setBusy(true);
    setError('');
    try {
      setReport(await get(`/admin/reports/appointments?${p}`));
    } catch (e) {
      setError(e.message);
      toast(e.message);
    } finally {
      setBusy(false);
    }
  }, [range, toast]);
  useEffect(() => { load(); }, []);
  const downloadCsv = () => {
    if (!report) return;
    const rows = [
      ['Adare General Hospital — Appointment Report'],
      ['From', report.from, 'To', report.to],
      [],
      ['Appointments by day'],
      ['Date', 'Appointments'],
      ...report.by_day.map(row => [String(row.day).slice(0, 10), row.c]),
      [],
      ['Appointments by department'],
      ['Department', 'Appointments'],
      ...report.by_department.map(row => [row.department, row.c]),
      [],
      ['Appointments by status'],
      ['Status', 'Appointments'],
      ...report.by_status.map(row => [row.status, row.c]),
      [],
      ['Cancellations and no-shows', report.cancellations],
    ];
    const csv = rows.map(row => row.map(value => {
      const text = String(value ?? '');
      const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `adare-appointment-report-${report.from}-to-${report.to}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="panel report-panel">
      <div className="report-toolbar no-print">
        <div><h3>Appointment report</h3><p className="muted">Generate a report for the selected date range.</p></div>
        <div className="report-actions">
          <button className="btn btn-outline btn-sm" disabled={!report || busy} onClick={downloadCsv}>Download CSV</button>
          <button className="btn btn-outline btn-sm" disabled={!report || busy} onClick={() => window.print()}>Print / Save PDF</button>
        </div>
      </div>
      <div className="filter-row report-filters no-print">
        <label>From <input type="date" value={range.from} onChange={e => setRange(r => ({ ...r, from: e.target.value }))} /></label>
        <label>To <input type="date" value={range.to} onChange={e => setRange(r => ({ ...r, to: e.target.value }))} /></label>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={load}>{busy ? 'Generating…' : 'Generate report'}</button>
      </div>
      {error && <div className="alert error no-print" role="alert">{error}</div>}
      {report && (
        <section className="report-print-area" aria-label="Generated appointment report">
          <header className="report-print-header"><h2>Adare General Hospital</h2><p>Appointment activity report · {report.from} to {report.to}</p></header>
          <div className="report-summary">
            <div><strong>{report.by_day.reduce((sum, row) => sum + Number(row.c), 0)}</strong><span>Total requests</span></div>
            <div><strong>{report.cancellations}</strong><span>Cancellations / no-shows</span></div>
          </div>
          <div className="report-data-grid">
            <div><h4>By department</h4>
              <div className="table-wrap"><table><thead><tr><th>Department</th><th>Requests</th></tr></thead><tbody>
                {report.by_department.map(r => <tr key={r.department}><td>{r.department}</td><td><strong>{r.c}</strong></td></tr>)}
                {!report.by_department.length && <tr><td colSpan={2} className="muted">No appointments in this period.</td></tr>}
              </tbody></table></div></div>
            <div><h4>By status</h4>
              <div className="table-wrap"><table><thead><tr><th>Status</th><th>Appointments</th></tr></thead><tbody>
                {report.by_status.map(r => <tr key={r.status}><td><span className={`status-pill st-${r.status}`}>{r.status}</span></td><td><strong>{r.c}</strong></td></tr>)}
                {!report.by_status.length && <tr><td colSpan={2} className="muted">No appointments in this period.</td></tr>}
              </tbody></table></div></div>
          </div>
          <div className="report-daily"><h4>Daily appointment requests</h4>
            <div className="table-wrap"><table><thead><tr><th>Date</th><th>Requests</th></tr></thead><tbody>
              {report.by_day.map(r => <tr key={String(r.day)}><td>{String(r.day).slice(0, 10)}</td><td><strong>{r.c}</strong></td></tr>)}
              {!report.by_day.length && <tr><td colSpan={2} className="muted">No appointments in this period.</td></tr>}
            </tbody></table></div>
          </div>
        </section>
      )}
    </div>
  );
}

const impactStatFields = [
  { key: 'stat_years_of_service', label: 'Years of service', type: 'number' },
  { key: 'stat_departments', label: 'Medical departments', type: 'number' },
  { key: 'stat_health_professionals', label: 'Healthcare professionals', type: 'number' },
  { key: 'stat_opd_attendances', label: 'OPD attendances (latest year)', type: 'number' },
  { key: 'stat_emergency_visits', label: 'Emergency visits (same year)', type: 'number' },
  { key: 'stat_emergency_availability', label: 'Emergency availability', type: 'text', placeholder: '24/7' },
];

function SettingsView({ toast }) {
  const [heartbeat, setHeartbeat] = useState(null);
  const [impactStats, setImpactStats] = useState(null);
  const [busy, setBusy] = useState(false);
  const [savingStat, setSavingStat] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    get('/settings').then(data => {
      const settings = data.settings || {};
      setHeartbeat(settings.site_heartbeat === 'true');
      setImpactStats(Object.fromEntries(impactStatFields.map(({ key }) => [key, settings[key] ?? ''])));
    }).catch(err => setError(err.message));
  }, []);

  const toggleHeartbeat = async () => {
    if (heartbeat === null || busy) return;
    const next = !heartbeat;
    setBusy(true);
    setError('');
    try {
      await patch('/admin/settings', { key: 'site_heartbeat', value: String(next) });
      setHeartbeat(next);
      window.dispatchEvent(new CustomEvent('site-heartbeat-change', { detail: { enabled: next } }));
      toast(`Website heartbeat ${next ? 'enabled' : 'disabled'}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const saveImpactStat = async field => {
    if (!impactStats || savingStat) return;
    const value = String(impactStats[field.key] ?? '').trim();
    const valid = field.type === 'number'
      ? /^\d{1,15}$/.test(value)
      : value.length > 0 && value.length <= 40 && !/[\r\n]/.test(value);
    if (!valid) {
      setError(field.type === 'number'
        ? `${field.label} must be a non-negative whole number.`
        : `${field.label} must be 1–40 characters on one line.`);
      return;
    }

    setSavingStat(field.key);
    setError('');
    try {
      await patch('/admin/settings', { key: field.key, value });
      toast(`${field.label} updated`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingStat('');
    }
  };

  return (
    <>
      <div className="panel">
        <h3>Homepage impact statistics</h3>
        <p className="muted" style={{ marginBottom: 16 }}>
          Only hospital and super administrators can update these public homepage figures. Changes are visible to visitors after the page refreshes.
        </p>
        {error && <div className="alert error" role="alert" style={{ marginBottom: 14 }}>{error}</div>}
        {impactStats === null ? <p className="muted">Loading statistics…</p> : (
          <div className="impact-stat-grid">
            {impactStatFields.map(field => (
              <div className="impact-stat-editor" key={field.key}>
                <div className="field">
                  <label htmlFor={`impact-${field.key}`}>{field.label}</label>
                  <input id={`impact-${field.key}`} type={field.type} min={field.type === 'number' ? '0' : undefined}
                    step={field.type === 'number' ? '1' : undefined} maxLength={field.type === 'text' ? 40 : undefined}
                    placeholder={field.placeholder} value={impactStats[field.key]}
                    onChange={event => setImpactStats(stats => ({ ...stats, [field.key]: event.target.value }))} />
                </div>
                <button type="button" className="btn btn-primary btn-sm"
                  disabled={savingStat !== ''} onClick={() => saveImpactStat(field)}>
                  {savingStat === field.key ? 'Saving…' : 'Save'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel">
        <h3>Website appearance</h3>
        <p className="muted" style={{ marginBottom: 16 }}>
          Control the animated heartbeat effect shown across the public hospital website.
        </p>
        <div className="site-setting-row">
          <div>
            <strong>Heartbeat animation</strong>
            <p className="muted" style={{ fontSize: 13 }}>
              {heartbeat === null ? 'Loading setting…' : heartbeat ? 'Currently visible to website visitors.' : 'Currently hidden from website visitors.'}
            </p>
          </div>
          <button type="button" className={`site-setting-toggle ${heartbeat ? 'on' : ''}`}
            role="switch" aria-checked={heartbeat === true} aria-label="Heartbeat animation"
            disabled={heartbeat === null || busy} onClick={toggleHeartbeat}>
            <span />
            {busy ? 'Saving…' : heartbeat ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </>
  );
}

/* -------------------- Shell -------------------- */
export default function Staff() {
  const location = useLocation();
  const isResetPage = location.pathname === '/staff/reset-password';
  const resetToken = isResetPage ? new URLSearchParams(location.hash.slice(1)).get('token') || '' : '';
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [view, setView] = useState('dashboard');
  const [sideOpen, setSideOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [notif, setNotif] = useState({ list: [], unread: 0, open: false });
  const idRef = useRef(0);

  const toast = useCallback((text) => {
    const id = ++idRef.current;
    setToasts(t => [...t, { id, text }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800);
  }, []);

  useEffect(() => {
    document.title = 'HMS Staff — Adare General Hospital';
    if (isResetPage) {
      setReady(true);
      return;
    }
    tryRefresh().then(() => {
      setSignedIn(!!auth.user && auth.user.role !== 'patient');
      setReady(true);
    });
  }, [isResetPage]);

  const loadNotif = useCallback(() => {
    get('/admin/notifications').then(d => setNotif(n => ({ ...n, list: d.notifications, unread: d.unread_count }))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!signedIn) return;
    loadNotif();
    const stop = connectEvents((ev, data) => {
      if (ev === 'notification') { toast(`${data.title}: ${data.body}`); loadNotif(); }
    });
    const poll = setInterval(loadNotif, 30000); // fallback alongside SSE
    return () => { stop && stop(); clearInterval(poll); };
  }, [signedIn, loadNotif, toast]);

  if (!ready) return <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }} className="muted">Loading…</div>;
  if (isResetPage) return <ResetPassword token={resetToken} />;
  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;

  const role = auth.user.role;
  const items = NAV.filter(([, , roles]) => canSee(role, roles));
  const signOut = async () => { try { await post('/auth/logout', {}); } catch {} auth.clear(); setSignedIn(false); };

  const views = {
    dashboard: <DashboardView go={setView} toast={toast} />, appointments: <AppointmentsView toast={toast} />,
    patients: <PatientsView toast={toast} />, payments: <PaymentsView toast={toast} />,
    news: <NewsView toast={toast} />, messages: <MessagesView toast={toast} />,
    research: <ResearchDocumentsView toast={toast} />,
    leadership: <LeadershipView toast={toast} />,
    procurement: <ProcurementView toast={toast} />,
    credentials: <HRCredentialsView />,
    doctors: <DoctorImagesView toast={toast} />,
    users: <UsersView toast={toast} />, settings: <SettingsView toast={toast} />,
    audit: <AuditView toast={toast} />, reports: <ReportsView toast={toast} />,
  };
  const activeView = items.some(([key]) => key === view) ? view : items[0]?.[0] || 'dashboard';

  return (
    <div className="dash">
      <aside className={`dash-side ${sideOpen ? 'open' : ''}`}>
        <div className="who">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <img src="/logo-192.png" alt="" width="34" height="34" style={{ borderRadius: '50%', background: '#fff', border: '2px solid var(--ochre)' }} />
            <p className="mono" style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ochre)' }}>Adare General Hospital</p>
          </div>
          <p className="n">{auth.user.name}</p>
          <p className="r">{role}</p>
        </div>
        <nav className="dash-nav" aria-label="Staff navigation">
          {items.map(([v, label]) => (
            <button key={v} className={activeView === v ? 'active' : ''} onClick={() => { setView(v); setSideOpen(false); }}>{label}</button>
          ))}
          <button onClick={signOut} style={{ marginTop: 12, color: '#FFB3B6' }}>⎋ Sign out</button>
          <a href="/" style={{ display: 'block', padding: '12px 18px', fontSize: 13.5, color: '#8FA5B8' }}>← Public website</a>
        </nav>
      </aside>
      <div className="dash-main">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <button className="btn btn-outline btn-sm" style={{ display: 'inline-flex' }} onClick={() => setSideOpen(o => !o)} aria-label="Toggle menu">☰</button>
          <h2 style={{ color: 'var(--navy)', fontSize: 20, marginRight: 'auto', textTransform: 'capitalize' }}>{activeView}</h2>
          <div style={{ position: 'relative' }}>
            <button className="btn btn-outline btn-sm" aria-label={`Notifications, ${notif.unread} unread`}
              onClick={() => setNotif(n => ({ ...n, open: !n.open }))}>
              🔔 {notif.unread > 0 && <span className="tag red">{notif.unread}</span>}
            </button>
            {notif.open && (
              <div style={{ position: 'absolute', insetInlineEnd: 0, top: '110%', width: 340, maxHeight: 400, overflow: 'auto', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, boxShadow: 'var(--shadow-lg)', zIndex: 100 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--line)' }}>
                  <strong>Notifications</strong>
                  <button className="btn btn-ghost btn-sm" onClick={async () => { await post('/admin/notifications/read', { all: true }); loadNotif(); }}>Mark all read</button>
                </div>
                {notif.list.map(n => (
                  <div key={n.id} style={{ padding: '10px 14px', borderBottom: '1px solid var(--line)', background: n.is_read ? 'transparent' : 'color-mix(in srgb, var(--ochre) 8%, transparent)' }}>
                    <strong style={{ fontSize: 14 }}>{n.title}</strong>
                    <p className="muted" style={{ fontSize: 13 }}>{n.body}</p>
                    <p className="meta">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                ))}
                {!notif.list.length && <p className="muted" style={{ padding: 14 }}>No notifications.</p>}
              </div>
            )}
          </div>
        </div>
        {views[activeView]}
      </div>
      <Toasts items={toasts} />
    </div>
  );
}
