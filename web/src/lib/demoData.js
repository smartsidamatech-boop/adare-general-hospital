const departments = [
  { id: 1, slug: 'outpatient', name: 'Outpatient Department', name_am: 'ተመላላሽ ታካሚ ክፍል', description: 'Illustrative outpatient services for this non-production preview.', location: 'Main building' },
  { id: 2, slug: 'maternal-child', name: 'Maternal & Child Health', name_am: 'እናቶች እና ሕፃናት ጤና', description: 'Illustrative maternal and child health services for this preview.', location: 'MCH wing' },
  { id: 3, slug: 'laboratory', name: 'Laboratory & Diagnostics', name_am: 'ላቦራቶሪ', description: 'Illustrative laboratory information for this preview.', location: 'Diagnostics wing' },
  { id: 4, slug: 'emergency', name: 'Emergency & Trauma Unit', name_am: 'ድንገተኛ እና ትራውማ', description: 'Emergency information shown for demonstration only.', location: 'Main building, ground floor' },
];

const services = [
  { id: 1, slug: 'general-surgery', name: 'General surgery', name_am: 'አጠቃላይ ቀዶ ህክምና', description: 'Comprehensive general surgical care for a broad range of procedures and patient needs.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Surgical wing', bookable: false, emergency: false, department: 'Surgery', department_slug: 'surgery' },
  { id: 2, slug: 'pediatric-surgery', name: 'Pediatric surgery', name_am: 'ሕፃናት ቀዶ ህክምና', description: 'Specialized surgical treatment for infants, children and adolescents.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Pediatric surgical unit', bookable: false, emergency: false, department: 'Surgery', department_slug: 'surgery' },
  { id: 3, slug: 'orthopedic-surgery', name: 'Orthopedics surgery', name_am: 'አካል ተንቀሳቃሽ እንቅስቃሴ ቀዶ ህክምና', description: 'Diagnosis and surgical management of bone, joint and musculoskeletal conditions.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Orthopedic clinic', bookable: false, emergency: false, department: 'Surgery', department_slug: 'surgery' },
  { id: 4, slug: 'obstetrics-gynaecology', name: 'Obstetrics and gynecology surgery', name_am: 'እናቶች እና ሴቶች ሕክምና ቀዶ ህክምና', description: 'Women’s health and surgical care covering obstetrics and gynecological procedures.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Women’s health unit', bookable: false, emergency: false, department: 'Women’s Health', department_slug: 'women-health' },
  { id: 5, slug: 'ophthalmologic-surgery', name: 'Ophthalmologic surgery', name_am: 'የአይን ቀዶ ህክምና', description: 'Eye surgery and specialist treatment for vision and ocular conditions.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Eye care centre', bookable: false, emergency: false, department: 'Eye Care', department_slug: 'eye-care' },
  { id: 6, slug: 'ent-surgery', name: 'ENT surgery', name_am: 'ENT ቀዶ ህክምና', description: 'Surgical services for ear, nose and throat conditions.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'ENT clinic', bookable: false, emergency: false, department: 'ENT', department_slug: 'ent' },
  { id: 7, slug: 'urology-surgery', name: 'Urology surgery', name_am: 'የሽንት ቀዶ ህክምና', description: 'Specialist treatment for urinary tract and genitourinary surgery.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Urology unit', bookable: false, emergency: false, department: 'Urology', department_slug: 'urology' },
  { id: 8, slug: 'oral-maxillofacial-surgery', name: 'Oral & Maxillofacial surgery', name_am: 'የአፍ እና የግንባታ ቀዶ ህክምና', description: 'Advanced surgical care for oral, facial and maxillofacial conditions.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Oral health wing', bookable: false, emergency: false, department: 'Dental Surgery', department_slug: 'dental-surgery' },
  { id: 9, slug: 'breast-endocrine-surgery', name: 'Breast & Endocrine surgery', name_am: 'የጡንቻ እና የኢንዶክሪን ቀዶ ህክምና', description: 'Surgical care for breast conditions and endocrine disorders.', available_days: 'Mon–Sat', working_hours: '8:00–17:00', location: 'Specialized surgical clinic', bookable: false, emergency: false, department: 'Specialized Surgery', department_slug: 'specialized-surgery' },
];

const doctors = [];

const news = [];

const healthArticles = [
  { id: 1, slug: 'preview-health-information', title: 'Health information preview', category: 'preventive', body_html: '<p>This sample card demonstrates the health education layout. It is not medical advice.</p>' },
  { id: 2, slug: 'preview-wellbeing-information', title: 'Wellbeing information preview', category: 'mental', body_html: '<p>This fictional sample demonstrates the article layout. For personal medical concerns, contact a qualified health professional.</p>' },
];

const leaders = [
  ['Fikru Tesfaye', '1st', 'fikru-tesfaye'],
  ['Muntash Birhanu', '2nd', 'muntash-birhanu'],
  ['Firew Hanke', '3rd', 'firew-hanke'],
  ['Maradona Zeleke', '4th', 'maradona-zeleke'],
  ['Zenebe Turiche', '5th', 'zenebe-turiche'],
  ['Yirdachew Anato', '6th', 'yirdachew-anato'],
].map(([full_name, order_label, image]) => ({
  id: `preview-${order_label}`,
  full_name,
  order_label,
  manager_number: order_label,
  position: 'Hospital Manager',
  period: 'Adare General Hospital',
  active: true,
  is_current: order_label === '6th',
  photo_url: `/uploads/leaders/${image}.jpg`,
  photo_path: `/uploads/leaders/${image}.jpg`,
}));

const settings = {
  hospital_name: 'Adare General Hospital',
  hospital_tagline: 'Compassionate Care. Professional Excellence. Better Health.',
  address: 'Hawassa, Sidama Regional State, Ethiopia',
  phone_main: '',
  phone_emergency: '',
  email_public: '',
  working_hours: '',
  stat_years_of_service: '0',
  stat_departments: String(departments.length),
  stat_health_professionals: '461',
  stat_opd_attendances: '0',
  stat_emergency_visits: '0',
  stat_ipd_admissions: '0',
  stat_total_staff: '712',
  site_heartbeat: 'false',
};

function filtered(rows, query, fields) {
  const value = (query || '').trim().toLocaleLowerCase();
  return value ? rows.filter(row => fields.some(field => String(row[field] || '').toLocaleLowerCase().includes(value))) : rows;
}

export function getDemoResponse(path) {
  const url = new URL(path, window.location.origin);
  const query = url.searchParams;

  if (url.pathname === '/settings') return { settings: { ...settings } };
  if (url.pathname === '/translations') return { translations: [] };
  if (url.pathname === '/departments') return { departments: departments.filter(row => !query.get('q') || filtered([row], query.get('q'), ['name', 'description']).length) };
  if (url.pathname === '/services') {
    let rows = filtered(services, query.get('q'), ['name', 'description', 'department']);
    if (query.has('department')) rows = rows.filter(row => row.department_slug === query.get('department'));
    if (query.get('emergency') === '1') rows = rows.filter(row => row.emergency);
    return { services: rows };
  }
  if (url.pathname === '/doctors') {
    let rows = filtered(doctors, query.get('q'), ['full_name', 'specialty', 'qualifications']);
    if (query.has('department')) rows = rows.filter(row => row.department_slug === query.get('department'));
    return { doctors: rows };
  }
  if (url.pathname === '/leaders') return { leaders };
  if (url.pathname === '/leadership') return { leadership: leaders };
  if (url.pathname === '/news') {
    const rows = filtered(news, query.get('q'), ['title', 'excerpt']);
    const page = Math.max(1, Number(query.get('page') || 1));
    const perPage = Math.max(1, Math.min(24, Number(query.get('per_page') || 9)));
    return { news: rows.slice((page - 1) * perPage, page * perPage), total: rows.length, page, per_page: perPage };
  }
  if (url.pathname.startsWith('/news/')) {
    const article = news.find(item => item.slug === url.pathname.slice('/news/'.length));
    if (article) return { article: { ...article, author: 'Preview content' } };
    throw new Error('This sample article is not available in the preview.');
  }
  if (url.pathname === '/health-articles') {
    const rows = query.has('category') ? healthArticles.filter(row => row.category === query.get('category')) : healthArticles;
    return { articles: rows };
  }
  if (url.pathname === '/search') {
    const items = [...services, ...doctors, ...news].map((row, index) => ({
      id: row.id,
      slug: row.slug,
      name: row.name || row.full_name || row.title,
      kind: row.full_name ? 'doctor' : row.title ? 'news' : 'service',
      index,
    }));
    return { results: filtered(items, query.get('q'), ['name']).map(({ index, ...row }) => row) };
  }
  if (url.pathname === '/procurement') return { tenders: [] };

  throw new Error('This feature is not included in the read-only preview.');
}
