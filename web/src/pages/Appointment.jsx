// Real appointment booking (spec §9): validate → API → PostgreSQL →
// reference number → PENDING → receptionist dashboard. No fake success.
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { get, post } from '../lib/api.js';
import { ETHIOPIAN_MONTHS, formatEthiopianDate, getEthiopianDate, getEthiopianMonthDays } from '../lib/ethiopianCalendar.js';

const init = {
  patient_name: '', phone: '', email: '', gender: '', date_of_birth: '',
  department_id: '', doctor_id: '', service_id: '', preferred_date: '',
  preferred_time: '', reason: '', is_emergency: false, insurance_type: 'none', notes: '',
};

const featuredDoctors = [
  {
    name: 'Dr. Elias Gullma Gelan',
    specialty: 'Internal Medicine Specialist',
    tag: 'Internal Medicine',
    bio: 'Dr. Elias is known for patient-centered care, thoughtful listening, and clear guidance for long-term health management.',
  },
  {
    name: 'Dr. Tariku Dobaro Buko',
    specialty: 'Internal Medicine Specialist',
    tag: 'Internal Medicine',
    bio: 'Dr. Tariku helps patients understand complex symptoms and treatment options with compassion and practical advice.',
  },
  {
    name: 'Dr. Asibew Yaekob Atara',
    specialty: 'Internal Medicine Specialist',
    tag: 'Internal Medicine',
    bio: 'Dr. Asibew combines clinical expertise with a calm, reassuring approach that makes each consultation feel supportive and clear.',
  },
  {
    name: 'Dr. Tinsae Genet Eskezaw',
    specialty: 'Gynecologist',
    tag: 'Gynecology',
    bio: 'Dr. Tinsae provides respectful, patient-centered gynecological care and clear guidance for women’s health concerns.',
  },
];

function YellowFeverAppointment() {
  const [step, setStep] = useState('details');
  const [details, setDetails] = useState({
    fullName: '',
    dateOfBirth: '',
    passportNumber: '',
    mobileNumber: '',
    email: '',
  });
  const [ethiopianBirthDate, setEthiopianBirthDate] = useState({ year: '', month: '', day: '' });
  const [selectedCentre, setSelectedCentre] = useState('');
  const localToday = new Date();
  localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset());
  const today = localToday.toISOString().slice(0, 10);
  const currentEthiopianYear = getEthiopianDate(today).year;
  const birthYears = Array.from({ length: 131 }, (_, index) => currentEthiopianYear - index);
  const birthMonthDays = useMemo(() => (
    ethiopianBirthDate.year && ethiopianBirthDate.month
      ? getEthiopianMonthDays(Number(ethiopianBirthDate.year), Number(ethiopianBirthDate.month), '0001-01-01')
        .filter(({ gregorianDate }) => gregorianDate <= today)
      : []
  ), [ethiopianBirthDate.year, ethiopianBirthDate.month, today]);

  const updateDetails = (field) => (event) => {
    setDetails(current => ({ ...current, [field]: event.target.value }));
  };

  const updateEthiopianBirthDate = (field) => (event) => {
    const next = { ...ethiopianBirthDate, [field]: event.target.value };
    if (field !== 'day') next.day = '';
    setEthiopianBirthDate(next);
    const selectedDay = field === 'day'
      ? birthMonthDays.find(({ day }) => String(day) === next.day)
      : null;
    setDetails(current => ({ ...current, dateOfBirth: selectedDay?.gregorianDate || '' }));
  };

  const continueToCentres = (event) => {
    event.preventDefault();
    setStep('centre');
  };

  return (
    <section className="yellow-fever-section" aria-labelledby="yellow-fever-title">
      <div className="yellow-fever-banner">
        <div className="yellow-fever-heading">
          <span className="yellow-fever-icon" aria-hidden="true">✚</span>
          <div>
            <span className="yellow-fever-eyebrow">TRAVEL HEALTH SERVICE</span>
            <h2 id="yellow-fever-title">Yellow Fever Vaccine Appointment</h2>
            <p>Start a separate appointment request for yellow fever vaccination.</p>
          </div>
        </div>
        <img className="yellow-fever-image" src="/hospital-images/yellow-fever-mosquito.png"
          alt="Close-up photograph of a mosquito against a green background." loading="lazy" decoding="async" />
      </div>

      <div className="yellow-fever-progress" aria-label={`Step ${step === 'details' ? 1 : 2} of 2`}>
        <span className={step === 'details' ? 'active' : 'complete'}>1. Personal information</span>
        <span className={step === 'centre' ? 'active' : ''}>2. Select centre</span>
      </div>

      {step === 'details' ? (
        <form className="yellow-fever-form" onSubmit={continueToCentres}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="yf-full-name">Full Name *</label>
              <input id="yf-full-name" required autoComplete="name" value={details.fullName}
                onChange={updateDetails('fullName')} placeholder="Enter your full name" />
            </div>
            <div className="field full">
              <label htmlFor="yf-date-of-birth-year">Date of Birth * (Ethiopian calendar)</label>
              <div className="yellow-fever-date-fields">
                <select id="yf-date-of-birth-year" required aria-label="Ethiopian birth year"
                  value={ethiopianBirthDate.year} onChange={updateEthiopianBirthDate('year')}>
                  <option value="">Year</option>
                  {birthYears.map(year => <option key={year} value={year}>{year} E.C.</option>)}
                </select>
                <select required aria-label="Ethiopian birth month" value={ethiopianBirthDate.month}
                  onChange={updateEthiopianBirthDate('month')}>
                  <option value="">Month</option>
                  {ETHIOPIAN_MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
                </select>
                <select required aria-label="Ethiopian birth day" value={ethiopianBirthDate.day}
                  onChange={updateEthiopianBirthDate('day')}>
                  <option value="">Day</option>
                  {birthMonthDays.map(({ day }) => <option key={day} value={day}>{day}</option>)}
                </select>
              </div>
              <small className="yellow-fever-date-note">
                {details.dateOfBirth
                  ? `Selected: ${formatEthiopianDate(details.dateOfBirth)} · Gregorian ${details.dateOfBirth}`
                  : 'Choose the Ethiopian year, month, and day of birth.'}
              </small>
            </div>
            <div className="field">
              <label htmlFor="yf-passport">Passport Number *</label>
              <input id="yf-passport" required autoComplete="off" value={details.passportNumber}
                onChange={updateDetails('passportNumber')} placeholder="Enter passport number" />
            </div>
            <div className="field">
              <label htmlFor="yf-mobile">Mobile Number *</label>
              <input id="yf-mobile" required type="tel" autoComplete="tel" value={details.mobileNumber}
                onChange={updateDetails('mobileNumber')} placeholder="+251..." />
            </div>
            <div className="field full">
              <label htmlFor="yf-email">Email *</label>
              <input id="yf-email" required type="email" autoComplete="email" value={details.email}
                onChange={updateDetails('email')} placeholder="name@example.com" />
            </div>
          </div>
          <button className="btn yellow-fever-button" type="submit">
            Continue to Select Centre <span aria-hidden="true">→</span>
          </button>
        </form>
      ) : (
        <div className="yellow-fever-centres">
          <h3>Select a centre</h3>
          <p className="muted">Choose where you would like to request your vaccination appointment.</p>
          <label className={`yellow-fever-centre${selectedCentre ? ' selected' : ''}`}>
            <input type="radio" name="yellow-fever-centre" value="adare-hawassa"
              checked={selectedCentre === 'adare-hawassa'} onChange={event => setSelectedCentre(event.target.value)} />
            <span>
              <strong>Adare General Hospital</strong>
              <small>Hawassa, Sidama Region, Ethiopia</small>
            </span>
          </label>
          {selectedCentre && (
            <p className="yellow-fever-selection" role="status">
              Adare General Hospital selected. This step does not submit or reserve an appointment.
            </p>
          )}
          <button className="btn btn-outline" type="button" onClick={() => setStep('details')}>
            Back to Personal Information
          </button>
        </div>
      )}
      <p className="yellow-fever-privacy">
        Your details are only held in this page while you continue; this preview does not submit or store a vaccine booking.
      </p>
    </section>
  );
}

export default function Appointment() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ ...init, doctor_id: params.get('doctor') || '', service_id: params.get('service') || '' });
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [ethiopianDate, setEthiopianDate] = useState({ year: '', month: '', day: '' });
  const [status, setStatus] = useState({ reference: '', phone: '', result: null, error: '' });

  useEffect(() => {
    if (window.location.hash !== '#yellow-fever-vaccination') return undefined;
    const frame = requestAnimationFrame(() => {
      document.getElementById('yellow-fever-vaccination')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    document.title = 'Book an Appointment — Adare General Hospital';
    get('/departments').then(d => setDepartments(d.departments || []));
    get('/doctors').then(d => setDoctors(d.doctors || []));
    get('/services').then(d => setServices((d.services || []).filter(s => s.bookable)));
  }, []);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const body = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
        service_id: form.service_id ? Number(form.service_id) : null,
        gender: form.gender || undefined,
        insurance_type: form.insurance_type || undefined,
      };
      const d = await post('/appointments', body);
      setResult({ ...d.appointment, email: body.email, email_sent: d.email_sent });
      setForm(init);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  const checkStatus = async (e) => {
    e.preventDefault();
    setStatus(s => ({ ...s, error: '', result: null }));
    try {
      const d = await get(`/appointments/status?reference=${encodeURIComponent(status.reference)}&phone=${encodeURIComponent(status.phone)}`);
      setStatus(s => ({ ...s, result: d.appointment }));
    } catch (err) {
      setStatus(s => ({ ...s, error: err.message }));
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const currentEthiopianYear = getEthiopianDate(today).year;
  const availableYears = Array.from({ length: 3 }, (_, index) => currentEthiopianYear + index);
  const ethiopianMonthDays = useMemo(() => (
    ethiopianDate.year && ethiopianDate.month
      ? getEthiopianMonthDays(Number(ethiopianDate.year), Number(ethiopianDate.month), today)
      : []
  ), [ethiopianDate.year, ethiopianDate.month, today]);

  const updateEthiopianDate = (field) => (event) => {
    const next = { ...ethiopianDate, [field]: event.target.value };
    if (field !== 'day') next.day = '';
    setEthiopianDate(next);
    const selectedDay = ethiopianMonthDays.find(({ day }) => String(day) === next.day);
    setForm(current => ({ ...current, preferred_date: selectedDay?.gregorianDate || '' }));
  };

  return (
    <div className="wrap appointment-page" style={{ padding: '34px 20px 60px', maxWidth: 1080 }}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / Appointments</nav>
      <header className="appointment-intro">
        <div className="appointment-intro-copy">
          <span className="appointment-eyebrow">ACCESSIBLE, TIMELY CARE</span>
          <h1>Book a consultation with our specialist team</h1>
          <p>At Adare General Hospital, we make it easier to access trusted care when you need it most. Choose a department or doctor, select a convenient appointment time, and our team will confirm your visit.</p>
        </div>
        <div className="appointment-promise">
          <span className="appointment-promise-icon" aria-hidden="true">✦</span>
          <div><strong>Personal care, made simple</strong><span>Our reception team reviews every request and helps arrange the right consultation for you.</span></div>
        </div>
        <div className="appointment-steps" aria-label="How appointment requests work">
          <span><b>01</b> Choose a department or doctor</span><i aria-hidden="true" />
          <span><b>02</b> Pick your date and time</span><i aria-hidden="true" />
          <span><b>03</b> Receive confirmation</span>
        </div>
      </header>

      <YellowFeverAppointment />

      <section aria-label="How it works" style={{ marginTop: 26 }}>
        <div className="appointment-section-heading">
          <span className="appointment-section-icon" aria-hidden="true">01</span>
          <div><span>HOW IT WORKS</span><h2>Three simple steps</h2></div>
        </div>
        <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <div className="card">
            <span className="tag">Step 1</span>
            <h3 style={{ marginTop: 10 }}>Choose a care option</h3>
            <p className="muted" style={{ fontSize: 14 }}>Select the department or specialist that matches your health concern.</p>
          </div>
          <div className="card">
            <span className="tag">Step 2</span>
            <h3 style={{ marginTop: 10 }}>Pick a date and time</h3>
            <p className="muted" style={{ fontSize: 14 }}>Select a preferred date and choose a morning or afternoon slot that suits you.</p>
          </div>
          <div className="card">
            <span className="tag">Step 3</span>
            <h3 style={{ marginTop: 10 }}>Receive confirmation</h3>
            <p className="muted" style={{ fontSize: 14 }}>We review your request and confirm the appointment details as quickly as possible.</p>
          </div>
        </div>
      </section>

      <section className="appointment-doctors" aria-label="Featured senior doctors">
        <div className="appointment-section-heading">
          <span className="appointment-section-icon" aria-hidden="true">02</span>
          <div>
            <span>OUR TEAM · SENIOR SPECIALISTS</span>
            <h2>Doctors &amp; health professionals</h2>
            <p>Experienced clinicians offering thoughtful, patient-centered care.</p>
          </div>
        </div>
        <div className="appointment-doctor-grid">
          {featuredDoctors.map((doctor) => (
            <article className="card appointment-doctor-card" key={doctor.name}>
              <div className="appointment-doctor-top">
                <span className="appointment-doctor-avatar" aria-hidden="true">
                  {doctor.name.replace(/^Dr\.\s*/, '').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
                </span>
                <span className="tag">{doctor.tag}</span>
              </div>
              <h3>{doctor.name}</h3>
              <p className="appointment-doctor-specialty">{doctor.specialty}</p>
              <p className="muted appointment-doctor-bio">{doctor.bio}</p>
            </article>
          ))}
        </div>
      </section>

      <div id="yellow-fever-vaccination" className="appointment-section-heading" style={{ marginTop: 30, scrollMarginTop: 24 }}>
        <span className="appointment-section-icon" aria-hidden="true">03</span>
        <div><span>LET’S GET YOU STARTED</span><h2>Appointment request</h2></div>
      </div>

      {result && (
        <div className="alert success" role="status">
          <strong>✓ Appointment request submitted.</strong><br />
          Your reference number is <strong className="mono">{result.reference}</strong>. Reception reviews every
          request — check your status below any time using this reference and your phone number, or track it in the
          <Link to="/portal" style={{ fontWeight: 700 }}> patient portal</Link>.
          <br />Preferred date: <strong>{formatEthiopianDate(String(result.preferred_date).slice(0, 10))}</strong>
          {' '}({String(result.preferred_date).slice(0, 10)} Gregorian).
          <br />
          {result.email_sent
            ? `A confirmation email was sent to ${result.email}.`
            : 'The request was saved, but the confirmation email could not be sent. Please keep your reference number and contact reception.'}
        </div>
      )}
      {error && <div className="alert error" role="alert">{error}</div>}

      <form onSubmit={submit} className="panel appointment-form" aria-label="Appointment form">
        <div className="form-grid">
          <div className="appointment-form-section full"><span className="appointment-section-number">01</span><h3>Your details</h3><span>So our team knows how to reach you</span></div>
          <div className="field"><label htmlFor="ap-name">Full Name *</label>
            <input id="ap-name" required maxLength={150} placeholder="Enter your full name" value={form.patient_name} onChange={set('patient_name')} autoComplete="name" /></div>
          <div className="field"><label htmlFor="ap-phone">Phone Number *</label>
            <input id="ap-phone" required type="tel" placeholder="+2519..." value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
          <div className="field"><label htmlFor="ap-email">Email (for your confirmation) *</label>
            <input id="ap-email" required type="email" maxLength={150} placeholder="example@email.com" value={form.email} onChange={set('email')} autoComplete="email" /></div>
          <div className="field"><label htmlFor="ap-gender">Gender</label>
            <select id="ap-gender" value={form.gender} onChange={set('gender')}>
              <option value="">Prefer not to say</option><option value="female">Female</option>
              <option value="male">Male</option><option value="other">Other</option>
            </select></div>
          <div className="field"><label htmlFor="ap-dob">Date of birth</label>
            <input id="ap-dob" type="date" max={today} value={form.date_of_birth} onChange={set('date_of_birth')} /></div>
          <div className="field"><label htmlFor="ap-ins">Insurance</label>
            <select id="ap-ins" value={form.insurance_type} onChange={set('insurance_type')}>
              <option value="none">None / self-pay</option><option value="cbhi">CBHI</option>
              <option value="private">Private insurance</option><option value="other">Other</option>
            </select></div>
          <div className="appointment-form-section full"><span className="appointment-section-number">02</span><h3>Choose your care</h3><span>Select a service and preferred visit time</span></div>
          <div className="field"><label htmlFor="ap-dept">Department / Specialty *</label>
            <select id="ap-dept" value={form.department_id} onChange={set('department_id')}>
              <option value="">Select department or specialty…</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <div className="field"><label htmlFor="ap-doc">Preferred Doctor</label>
            <select id="ap-doc" value={form.doctor_id} onChange={set('doctor_id')}>
              <option value="">Any available doctor</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name} — {d.specialty}</option>)}
            </select></div>
          <div className="field"><label htmlFor="ap-svc">Service (optional)</label>
            <select id="ap-svc" value={form.service_id} onChange={set('service_id')}>
              <option value="">General visit</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></div>
          <div className="field"><label htmlFor="ap-date-year">Preferred Date *</label>
            <div className="filter-row" style={{ gap: 8 }}>
              <select id="ap-date-year" required aria-label="Ethiopian year" value={ethiopianDate.year}
                onChange={updateEthiopianDate('year')} style={{ flex: '1 1 100px' }}>
                <option value="">Year</option>
                {availableYears.map(year => <option key={year} value={year}>{year} E.C.</option>)}
              </select>
              <select aria-label="Ethiopian month" required value={ethiopianDate.month}
                onChange={updateEthiopianDate('month')} style={{ flex: '1 1 130px' }}>
                <option value="">Month</option>
                {ETHIOPIAN_MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
              </select>
              <select id="ap-date" aria-label="Ethiopian day" required value={ethiopianDate.day}
                onChange={updateEthiopianDate('day')} style={{ flex: '1 1 80px' }}>
                <option value="">Day</option>
                {ethiopianMonthDays.map(({ day }) => <option key={day} value={day}>{day}</option>)}
              </select>
            </div>
            <small className="muted">
              {form.preferred_date
                ? `Gregorian date for hospital scheduling: ${form.preferred_date}`
                : 'Choose an Ethiopian year, month, and day. The matching Gregorian date is sent for scheduling.'}
            </small>
          </div>
          <div className="field"><label htmlFor="ap-time">Time Slot *</label>
            <select id="ap-time" value={form.preferred_time} onChange={set('preferred_time')}>
              <option value="">Select time slot</option><option>Morning</option><option>Afternoon</option>
            </select></div>
          <div className="appointment-form-section full"><span className="appointment-section-number">03</span><h3>Tell us a little more</h3><span>Share anything that will help us prepare for your visit</span></div>
          <div className="field full"><label htmlFor="ap-reason">Brief Reason for Visit *</label>
            <textarea id="ap-reason" rows={3} maxLength={2000} placeholder="Please briefly describe your reason for the visit" value={form.reason} onChange={set('reason')} /></div>
          <div className="field full" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input id="ap-em" type="checkbox" checked={form.is_emergency} onChange={set('is_emergency')} style={{ width: 'auto' }} />
            <label htmlFor="ap-em" style={{ margin: 0, textTransform: 'none', fontSize: 14 }}>
              This is urgent. <strong>For life-threatening emergencies do not wait — come directly to the Emergency Unit or call.</strong>
            </label>
          </div>
        </div>
        <div className="appointment-submit-row">
          <p>Your information is handled securely and shared with our care team.</p>
          <button className="btn btn-primary appointment-submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit appointment request'} {!busy && <span aria-hidden="true">→</span>}</button>
        </div>
        <div className="alert warning" style={{ marginTop: 18 }}>
          <strong>Emergency notice:</strong> If your condition is life-threatening, go immediately to the Adare General Hospital Emergency Department or call the emergency desk instead of using this online form. Timely emergency care is essential.
        </div>
      </form>

      <div className="panel appointment-status-panel" style={{ marginTop: 26 }}>
        <div className="appointment-status-heading"><span className="appointment-status-icon" aria-hidden="true">✓</span><div><h3>Already booked?</h3><p>Enter your appointment reference and phone number to check the latest update.</p></div></div>
        <form onSubmit={checkStatus} className="filter-row" aria-label="Status checker">
          <input aria-label="Reference" placeholder="AGH-APT-2026-000001" required value={status.reference}
            onChange={e => setStatus(s => ({ ...s, reference: e.target.value }))} style={{ flex: '1 1 220px' }} />
          <input aria-label="Phone" placeholder="Phone used for booking" required value={status.phone}
            onChange={e => setStatus(s => ({ ...s, phone: e.target.value }))} style={{ flex: '1 1 180px' }} />
          <button className="btn btn-outline">Check status</button>
        </form>
        {status.error && <div className="alert error">{status.error}</div>}
        {status.result && (
          <div className="alert info">
            <strong className="mono">{status.result.reference}</strong> — {status.result.department || 'General'} ·
            preferred {formatEthiopianDate(String(status.result.preferred_date).slice(0, 10))}
            {' '}({String(status.result.preferred_date).slice(0, 10)} Gregorian)
            {status.result.scheduled_date && <> · scheduled <strong>{String(status.result.scheduled_date).slice(0, 10)} {status.result.scheduled_time || ''}</strong></>}
            <br />Status: <span className={`status-pill st-${status.result.status}`}>{status.result.status}</span>
            {status.result.status_note && <> — {status.result.status_note}</>}
          </div>
        )}
      </div>
    </div>
  );
}
