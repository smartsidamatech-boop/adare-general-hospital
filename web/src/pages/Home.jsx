import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { get, initials } from '../lib/api.js';
import { useT, useSettings } from '../components/Layout.jsx';
import LeadershipCarousel from '../components/LeadershipCarousel.jsx';

const hospitalPhotos = [
  { src: 'hospital-exterior-aerial.jpg', alt: 'Aerial view of Adare General Hospital and its grounds', caption: 'Adare General Hospital' },
  { src: 'hospital-inauguration-team.jpg', alt: 'Hospital team gathered outside the main entrance', caption: 'Our hospital team' },
  { src: 'clinical-team-gathering.jpg', alt: 'Hospital leaders visiting with healthcare professionals inside the hospital', caption: 'Leaders visiting our hospital' },
  { src: 'clinical-laboratory.jpg', alt: 'Clinical laboratory with diagnostic equipment and workstations', caption: 'Clinical laboratory' },
  { src: 'consultation-room.jpg', alt: 'Patient consultation room with examination bed and desk', caption: 'Patient consultation room' },
  { src: 'pharmacy-counter.jpg', alt: 'Hospital pharmacy counter and medicine shelves', caption: 'Hospital pharmacy' },
  { src: 'laboratory-equipment.jpg', alt: 'Laboratory workstations and diagnostic equipment', caption: 'Laboratory services' },
  { src: 'patient-reception.jpg', alt: 'Reception team at the hospital welcome desk', caption: 'Patient reception' },
  { src: 'hospital-opening-ceremony.jpg', alt: 'Hospital staff and guests at an outdoor hospital ceremony', caption: 'A hospital celebration' },
  { src: 'pharmacy-interior.jpg', alt: 'Wide view of the hospital pharmacy and service counter', caption: 'Pharmacy services' },
  { src: 'operating-theatre.jpg', alt: 'Operating theatre prepared with surgical equipment', caption: 'Operating theatre' },
];

const hospitalStatistics = [
  { key: 'stat_years_of_service', fallback: '65', label: 'Years of service since 1954 E.C.' },
  { key: 'stat_departments', fallback: '12', label: 'Medical departments' },
  { key: 'stat_health_professionals', fallback: '461', label: 'Healthcare professionals' },
  { key: 'stat_opd_attendances', fallback: '183759', label: 'OPD attendances in the latest year' },
  { key: 'stat_emergency_visits', fallback: '39253', label: 'Emergency visits in the same year' },
  { key: 'stat_emergency_availability', fallback: '24/7', label: 'Emergency availability' },
];

function CountUp({ value }) {
  const [n, setN] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const target = Number(value) || 0;
    if (!target) { setN(0); return; }
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return; }
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / 1200, 1);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return <span ref={ref}>{n.toLocaleString()}</span>;
}

function DoctorPhoto({ doctor }) {
  return (
    <div className="doctor-photo">
      <img src={doctor.photo_path || '/logo-192.webp'} alt="" loading="lazy" decoding="async" />
      <span aria-hidden>{initials(doctor.full_name)}</span>
    </div>
  );
}

function serviceIcon(service) {
  const text = `${service.name} ${service.department || ''}`.toLowerCase();
  if (service.slug === 'yellow-fever-vaccination') return '💉';
  if (service.emergency) return '🚑';
  if (/surg|theatre|operation/.test(text)) return '🩺';
  if (/laborat|diagnostic|gene.?xpert|test/.test(text)) return '🔬';
  if (/pharm|medicine/.test(text)) return '💊';
  if (/matern|antenatal|child|delivery/.test(text)) return '🤱';
  if (/radiol|x.?ray|ultrasound|imaging/.test(text)) return '🩻';
  if (/eye|ophthalm|vision/.test(text)) return '👁';
  return '✚';
}

function FeaturedCampaign() {
  const [featured, setFeatured] = useState(null);
  useEffect(() => {
    get('/news?per_page=6').then(d => {
      setFeatured((d.news || []).find(n => n.is_featured && n.image_path) || null);
    }).catch(() => {});
  }, []);
  if (!featured) return null;
  return (
    <section className="block" aria-label="Featured announcement" style={{ paddingBottom: 0 }}>
      <div className="wrap">
        <div className="card" style={{ padding: 0, overflow: 'hidden', borderTop: '5px solid var(--red)', boxShadow: 'var(--shadow-lg)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', alignItems: 'center' }}>
            <Link to={`/news/${featured.slug}`} aria-label={featured.title}>
              <img src={featured.image_path} alt={featured.title} decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', minHeight: 240 }} />
            </Link>
            <div style={{ padding: '28px 30px' }}>
              <span className="tag red">ነፃ · Free</span>
              <span className="tag ochre" style={{ marginInlineStart: 8 }}>{featured.category || 'Announcement'}</span>
              <h2 style={{ color: 'var(--navy)', fontSize: 'clamp(20px,2.6vw,28px)', margin: '12px 0 10px', lineHeight: 1.3 }}>
                {featured.title}
              </h2>
              <p className="muted" style={{ fontSize: 15 }}>{featured.excerpt}</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                <Link className="btn btn-primary" to={`/news/${featured.slug}`}>Full details / ሙሉ መረጃ</Link>
                <Link className="btn btn-outline" to="/contact">Directions</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const tr = useT();
  const settings = useSettings();
  const [services, setServices] = useState([]);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [servicesError, setServicesError] = useState('');
  const [departments, setDepartments] = useState([]);
  const [departmentsError, setDepartmentsError] = useState('');
  const [serviceCategory, setServiceCategory] = useState('all');
  const [servicesExpanded, setServicesExpanded] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [news, setNews] = useState([]);
  const [vacancies, setVacancies] = useState(null);
  const [vacancyError, setVacancyError] = useState('');
  const [statsVisible, setStatsVisible] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [slideshowPaused, setSlideshowPaused] = useState(false);
  const statsRef = useRef(null);
  const galleryHovering = useRef(false);
  const galleryFocus = useRef(false);
  const galleryPointerStart = useRef(null);
  const galleryPauseUntil = useRef(0);
  useEffect(() => {
    get('/services').then(d => {
      setServices(d.services || []);
      setServicesLoaded(true);
    }).catch(error => {
      setServicesError(error.message);
      setServicesLoaded(true);
    });
    get('/departments').then(d => setDepartments(d.departments || [])).catch(error => setDepartmentsError(error.message));
    get('/doctors').then(d => setDoctors((d.doctors || []).slice(0, 3))).catch(() => {});
    get('/news?per_page=3').then(d => setNews(d.news || [])).catch(() => {});
    get('/news?category=job-vacancies&per_page=3').then(d => setVacancies(d.news || [])).catch(error => {
      setVacancyError(error.message);
      setVacancies([]);
    });
  }, []);
  const serviceFilters = [
    { id: 'all', label: 'All services' },
    ...departments.map(department => ({ id: department.slug, label: department.name })),
  ];
  const visibleServices = serviceCategory === 'all'
    ? services
    : services.filter(service => service.department_slug === serviceCategory);
  useEffect(() => {
    const section = statsRef.current;
    if (!section) return undefined;
    if (!('IntersectionObserver' in window)) {
      setStatsVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setStatsVisible(true);
      observer.disconnect();
    }, { threshold: 0.15 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(preference.matches);
    const handleChange = event => setReducedMotion(event.matches);
    preference.addEventListener?.('change', handleChange);
    return () => preference.removeEventListener?.('change', handleChange);
  }, []);
  useEffect(() => {
    if (reducedMotion || slideshowPaused) return undefined;
    const timer = setInterval(() => {
      if (galleryHovering.current || galleryFocus.current || document.hidden || Date.now() < galleryPauseUntil.current) return;
      setActivePhoto(current => (current + 1) % hospitalPhotos.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [reducedMotion, slideshowPaused]);
  const goToPhoto = index => {
    setActivePhoto((index + hospitalPhotos.length) % hospitalPhotos.length);
    galleryPauseUntil.current = Date.now() + 5000;
  };
  const handleGalleryKeyDown = event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); goToPhoto(activePhoto + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); goToPhoto(activePhoto - 1); }
    if (event.key === 'Home') { event.preventDefault(); goToPhoto(0); }
    if (event.key === 'End') { event.preventDefault(); goToPhoto(hospitalPhotos.length - 1); }
  };
  const handleGalleryPointerUp = event => {
    if (galleryPointerStart.current === null) return;
    const distance = event.clientX - galleryPointerStart.current;
    galleryPointerStart.current = null;
    if (Math.abs(distance) > 55) goToPhoto(activePhoto + (distance < 0 ? 1 : -1));
  };
  const phone = (settings.phone_emergency || '').replace(/\s/g, '');

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="kicker">Public general hospital · Hawassa · Since 1954 E.C.</div>
          <h1>Welcome to<br />Adare General Hospital<br /><em>{tr('tagline')}</em></h1>
          <p className="hero-welcome-am" lang="am">እንኳን ወደ አዳሬ አጠቃላይ ሆስፒታል በደህና መጡ</p>
          <p className="sub">{tr('heroSub')}</p>
          <div className="cta-row">
            <Link to="/appointments" className="btn btn-primary">{tr('bookAppointment')}</Link>
            <Link to="/portal" className="btn btn-navy" style={{ background: 'rgba(255,255,255,.14)', border: '1.5px solid rgba(255,255,255,.4)' }}>{tr('portal')}</Link>
            <a href={`tel:${phone}`} className="btn btn-emergency">✆ {tr('emergency')}</a>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="quick-grid">
          <Link to="/appointments" className="quick-card red"><span className="ico">🗓</span><h3>{tr('bookAppointment')}</h3><p>Request a visit online and get a reference number.</p><span className="go">Book now →</span></Link>
          <Link to="/doctors" className="quick-card"><span className="ico">🩺</span><h3>{tr('findDoctor')}</h3><p>Search our healthcare professionals by specialty.</p><span className="go">Search →</span></Link>
          <Link to="/portal" className="quick-card ochre"><span className="ico">👤</span><h3>{tr('portal')}</h3><p>Track appointments, payments and notifications.</p><span className="go">Sign in →</span></Link>
          <Link to="/staff" className="quick-card"><span className="ico">🏥🔐</span><h3>Admin &amp; staff login</h3><p>Secure access to the hospital operations dashboard.</p><span className="go">Open staff portal →</span></Link>
          <Link to="/emergency" className="quick-card red"><span className="ico">🚑</span><h3>{tr('emergency')}</h3><p>Open 24 hours, every day. Come directly or call.</p><span className="go">Emergency info →</span></Link>
          <Link to="/services?department=pharmacy" className="quick-card green"><span className="ico">💊</span><h3>{tr('pharmacy')}</h3><p>OPD, emergency, inpatient and community pharmacies.</p><span className="go">Details →</span></Link>
          <Link to="/services?department=laboratory" className="quick-card"><span className="ico">🔬</span><h3>{tr('laboratory')}</h3><p>EAS-accredited laboratory with GeneXpert testing.</p><span className="go">Details →</span></Link>
          <a href={phone ? `tel:${phone}` : '/emergency'} className="quick-card ochre">
            <span className="ico">📞</span><h3>Call 24/7</h3>
            <p>Emergency services are available every day and night.</p><span className="go">Call now →</span>
          </a>
        </div>
      </div>

      <FeaturedCampaign />

      <section className="block vacancy-section" aria-labelledby="vacancy-title">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="label">Careers at Adare</span><h2 id="vacancy-title">Vacancy announcements</h2></div>
            <Link className="more" to="/news">All announcements →</Link>
          </div>
          {vacancies === null && (
            <div className="card-grid vacancy-grid" aria-label="Loading vacancy announcements">
              {[0, 1, 2].map(index => <div key={index} className="skeleton" style={{ height: 190 }} />)}
            </div>
          )}
          {vacancyError && <div className="alert error" role="alert">Could not load vacancy announcements: {vacancyError}</div>}
          {vacancies?.length > 0 && (
            <div className="card-grid vacancy-grid">
              {vacancies.map(vacancy => {
                const publishedAt = vacancy.publish_at || vacancy.created_at;
                return (
                  <Link to={`/news/${vacancy.slug}`} className="vacancy-card" key={vacancy.id}>
                    <span className="tag green">Job vacancy</span>
                    <h3>{vacancy.title}</h3>
                    <p>{vacancy.excerpt || 'Read the full announcement for application instructions.'}</p>
                    <div className="vacancy-card-footer">
                      <time className="meta" dateTime={publishedAt}>{new Date(publishedAt).toLocaleDateString()}</time>
                      <span className="vacancy-read">Read announcement <span aria-hidden="true">→</span></span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
          {vacancies?.length === 0 && !vacancyError && (
            <div className="vacancy-empty">
              <span className="vacancy-empty-icon" aria-hidden="true">✦</span>
              <div><h3>No vacancy announcements are currently published</h3><p>New opportunities will appear here when the hospital publishes them.</p></div>
              <Link className="btn btn-outline btn-sm" to="/news">View hospital announcements</Link>
            </div>
          )}
        </div>
      </section>

      <section className="block stats-band" style={{ marginTop: 46 }} aria-label="Hospital statistics" ref={statsRef}>
        <div className="wrap">
          <div className="stats-heading">
            <span className="stats-kicker">Our impact</span>
            <h2>Care that makes a difference</h2>
            <p>Serving Hawassa and the Sidama Region since 1954 E.C.</p>
          </div>
          <div className={`stats-grid${statsVisible ? ' is-visible' : ''}`}>
            {hospitalStatistics.map((stat, index) => {
              const value = settings[stat.key] ?? stat.fallback;
              const numericValue = /^\d+$/.test(String(value)) ? Number(value) : null;
              return (
                <article className="stat-cell" key={stat.key} style={{ '--stat-index': index }}>
                  <span className="stat-mark" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <div className="n">{numericValue === null ? value : <CountUp key={`${stat.key}-${value}`} value={numericValue} />}</div>
                  <div className="l">{stat.label}</div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="block home-services-section" aria-labelledby="home-services-title">
        <div className="wrap">
          <div className="home-services-heading">
            <div>
              <span className="label">What we offer</span>
              <h2 id="home-services-title">{tr('services')}</h2>
              <p>Expert hospital care, close to home, for every stage of your health journey.</p>
            </div>
            <div className="home-services-actions">
              <button type="button" className="service-pointer-button" aria-controls="home-services-content"
                aria-expanded={servicesExpanded} aria-label={servicesExpanded ? 'Hide hospital services' : 'Show hospital services'}
                onClick={() => setServicesExpanded(expanded => !expanded)}>
                <span className="service-pointer-icon" aria-hidden="true">{servicesExpanded ? '👆' : '👇'}</span>
                <span>{servicesExpanded ? 'Hide services' : 'Explore services'}</span>
              </button>
              <Link className="home-services-all" to="/services">All services <span aria-hidden="true">→</span></Link>
            </div>
          </div>
          <div id="home-services-content" className={`home-services-content${servicesExpanded ? ' is-open' : ''}`} hidden={!servicesExpanded}>
            <div className="service-filter-row" role="group" aria-label="Filter services by department">
              {serviceFilters.map(filter => (
                <button type="button" key={filter.id}
                  className={`service-filter-pill${serviceCategory === filter.id ? ' is-active' : ''}`}
                  aria-pressed={serviceCategory === filter.id}
                  onClick={() => setServiceCategory(filter.id)}>
                  {filter.label}
                </button>
              ))}
            </div>
            {departmentsError && <p className="alert error" role="alert">Could not load department filters: {departmentsError}</p>}
            {servicesError && <p className="alert error" role="alert">Could not load hospital services: {servicesError}</p>}
            <div className="home-service-grid" aria-live="polite">
              {!servicesLoaded && [...Array(6)].map((_, index) => <div key={index} className="skeleton" style={{ height: 230 }} />)}
              {servicesLoaded && !servicesError && visibleServices.map((service, index) => {
                const yellowFever = service.slug === 'yellow-fever-vaccination';
                return (
                  <article className={`home-service-card${service.emergency ? ' is-emergency' : ''}`} key={service.id}>
                    <div className="home-service-top">
                      <span className="home-service-icon" aria-hidden="true">{serviceIcon(service)}</span>
                      {yellowFever
                        ? <span className="home-service-index">Step 03</span>
                        : service.emergency
                          ? <span className="home-service-emergency">24-hour care</span>
                          : <span className="home-service-index">ADARE · {String(index + 1).padStart(2, '0')}</span>}
                    </div>
                    {!yellowFever && <span className={`tag home-service-department${service.emergency ? ' red' : ''}`}>{service.department || 'General care'}</span>}
                    <h3>{service.name}</h3>
                    <p className="home-service-description">{service.description}</p>
                    <div className="home-service-details">
                      <span aria-label="Available days">◷ {service.available_days || 'Contact the hospital'}</span>
                      {service.working_hours && <span>{service.working_hours}</span>}
                    </div>
                    <Link className="home-service-link"
                      to={yellowFever
                        ? `/appointments?service=${encodeURIComponent(service.id)}#yellow-fever-vaccination`
                        : service.bookable
                          ? `/appointments?service=${encodeURIComponent(service.id)}`
                          : '/services'}
                      aria-label={yellowFever ? 'Book Yellow Fever Vaccination at step 03' : `Explore ${service.name}`}>
                      {yellowFever ? 'Go to vaccination step 03' : service.bookable ? 'Request appointment' : 'Explore service'}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  </article>
                );
              })}
              {servicesLoaded && !servicesError && visibleServices.length === 0 && (
                <p className="muted service-empty" role="status">No services are listed in this department yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {doctors.length > 0 && (
        <section className="block alt doctor-preview" aria-label="Find a doctor">
          <div className="wrap">
            <div className="sec-head">
              <div><span className="label">Our team</span><h2>{tr('findDoctor')}</h2></div>
              <Link className="doctor-directory-link" to="/doctors">Full directory <span aria-hidden="true">→</span></Link>
            </div>
            <div className="card-grid">
              {doctors.map((d, i) => (
                <article className="card doc-card doctor-preview-card" key={d.id} style={{ '--doctor-index': i }}>
                  <DoctorPhoto doctor={d} />
                  <div className="doctor-preview-info">
                    <h3>{d.full_name}</h3>
                    <p className="muted" style={{ fontSize: 13.5 }}>{d.title} · {d.department}</p>
                    <p className="meta" style={{ margin: '6px 0 10px' }}>{d.working_days} · {d.working_hours}</p>
                    <Link className="btn btn-outline btn-sm doctor-preview-book" to={`/appointments?doctor=${d.id}`}>
                      {tr('bookAppointment')} <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="block" aria-label="About the hospital">
        <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))', gap: 30, alignItems: 'center' }}>
          <div>
            <span className="label" style={{ fontFamily: 'var(--mono)', fontSize: 11.5, letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--red)', fontWeight: 700 }}>Seven decades of service</span>
            <h2 style={{ fontSize: 'clamp(22px,3vw,32px)', color: 'var(--navy)', margin: '8px 0 14px' }}>About Adare General Hospital</h2>
            <p className="muted">Opened in 1954 E.C. (Ethiopian calendar), Adare General Hospital serves Hawassa and a catchment of over 1.3 million people in the Sidama Regional State. In the latest reporting year the hospital provided 183,759 outpatient attendances, 39,253 emergency visits and 4,810 admissions, with 712 staff including 461 healthcare professionals.</p>
            <p style={{ marginTop: 16 }}><Link to="/about" className="btn btn-outline">Read our story</Link></p>
          </div>
          <div className="card" style={{ borderTop: '4px solid var(--ochre)' }}>
            <span className="label" style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '.15em', textTransform: 'uppercase', color: 'var(--red)', fontWeight: 700 }}>Manager's message</span>
            <blockquote style={{ margin: '12px 0', fontSize: 17, fontStyle: 'italic', lineHeight: 1.7 }}>
              “Leadership, for me, is service. To serve, I must stay close to the people we serve. Together we will take this great institution to an even better level.”
            </blockquote>
            <p style={{ fontWeight: 700, color: 'var(--navy)' }}>Yirdachew Anato</p>
            <p className="muted" style={{ fontSize: 13 }}>Hospital Manager / CEO · Adare General Hospital</p>
          </div>
        </div>
      </section>

      <section className="block alt hospital-gallery" aria-labelledby="hospital-gallery-title">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="label">Inside Adare</span><h2 id="hospital-gallery-title">Our hospital</h2></div>
          </div>
          <div
            className="hospital-showcase"
            role="region"
            aria-roledescription="carousel"
            aria-label={`Hospital photo gallery, slide ${activePhoto + 1} of ${hospitalPhotos.length}: ${hospitalPhotos[activePhoto].caption}`}
            tabIndex={0}
            onKeyDown={handleGalleryKeyDown}
            onMouseEnter={() => { galleryHovering.current = true; }}
            onMouseLeave={() => { galleryHovering.current = false; galleryPointerStart.current = null; }}
            onFocusCapture={() => { galleryFocus.current = true; }}
            onBlurCapture={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) galleryFocus.current = false;
            }}
          >
            <div
              className="hospital-showcase-stage"
              onPointerDown={event => {
                if (event.target.closest('button')) return;
                galleryPointerStart.current = event.clientX;
              }}
              onPointerUp={handleGalleryPointerUp}
              onPointerCancel={() => { galleryPointerStart.current = null; }}
            >
              <figure className="hospital-showcase-slide" key={hospitalPhotos[activePhoto].src} aria-live="polite">
                <img
                  src={`/hospital-images/${hospitalPhotos[activePhoto].src}`}
                  alt={hospitalPhotos[activePhoto].alt}
                  loading="eager"
                  decoding="async"
                  draggable="false"
                />
                <div className="hospital-showcase-shade" />
                <figcaption>
                  <span className="hospital-showcase-count">{String(activePhoto + 1).padStart(2, '0')} <span>/ {String(hospitalPhotos.length).padStart(2, '0')}</span></span>
                  <strong>{hospitalPhotos[activePhoto].caption}</strong>
                </figcaption>
              </figure>
              <button className="hospital-gallery-arrow previous" type="button" aria-label="Previous hospital photo" onClick={() => goToPhoto(activePhoto - 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
              </button>
              <button className="hospital-gallery-arrow next" type="button" aria-label="Next hospital photo" onClick={() => goToPhoto(activePhoto + 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </div>
            <div className="hospital-showcase-controls">
              <div className="hospital-showcase-dots" role="group" aria-label="Choose a hospital photo">
                {hospitalPhotos.map((photo, index) => (
                  <button
                    className={`hospital-showcase-dot${index === activePhoto ? ' is-active' : ''}`}
                    type="button"
                    key={photo.src}
                    aria-label={`Show photo ${index + 1}: ${photo.caption}`}
                    aria-current={index === activePhoto ? 'true' : undefined}
                    onClick={() => goToPhoto(index)}
                  />
                ))}
              </div>
              {!reducedMotion && (
                <button
                  className="hospital-showcase-toggle"
                  type="button"
                  aria-label={slideshowPaused ? 'Play slideshow' : 'Pause slideshow'}
                  aria-pressed={slideshowPaused}
                  onClick={() => setSlideshowPaused(paused => !paused)}
                >
                  <span aria-hidden="true">{slideshowPaused ? '▶' : 'Ⅱ'}</span>
                  {slideshowPaused ? 'Play' : 'Pause'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <LeadershipCarousel />

      <section className="block" aria-label="Latest news">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="label">Announcements</span><h2>{tr('news')}</h2></div>
            <Link className="more" to="/news">All news →</Link>
          </div>
          <div className="card-grid">
            {news.map(n => (
              <Link to={`/news/${n.slug}`} className="card" key={n.id} style={{ padding: 0, overflow: 'hidden' }}>
                {n.image_path && (
                  <img src={n.image_path} alt="" loading="lazy" decoding="async"
                    style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderBottom: '1px solid var(--line)' }} />
                )}
                <div style={{ padding: 22 }}>
                  <span className="tag">{n.category || 'News'}</span>
                  <h3 style={{ marginTop: 10 }}>{n.title}</h3>
                  <p className="muted" style={{ fontSize: 14 }}>{n.excerpt}</p>
                  <p className="meta" style={{ marginTop: 10 }}>{new Date(n.publish_at || n.created_at).toLocaleDateString()}</p>
                </div>
              </Link>
            ))}
            {!news.length && <p className="muted">No published announcements yet.</p>}
          </div>
        </div>
      </section>

      <section className="block alt" aria-label="Patient portal call to action">
        <div className="wrap" style={{ textAlign: 'center', maxWidth: 640 }}>
          <h2 style={{ color: 'var(--navy)', fontSize: 'clamp(22px,3vw,30px)' }}>Your health, in your hands</h2>
          <p className="muted" style={{ margin: '10px 0 22px' }}>Create a free patient portal account to book and track appointments, see payment status, and receive notifications from the hospital.</p>
          <Link to="/portal" className="btn btn-primary">Open the patient portal</Link>
        </div>
      </section>
    </>
  );
}
