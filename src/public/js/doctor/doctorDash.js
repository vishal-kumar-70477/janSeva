/* =========================================================
   JANSEVA — DOCTOR DASHBOARD
   The doctor profile is loaded from the backend. Patient, case,
   appointment and record data below are fictional demo data.

   ========================================================= */
(function () {
  'use strict';

  /* ---------- tiny helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const e = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const EMO = {
  'menu':'☰','search':'🔍','bell':'🔔','chevron-down':'▾','layout-dashboard':'▦','siren':'🚨',
  'users':'👥','calendar-days':'📅','calendar':'📅','calendar-clock':'🕒','calendar-check':'✅',
  'calendar-x':'❌','folder-open':'📂','folder-search':'📂','pill':'💊','user-round':'👤',
  'user-search':'👤','settings':'⚙️','log-out':'⎋','hospital':'🏥','clock':'🕐','stethoscope':'🩺',
  'building-2':'🏢','file-clock':'📄','arrow-right':'→','x':'✕','triangle-alert':'⚠️',
  'search-x':'🔍','plus':'＋','trash-2':'🗑','check-check':'✔','alarm-clock':'⏰','bell-off':'🔕',
  'pencil':'✏️','camera':'📷','notebook-pen':'📝','inbox':'📥'
};
const icons = () => {
  try { if (window.lucide) { window.lucide.createIcons(); return; } } catch (_) {}
  $$('i[data-lucide]').forEach(el => {
    if (!el.textContent) el.textContent = EMO[el.dataset.lucide] || '•';
  });
};
const ic = n => `<i data-lucide="${n}"></i>`;

  /* ---------- dates ---------- */
  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return isoOf(d); };
  const TODAY = addDays(0);
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmtDate = s => s ? parseISO(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const dayLabel = s => s === TODAY ? 'Today' : s === addDays(1) ? 'Tomorrow' : parseISO(s).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const ago = m => m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : `${Math.floor(m / 1440)} day${m >= 2880 ? 's' : ''} ago`;
  const initials = n => n.replace(/^Dr\.?\s*/i, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const avatarContents = doctor => doctor.profileImage
    ? `<img src="${e(doctor.profileImage)}" alt="${e(doctor.name)} photo">`
    : initials(doctor.name);

  /* =========================================================
     SETTINGS (display prefs persisted locally — demo only)
     ========================================================= */
  const SKEY = 'janseva_doctor_demo_settings';
  const settings = Object.assign({
    emgAlerts: true, apptReminders: true, recordUpdates: true, emailDigest: false,
    lang: 'English', time24: false, showPhone: false, showExperience: true,
    compact: false, textSize: 'md', reduceMotion: false
  }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (_) { return {}; } })());
  const saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (_) {} };
  const fmtTime = t => {
  if (!t || !/^\d{1,2}:\d{2}/.test(t)) return t || 'Not set';
  const [h, m] = t.split(':').map(Number);
  if (settings.time24) return `${pad(h)}:${pad(m)}`;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};
  function applySettings() {
    document.body.classList.toggle('dd-compact', !!settings.compact);
    document.body.classList.toggle('dd-reduce', !!settings.reduceMotion);
    document.body.classList.remove('dd-text-sm', 'dd-text-lg');
    if (settings.textSize === 'sm') document.body.classList.add('dd-text-sm');
    if (settings.textSize === 'lg') document.body.classList.add('dd-text-lg');
  }

  /* =========================================================
     DEMO DATA (fictional)
     ========================================================= */
  const STATUS = ['Incoming', 'Hospital Accepted', 'Doctor Assigned', 'Preparing', 'Patient Arriving', 'Under Care', 'Completed'];
  const SEV_RANK = { Critical: 0, Serious: 1, Stable: 2 };
  const HOSPITALS = ['City Care Hospital', 'Lifeline Multispeciality Hospital', 'Sunrise General Hospital'];
  const DEPARTMENTS = ['Cardiology', 'Emergency Medicine', 'Pulmonology', 'Neurology'];

  const DOCTOR = JSON.parse(document.body.dataset.doctorProfile);
  let liveEmergencyCases = [];
  let liveCasesLoading = true;
  let liveCasesError = '';
  const liveCaseDetails = new Map();
  const liveCaseBusy = new Set();
  const knownLiveCaseStatuses = new Map();

  const PATIENTS = [
    { id: 'PT-10021', name: 'Anita Verma', age: 47, gender: 'Female', blood: 'B+', phone: '+91 90000 10021', condition: 'Coronary artery disease', status: 'Active', lastVisit: addDays(-3),
      allergies: ['Penicillin'], conditions: ['Hypertension', 'Coronary artery disease'], meds: ['Amlodipine 5 mg — once daily', 'Aspirin 75 mg — once daily'],
      contact: { name: 'Rakesh Verma', relation: 'Husband', phone: '+91 90000 00121' },
      consults: [{ date: addDays(-3), title: 'Cardiology review', doctor: 'Dr. Rahul Sharma', note: 'BP controlled. Continue current medication.' }, { date: addDays(-120), title: 'Stress test follow-up', doctor: 'Dr. Rahul Sharma', note: 'Mild exertional ischemia noted.' }],
      notes: ['Advise low-sodium diet and daily walking (demo note).', 'Review lipid profile in 3 months.'] },
    { id: 'PT-10034', name: 'Mohan Das', age: 62, gender: 'Male', blood: 'O+', phone: '+91 90000 10034', condition: 'Atrial fibrillation', status: 'Active', lastVisit: addDays(-10),
      allergies: ['None known'], conditions: ['Atrial fibrillation', 'Type 2 diabetes'], meds: ['Metoprolol 25 mg — twice daily', 'Metformin 500 mg — twice daily'],
      contact: { name: 'Sunita Das', relation: 'Wife', phone: '+91 90000 00134' },
      consults: [{ date: addDays(-10), title: 'Rhythm evaluation', doctor: 'Dr. Rahul Sharma', note: 'Rate control adequate. Holter ordered.' }],
      notes: ['Monitor heart rate trends (demo note).'] },
    { id: 'PT-10047', name: 'Priya Nair', age: 34, gender: 'Female', blood: 'A+', phone: '+91 90000 10047', condition: 'Palpitations — under evaluation', status: 'Active', lastVisit: addDays(-1),
      allergies: ['Sulfa drugs'], conditions: ['Palpitations (under evaluation)'], meds: ['None'],
      contact: { name: 'Arun Nair', relation: 'Brother', phone: '+91 90000 00147' },
      consults: [{ date: addDays(-1), title: 'Initial consultation', doctor: 'Dr. Rahul Sharma', note: 'ECG normal. Thyroid panel requested.' }],
      notes: ['Avoid caffeine until review (demo note).'] },
    { id: 'PT-10052', name: 'Suresh Iyer', age: 58, gender: 'Male', blood: 'AB+', phone: '+91 90000 10052', condition: 'Post-bypass follow-up', status: 'Active', lastVisit: addDays(-20),
      allergies: ['Iodine contrast'], conditions: ['CABG (2024)', 'Hyperlipidemia'], meds: ['Atorvastatin 40 mg — bedtime', 'Clopidogrel 75 mg — once daily'],
      contact: { name: 'Meera Iyer', relation: 'Wife', phone: '+91 90000 00152' },
      consults: [{ date: addDays(-20), title: 'Post-op review', doctor: 'Dr. Rahul Sharma', note: 'Healing well. Cardiac rehab recommended.' }],
      notes: ['Cardiac rehabilitation programme ongoing (demo note).'] },
    { id: 'PT-10068', name: 'Farhan Qureshi', age: 29, gender: 'Male', blood: 'B-', phone: '+91 90000 10068', condition: 'Hypertension', status: 'Completed', lastVisit: addDays(-45),
      allergies: ['None known'], conditions: ['Hypertension (stage 1)'], meds: ['Telmisartan 40 mg — once daily'],
      contact: { name: 'Zoya Qureshi', relation: 'Sister', phone: '+91 90000 00168' },
      consults: [{ date: addDays(-45), title: 'BP management', doctor: 'Dr. Rahul Sharma', note: 'Target BP achieved. Discharged to routine follow-up.' }],
      notes: ['Case closed; routine annual check advised (demo note).'] },
    { id: 'PT-10073', name: 'Kavita Joshi', age: 71, gender: 'Female', blood: 'O-', phone: '+91 90000 10073', condition: 'Heart failure (NYHA II)', status: 'Active', lastVisit: addDays(-6),
      allergies: ['Latex'], conditions: ['Heart failure (NYHA II)', 'CKD stage 2'], meds: ['Furosemide 20 mg — once daily', 'Ramipril 2.5 mg — once daily'],
      contact: { name: 'Nikhil Joshi', relation: 'Son', phone: '+91 90000 00173' },
      consults: [{ date: addDays(-6), title: 'Heart failure review', doctor: 'Dr. Rahul Sharma', note: 'Mild fluid overload; diuretic adjusted.' }],
      notes: ['Daily weight monitoring advised (demo note).'] }
  ];

  const CASES = [
    { id: 'EC-2026-0412', patientId: 'PT-10021', symptom: 'Severe chest pain', description: 'Radiating pain to left arm with sweating and shortness of breath.', severity: 'Critical', minutes: 8, hospital: HOSPITALS[0], department: 'Cardiology', spec: 'Cardiologist', status: 1,
      what: 'Sudden crushing chest pain while at home; family called an ambulance.', started: 'About 30 minutes ago', condition: 'Conscious, pale, breathing difficulty' },
    { id: 'EC-2026-0411', patientId: 'PT-10034', symptom: 'Irregular heartbeat with dizziness', description: 'Racing pulse and near-fainting episode; known atrial fibrillation.', severity: 'Serious', minutes: 25, hospital: HOSPITALS[1], department: 'Cardiology', spec: 'Cardiologist', status: 0,
      what: 'Patient felt dizzy and nearly fainted while walking.', started: 'About 1 hour ago', condition: 'Conscious, anxious, rapid pulse' },
    { id: 'EC-2026-0409', patientId: 'PT-10073', symptom: 'Breathlessness at rest', description: 'Worsening swelling in legs and difficulty lying flat since last night.', severity: 'Serious', minutes: 55, hospital: HOSPITALS[0], department: 'Cardiology', spec: 'Cardiologist', status: 2,
      what: 'Patient woke up gasping for breath.', started: 'Since last night', condition: 'Conscious, oxygen support en route' },
    { id: 'EC-2026-0405', patientId: 'PT-10047', symptom: 'Palpitations & light-headedness', description: 'Intermittent fluttering for two hours; no chest pain.', severity: 'Stable', minutes: 120, hospital: HOSPITALS[2], department: 'Emergency Medicine', spec: 'General Physician', status: 4,
      what: 'Patient reported fluttering sensation at work.', started: 'About 2 hours ago', condition: 'Stable vitals, calm' },
    { id: 'EC-2026-0398', patientId: 'PT-10052', symptom: 'Chest tightness after exertion', description: 'Tightness while climbing stairs; settled with rest.', severity: 'Serious', minutes: 190, hospital: HOSPITALS[0], department: 'Cardiology', spec: 'Cardiologist', status: 5,
      what: 'Chest tightness during exertion, history of bypass surgery.', started: 'This morning', condition: 'Stable, monitored' },
    { id: 'EC-2026-0391', patientId: 'PT-10068', symptom: 'High blood pressure spike', description: 'Headache and blurred vision; home BP reading very high.', severity: 'Stable', minutes: 400, hospital: HOSPITALS[0], department: 'Emergency Medicine', spec: 'General Physician', status: 6,
      what: 'Severe headache with a high home BP reading.', started: 'Early morning', condition: 'BP normalised after treatment' }
  ];
  CASES.forEach(c => { c.created = Date.now() - c.minutes * 60000; });

  const RECORDS = [
    { id: 'MR-501', title: 'ECG Report', patientId: 'PT-10021', hospital: 'City Care Hospital', department: 'Cardiology', doctor: 'Dr. Rahul Sharma', year: 2026, uploaded: addDays(-3), type: 'ECG', reviewed: true },
    { id: 'MR-502', title: 'Lipid Profile', patientId: 'PT-10021', hospital: 'Apex Diagnostics (demo)', department: 'Pathology', doctor: 'Dr. Meena Rao', year: 2025, uploaded: addDays(-200), type: 'Lab Report', reviewed: true },
    { id: 'MR-503', title: 'Echocardiogram', patientId: 'PT-10034', hospital: 'Lifeline Multispeciality Hospital', department: 'Cardiology', doctor: 'Dr. Anil Menon', year: 2025, uploaded: addDays(-9), type: 'Imaging', reviewed: false },
    { id: 'MR-504', title: 'Holter Monitoring Summary', patientId: 'PT-10034', hospital: 'Lifeline Multispeciality Hospital', department: 'Cardiology', doctor: 'Dr. Anil Menon', year: 2026, uploaded: addDays(-2), type: 'ECG', reviewed: false },
    { id: 'MR-505', title: 'Discharge Summary — Heart Failure Admission', patientId: 'PT-10073', hospital: 'City Care Hospital', department: 'Cardiology', doctor: 'Dr. Rahul Sharma', year: 2025, uploaded: addDays(-90), type: 'Discharge Summary', reviewed: true },
    { id: 'MR-506', title: 'Coronary Angiography Report', patientId: 'PT-10052', hospital: 'City Care Hospital', department: 'Cardiology', doctor: 'Dr. Rahul Sharma', year: 2024, uploaded: addDays(-400), type: 'Imaging', reviewed: true },
    { id: 'MR-507', title: 'Thyroid Panel', patientId: 'PT-10047', hospital: 'Apex Diagnostics (demo)', department: 'Pathology', doctor: 'Dr. Meena Rao', year: 2026, uploaded: addDays(-1), type: 'Lab Report', reviewed: false },
    { id: 'MR-508', title: 'Blood Pressure Log', patientId: 'PT-10068', hospital: 'Sunrise General Hospital', department: 'General Medicine', doctor: 'Dr. Kiran Patel', year: 2026, uploaded: addDays(-46), type: 'Clinic Note', reviewed: true }
  ];

  const APPTS = [
    { id: 'AP-3001', patientId: 'PT-10047', date: addDays(0), time: '10:00', department: 'Cardiology', reason: 'Palpitations follow-up', status: 'Scheduled' },
    { id: 'AP-3002', patientId: 'PT-10073', date: addDays(0), time: '11:30', department: 'Cardiology', reason: 'Heart failure review', status: 'Scheduled' },
    { id: 'AP-3003', patientId: 'PT-10021', date: addDays(0), time: '14:00', department: 'Cardiology', reason: 'Post-emergency review', status: 'Scheduled' },
    { id: 'AP-3004', patientId: 'PT-10034', date: addDays(0), time: '15:30', department: 'Cardiology', reason: 'ECG review', status: 'Scheduled' },
    { id: 'AP-3005', patientId: 'PT-10052', date: addDays(2), time: '09:30', department: 'Cardiology', reason: 'Post-bypass check', status: 'Scheduled' },
    { id: 'AP-3006', patientId: 'PT-10068', date: addDays(4), time: '12:00', department: 'General Medicine', reason: 'Routine BP check', status: 'Scheduled' },
    { id: 'AP-3007', patientId: 'PT-10021', date: addDays(7), time: '10:30', department: 'Cardiology', reason: 'Medication review', status: 'Scheduled' },
    { id: 'AP-3008', patientId: 'PT-10034', date: addDays(-5), time: '11:00', department: 'Cardiology', reason: 'Rhythm evaluation', status: 'Completed' },
    { id: 'AP-3009', patientId: 'PT-10073', date: addDays(-6), time: '16:00', department: 'Cardiology', reason: 'Heart failure review', status: 'Completed' },
    { id: 'AP-3010', patientId: 'PT-10047', date: addDays(-1), time: '13:00', department: 'Cardiology', reason: 'Initial consultation', status: 'Completed' },
    { id: 'AP-3011', patientId: 'PT-10068', date: addDays(-2), time: '10:00', department: 'General Medicine', reason: 'BP check', status: 'Cancelled' }
  ];

  const RX = [
    { id: 'RX-DEMO-0001', patientId: 'PT-10021', diagnosis: 'Hypertension', date: addDays(-3), meds: [{ name: 'Amlodipine', dosage: '5 mg', frequency: 'Once daily', duration: '30 days' }], instructions: 'Take in the morning. Monitor BP daily.', follow: 'After 1 month', status: 'Submitted' },
    { id: 'RX-DEMO-0002', patientId: 'PT-10034', diagnosis: 'Atrial fibrillation', date: addDays(-10), meds: [{ name: 'Metoprolol', dosage: '25 mg', frequency: 'Twice daily', duration: '30 days' }], instructions: 'Do not stop suddenly.', follow: 'After 2 weeks', status: 'Submitted' },
    { id: 'RX-DEMO-0003', patientId: 'PT-10073', diagnosis: 'Heart failure (NYHA II)', date: addDays(-6), meds: [{ name: 'Furosemide', dosage: '20 mg', frequency: 'Once daily', duration: '14 days' }, { name: 'Ramipril', dosage: '2.5 mg', frequency: 'Once daily', duration: '30 days' }], instructions: 'Weigh yourself every morning.', follow: 'After 1 week', status: 'Submitted' }
  ];
  let rxSeq = 4;

  const NOTIFS = [
    { id: 'N3', type: 'appointment', title: 'Appointment scheduled', message: 'Priya Nair booked a follow-up for today at 10:00 AM.', minutes: 80, read: false, ref: 'AP-3001' },
    { id: 'N4', type: 'appointment', title: 'Appointment changed', message: 'Suresh Iyer\'s appointment was moved to a new slot.', minutes: 160, read: true, ref: 'AP-3005' },
    { id: 'N5', type: 'record', title: 'Medical record updated', message: 'A Holter monitoring summary was uploaded for Mohan Das.', minutes: 300, read: false, ref: 'MR-504' },
    { id: 'N6', type: 'reminder', title: 'Follow-up reminder', message: 'Kavita Joshi is due for a heart failure follow-up this week.', minutes: 1000, read: true, ref: 'PT-10073' },
    { id: 'N7', type: 'duty', title: 'Duty schedule changed', message: 'Your Saturday shift hours were updated by the hospital (demo).', minutes: 2000, read: true, ref: null }
  ];
  const liveNotificationReads = new Set();
  function notificationItems() {
    const live = liveEmergencyCases
      .filter(c => c.assignment?.status === 'Doctor Assigned')
      .map(c => {
        const assignmentTime = c.assignment.assignedAt || c.assignment.assignmentDate;
        const timestamp = assignmentTime ? new Date(assignmentTime).getTime() : Date.now();
        return {
          id: `live-${c.caseId}`,
          type: 'liveCase',
          title: 'New Emergency Case Assigned',
          message: `${c.caseId} · ${c.patientName || 'Not available'}, ${c.age ?? 'Not available'} / ${c.gender || 'Not available'} · ${c.severity || 'Not available'} · Symptoms: ${c.currentSymptoms || 'Not available'} · What happened: ${c.whatHappened || 'Not available'} · Started: ${c.whenDidItStart || 'Not available'} · Condition: ${c.currentCondition || 'Not available'} · ${c.requiredDepartment || 'Not available'} / ${c.requiredSpecialization || 'Not available'} · ${c.selectedHospitalName || 'Not available'} · Assigned: ${c.assignment?.assignedAt || c.assignment?.assignmentDate || 'Not available'}`,
          minutes: Number.isFinite(timestamp) ? Math.max(0, Math.floor((Date.now() - timestamp) / 60000)) : 0,
          read: liveNotificationReads.has(c.caseId),
          ref: c.caseId
        };
      });
    return [...NOTIFS, ...live];
  }

  /* ---------- lookups ---------- */
  const P = id => PATIENTS.find(p => p.id === id);
  const caseById = id => CASES.find(c => c.id === id);
  const apptById = id => APPTS.find(a => a.id === id);
  const recById = id => RECORDS.find(r => r.id === id);
  const rxById = id => RX.find(r => r.id === id);
  const apptTab = a => a.status === 'Cancelled' ? 'cancelled' : a.status === 'Completed' ? 'completed' : a.date > TODAY ? 'upcoming' : 'today';
  const sortAppts = list => list.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const nextAppt = pid => sortAppts(APPTS.filter(a => a.patientId === pid && (a.status === 'Scheduled' || a.status === 'In Consultation') && a.date >= TODAY))[0];
  const assignedDoctor = c => c.status >= 2 ? DOCTOR.name : 'Awaiting assignment';

  /* =========================================================
     UI STATE
     ========================================================= */
  const state = { page: 'dashboard', navToken: 0, simError: false };
  const pageHistory = [];
  const ui = {
    emg: { q: '', sev: '', status: '', hospital: '', dept: '' },
    pat: { q: '', f: 'all' },
    apt: { tab: 'today', view: 'list' },
    rec: { q: '', dept: '', type: '', year: '' },
    rx: { q: '' },
    notif: { f: 'all' }
  };
  let tmpAvail = null;
  let rxDraft = null, rxErr = {}, rxEditing = null;

  const NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
    { id: 'emergency', label: 'Emergency Cases', icon: 'siren' },
    { id: 'patients', label: 'My Patients', icon: 'users' },
    { id: 'appointments', label: 'Appointments', icon: 'calendar-days' },
    { id: 'records', label: 'Medical Records', icon: 'folder-open' },
    { id: 'prescriptions', label: 'Prescriptions', icon: 'pill' },
    { id: 'availability', label: 'Availability & Duty', icon: 'calendar-clock' },
    { id: 'notifications', label: 'Notifications', icon: 'bell' },
    { id: 'profile', label: 'My Profile', icon: 'user-round' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  /* =========================================================
     SMALL RENDER HELPERS
     ========================================================= */
  const sevPill = s => `<span class="dd-pill ${s === 'Critical' ? 'red' : s === 'Serious' ? 'amber' : 'green'}">${e(s)}</span>`;
  const caseStatusPill = i => `<span class="dd-pill ${i >= 6 ? 'green' : i >= 2 ? 'teal' : 'gray'}">${STATUS[i]}</span>`;
  const apptPill = s => `<span class="dd-pill ${s === 'Completed' ? 'green' : s === 'Cancelled' ? 'gray' : s === 'In Consultation' ? 'amber' : 'teal'}">${e(s)}</span>`;
  const dutyKey = s => s.replace(' ', '-');
  const row = (k, v) => `<div class="r"><dt>${e(k)}</dt><dd>${v}</dd></div>`;
  const bullets = arr => arr && arr.length ? `<ul class="dd-bullets">${arr.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="dd-meta">None recorded</p>';
  const emptyState = (title, msg, icon = 'inbox', extra = '') => `<div class="dd-empty"><div class="ic">${ic(icon)}</div><b>${e(title)}</b><p>${e(msg)}</p>${extra}</div>`;
  const demoTag = t => `<span class="dd-tag">${e(t || 'Demo data')}</span>`;
  const pageHead = (title, sub, actions = '') => `<div class="dd-page-head"><div><h1>${e(title)} ${demoTag()}</h1><p>${e(sub)}</p></div><div class="dd-row">${actions}</div></div>`;
  const fld = (label, id, input, err) => `<div class="field ${err ? 'error' : ''}"><label for="${id}">${e(label)}</label>${input}<span class="err">${e(err || '')}</span></div>`;
  function setErr(el, msg) { const f = el.closest('.field'); if (!f) return; f.classList.toggle('error', !!msg); const s = f.querySelector('.err'); if (s) s.textContent = msg || ''; }

  function toast(msg, kind = 'success') {
    const t = document.createElement('div');
    t.className = 'dd-toast ' + kind;
    t.textContent = msg;
    $('#ddToasts').appendChild(t);
    setTimeout(() => t.remove(), 3600);
  }

  async function logoutDoctor() {
    try {
      const response = await fetch('/janseva/doctor/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not log out.');
      window.location.replace('/');
    } catch (error) {
      toast(error.message || 'Could not log out. Please try again.', 'error');
    }
  }

  async function doctorEmergencyRequest(path, options = {}) {
    const response = await fetch(`/janseva/doctor/feature${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
    let result;
    try {
      result = await response.json();
    } catch (_) {
      throw new Error('The server returned an unreadable response.');
    }
    if (!response.ok || result.success === false) {
      throw new Error(result.message || 'The emergency request could not be completed.');
    }
    return result;
  }

  const doctorEmergencyAPI = {
    async getCases() {
      const result = await doctorEmergencyRequest('/emergency-cases');
      return result.cases || [];
    },
    async getCase(caseId) {
      const result = await doctorEmergencyRequest(`/emergency-cases/${encodeURIComponent(caseId)}`);
      return result.case;
    },
    async getMedicalHistory(caseId) {
      const result = await doctorEmergencyRequest(`/emergency-cases/${encodeURIComponent(caseId)}/medical-history`);
      return result.medicalHistory;
    },
    getMedicalDocumentUrl(caseId, documentIndex) {
      return `/janseva/doctor/feature/emergency-cases/${encodeURIComponent(caseId)}/medical-history/${encodeURIComponent(documentIndex)}`;
    },
    async confirm(caseId) {
      return doctorEmergencyRequest(`/emergency-cases/${encodeURIComponent(caseId)}/confirm`, { method: 'PATCH' });
    },
    async complete(caseId) {
      return doctorEmergencyRequest(`/emergency-cases/${encodeURIComponent(caseId)}/complete`, { method: 'PATCH' });
    }
  };

  async function refreshLiveEmergencyCases() {
    if (refreshLiveEmergencyCases.request) return refreshLiveEmergencyCases.request;
    refreshLiveEmergencyCases.request = (async () => {
      try {
        liveEmergencyCases = await doctorEmergencyAPI.getCases();
        liveEmergencyCases.forEach(item => {
          const previousStatus = knownLiveCaseStatuses.get(item.caseId);
          if (previousStatus && previousStatus !== item.status && item.status !== 'Completed') {
            toast(`Case ${item.caseId} status updated to ${item.status}.`, 'success');
          }
          knownLiveCaseStatuses.set(item.caseId, item.status);
        });
        liveCasesError = '';
      } catch (error) {
        liveCasesError = error.message || 'Could not load assigned emergency cases.';
      } finally {
        liveCasesLoading = false;
        const modalCaseId = modalStack.length && modalStack[modalStack.length - 1].liveCaseId;
        if (modalCaseId && liveCaseDetails.has(modalCaseId)) {
          const summary = liveEmergencyCases.find(item => item.caseId === modalCaseId);
          const detail = liveCaseDetails.get(modalCaseId);
          if (summary && detail.case) {
            detail.case = {
              ...detail.case,
              status: summary.status,
              assignment: summary.assignment,
              patientArrivedAt: summary.patientArrivedAt
            };
          }
        }
        if (state.page === 'emergency' || state.page === 'dashboard') renderPage();
        if (modalCaseId) paintModal();
      }
    })();
    try {
      await refreshLiveEmergencyCases.request;
    } finally {
      refreshLiveEmergencyCases.request = null;
    }
  }

  /* =========================================================
     MODAL STACK
     ========================================================= */
  const modalStack = [];
  function openModal(def) { modalStack.push(def); paintModal(); }
  function closeModal() { modalStack.pop(); paintModal(); }
  function closeAllModals() { modalStack.length = 0; paintModal(); }
  function paintModal() {
    const root = $('#ddModalRoot');
    const def = modalStack[modalStack.length - 1];
    if (!def) { root.classList.remove('show'); root.innerHTML = ''; document.body.classList.remove('dd-lock'); return; }
    const c = def.render();
    root.innerHTML = `<div class="dd-modal-backdrop" data-act="closeModal"></div>
      <div class="dd-modal ${c.size || ''}" role="dialog" aria-modal="true" aria-label="${e(c.title)}">
        <div class="dd-modal-head"><h3>${e(c.title)}</h3><button class="dd-icon-btn" data-act="closeModal" aria-label="Close">${ic('x')}</button></div>
        <div class="dd-modal-body">${c.body}</div>
        ${c.footer ? `<div class="dd-modal-foot">${c.footer}</div>` : ''}
      </div>`;
    root.classList.add('show');
    document.body.classList.add('dd-lock');
    icons();
    if (def.mount) def.mount();
  }
  function confirmModal({ title, message, confirmLabel, danger, onConfirm }) {
    openModal({
      render: () => ({
        title, size: 'sm',
        body: `<p>${e(message)}</p>`,
        footer: `<button class="dd-btn ghost" data-act="closeModal">Go back</button><button class="dd-btn ${danger ? 'danger' : ''}" data-act="confirmYes">${e(confirmLabel || 'Confirm')}</button>`
      }),
      onConfirm
    });
  }

  /* =========================================================
     CHROME (sidebar, topbar, badges)
     ========================================================= */
  const counts = () => ({
    emg: liveEmergencyCases.filter(c => c.status !== 'Completed' && c.assignment?.status !== 'Declined').length,
    appt: APPTS.filter(a => a.date === TODAY && a.status !== 'Cancelled' && a.status !== 'Completed').length,
    unread: notificationItems().filter(n => !n.read).length,
    pendingRec: RECORDS.filter(r => !r.reviewed).length
  });
  function updateChrome() {
    const c = counts();
    const badge = { emergency: [c.emg, ''], appointments: [c.appt, 'teal'], records: [c.pendingRec, 'teal'], notifications: [c.unread, ''] };
    $('#ddNav').innerHTML = NAV.map(n => {
      const b = badge[n.id];
      return `<button class="dd-nav-item ${state.page === n.id ? 'active' : ''}" data-act="nav" data-page="${n.id}" title="${e(n.label)}" ${state.page === n.id ? 'aria-current="page"' : ''}>
        ${ic(n.icon)}<span class="lbl">${e(n.label)}</span>${b && b[0] ? `<span class="dd-nav-badge ${b[1]}">${b[0]}</span>` : ''}</button>`;
    }).join('') + `<button class="dd-nav-item logout" data-act="logout" title="Logout">${ic('log-out')}<span class="lbl">Logout</span></button>`;
    $$('.dd-mobile-nav [data-page]').forEach(button => {
      const active = button.dataset.page === state.page;
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const duty = $('#ddDutyBadge');
    duty.className = 'dd-duty ' + dutyKey(DOCTOR.status);
    duty.textContent = DOCTOR.status;
    $('#ddNameTop').textContent = DOCTOR.name;
    $('#ddProfileBtn .dd-profile-text small').textContent = DOCTOR.specialization;
    $('#ddAvatarTop').innerHTML = avatarContents(DOCTOR);
    const bc = $('#ddBellCount');
    bc.hidden = !c.unread; bc.textContent = c.unread;
    icons();
  }

  function paintNotifDD() {
    const list = notificationItems().slice().sort((a, b) => a.minutes - b.minutes).slice(0, 5);
    $('#ddNotifDD').innerHTML = `<div class="dd-dd-head"><b>Notifications</b><small>${counts().unread} unread</small></div>` +
      list.map(n => `<button class="dd-dd-item" data-act="openNotif" data-id="${n.id}"><b>${n.read ? '' : '● '}${e(n.title)}</b><small>${e(n.message)}</small></button>`).join('') +
      `<button class="dd-dd-item" data-act="nav" data-page="notifications">${ic('arrow-right')}View all notifications</button>`;
  }
  function paintProfileDD() {
    $('#ddProfileDD').innerHTML = `<div class="dd-dd-head"><b>${e(DOCTOR.name)}</b><small>${e(DOCTOR.specialization)} · ${e(DOCTOR.hospital)}</small></div>
      <button class="dd-dd-item" data-act="nav" data-page="profile">${ic('user-round')}My Profile</button>
      <button class="dd-dd-item" data-act="nav" data-page="availability">${ic('calendar-clock')}Availability & Duty</button>
      <button class="dd-dd-item" data-act="nav" data-page="settings">${ic('settings')}Settings</button>
      <button class="dd-dd-item" data-act="logout">${ic('log-out')}Logout</button>`;
  }
  function closeDropdowns(except) {
    $$('.dd-dropdown').forEach(d => { if (d.id !== except) d.hidden = true; });
  }

  /* =========================================================
     ROUTING
     ========================================================= */
  function navigate(page, opts = {}) {
    if (!PAGES[page]) page = 'dashboard';
    if (page !== state.page && !opts.fromBack) pageHistory.push(state.page);
    state.page = page;
    state.navToken++;
    const token = state.navToken;
    $('#ddApp').classList.remove('nav-open');
    closeDropdowns();
    if (location.hash !== '#' + page) { try { history.replaceState(null, '', '#' + page); } catch (_) { location.hash = page; } }
    if (page === 'availability') tmpAvail = { days: DOCTOR.days.slice(), start: DOCTOR.workStart, end: DOCTOR.workEnd, emergency: DOCTOR.emergency };
    updateChrome();
    const main = $('#ddMain');
    main.innerHTML = `<div class="dd-stack"><div class="dd-skel" style="height:90px"></div><div class="dd-grid c4"><div class="dd-skel" style="height:96px"></div><div class="dd-skel" style="height:96px"></div><div class="dd-skel" style="height:96px"></div><div class="dd-skel" style="height:96px"></div></div><div class="dd-skel" style="height:260px"></div></div>`;
    window.scrollTo(0, 0);
    setTimeout(() => {
      if (token !== state.navToken) return;
      if (state.simError) {
        state.simError = false;
        main.innerHTML = `<div class="dd-card dd-empty dd-error"><div class="ic">${ic('triangle-alert')}</div><b>Couldn't load this page</b><p>This is a simulated error state (demo). No server was contacted.</p><button class="dd-btn" data-act="retry" data-page="${page}">Try again</button></div>`;
        icons(); return;
      }
      renderPage();
      if (opts.after) opts.after();
      main.focus({ preventScroll: true });
    }, 260);
  }
  function renderPage() {
    $('#ddMain').innerHTML = PAGES[state.page].render();
    icons();
    if (PAGES[state.page].results) PAGES[state.page].results();
    updateChrome();
  }
  function repaint() { renderPage(); paintModal(); }
  function refreshResults() { const p = PAGES[state.page]; if (p.results) { p.results(); icons(); } }

  /* =========================================================
     PAGE: DASHBOARD
     ========================================================= */
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function todayHours() { return DOCTOR.days.includes(DAYN[new Date().getDay()]) ? `${fmtTime(DOCTOR.workStart)} – ${fmtTime(DOCTOR.workEnd)}` : 'Off today'; }

  function caseMini(c) {
    const p = P(c.patientId);
    return `<div class="dd-list-item"><div><b>${e(p.name)} · ${p.age}${p.gender[0]}</b><small>${e(c.symptom)} · ${ago(Math.round((Date.now() - c.created) / 60000))}</small><div style="margin-top:.35rem">${sevPill(c.severity)} ${caseStatusPill(c.status)}</div></div>
      <button class="dd-btn sm" data-act="viewCase" data-id="${c.id}">View Case</button></div>`;
  }
  function liveCaseMini(c) {
    const assignmentStatus = c.assignment?.status === 'Accepted'
      ? 'Doctor Confirmed'
      : c.assignment?.status || 'Doctor Assigned';
    return `<div class="dd-list-item">
      <div><b>${e(c.caseId)} · ${e(c.patientName || 'Not available')}</b>
        <small>${e(c.age ?? 'Not available')} / ${e(c.gender || 'Not available')} · ${e(c.severity || 'Not available')} · ${e(c.status || 'Not available')}</small>
        <small>Symptoms: ${e(c.currentSymptoms || 'Not available')} · What happened: ${e(c.whatHappened || 'Not available')}</small>
        <small>Started: ${e(c.whenDidItStart || 'Not available')} · Condition: ${e(c.currentCondition || 'Not available')}</small>
        <small>${e(c.selectedHospitalName || 'Not available')} · ${e(c.requiredDepartment || 'Not available')} / ${e(c.requiredSpecialization || 'Not available')}</small>
        <small>Assigned: ${e(c.assignment?.assignedAt ? formatLiveDate(c.assignment.assignedAt) : c.assignment?.assignmentDate || 'Not available')}</small>
        ${c.assignment?.status === 'Doctor Assigned' ? '<small style="color:var(--emergency-dark);font-weight:800">New Emergency Case Assigned</small>' : ''}
        <div style="margin-top:.35rem">${sevPill(c.severity || 'Serious')} <span class="dd-tag">${e(assignmentStatus)}</span></div>
      </div>
      <button class="dd-btn sm danger" data-act="openLiveCase" data-id="${e(c.caseId)}">View Emergency</button>
    </div>`;
  }
  function apptMini(a) {
    const p = P(a.patientId);
    return `<div class="dd-list-item"><div><b>${fmtTime(a.time)} — ${e(p.name)}</b><small>${e(a.reason)}</small></div><div class="dd-row">${apptPill(a.status)}<button class="dd-btn ghost sm" data-act="viewAppt" data-id="${a.id}">View</button></div></div>`;
  }

  function pageDashboard() {
    const c = counts();
    const todays = sortAppts(APPTS.filter(a => a.date === TODAY && a.status !== 'Cancelled'));
    const incoming = liveEmergencyCases.filter(item => item.status !== 'Completed' && item.assignment?.status !== 'Declined')
      .sort((a, b) => (SEV_RANK[a.severity] ?? 1) - (SEV_RANK[b.severity] ?? 1)).slice(0, 3);
    const recent = PATIENTS.slice().sort((a, b) => b.lastVisit.localeCompare(a.lastVisit)).slice(0, 3);
    const upcoming = sortAppts(APPTS.filter(a => a.status === 'Scheduled' && a.date >= TODAY)).slice(0, 4);
    const notifs = notificationItems().slice().sort((a, b) => a.minutes - b.minutes).slice(0, 4);
    const stat = (cls, icon, num, label, page) => `<button class="dd-card dd-stat" data-act="nav" data-page="${page}"><span class="dd-stat-ic ${cls}">${ic(icon)}</span><span><b>${num}</b><span>${label}</span><small></small></span></button>`;
    return `<div class="dd-stack">
      <div class="dd-hero"><div>
        <h1>${greeting()}, ${e(DOCTOR.name)}</h1>
        <p class="sub">${e(DOCTOR.specialization)} · ${e(DOCTOR.department)}</p>
        <div class="dd-chips">
          <span class="dd-chip">${ic('hospital')}${e(DOCTOR.hospital)}</span>
          <span class="dd-chip">${ic('clock')}Today: ${todayHours()}</span>
          <span class="dd-chip">${ic('stethoscope')}${e(DOCTOR.specialization)}</span>
          <span class="dd-chip">${ic('building-2')}${e(DOCTOR.department)}</span>
        </div></div>
        <div><span class="dd-duty ${dutyKey(DOCTOR.status)}">${e(DOCTOR.status)}</span><p class="dd-meta" style="margin-top:.5rem">Duty status (demo)</p></div>
      </div>
      <div class="dd-grid c4">
        ${stat('red', 'siren', c.emg, 'New Emergency Cases', 'emergency')}
        ${stat('', 'calendar-days', APPTS.filter(a => a.date === TODAY && a.status !== 'Cancelled').length, "Today's Appointments", 'appointments')}
        ${stat('green', 'users', PATIENTS.length, 'Assigned Patients', 'patients')}
        ${stat('amber', 'file-clock', c.pendingRec, 'Pending Medical Records', 'records')}
      </div>
      <div class="dd-grid main-side">
        <div class="dd-stack">
          <div class="dd-card"><div class="dd-card-head"><h2>Incoming Emergency Cases</h2><button class="dd-link" data-act="nav" data-page="emergency">View all</button></div>
            <div class="dd-list">${incoming.length ? incoming.map(liveCaseMini).join('') : liveCasesLoading ? '<p class="dd-meta">Loading assigned emergency cases…</p>' : liveCasesError ? `<p class="dd-error" role="alert">${e(liveCasesError)}</p>` : emptyState('No incoming cases', 'New emergencies assigned to you will appear here.', 'siren')}</div></div>
          <div class="dd-card"><div class="dd-card-head"><h2>Today's Appointments</h2><button class="dd-link" data-act="nav" data-page="appointments">Open appointments</button></div>
            <div class="dd-list">${todays.length ? todays.map(apptMini).join('') : emptyState('Nothing scheduled today', 'Enjoy the quiet.', 'calendar-check')}</div></div>
          <div class="dd-card"><div class="dd-card-head"><h2>Recently Assigned Patients</h2><button class="dd-link" data-act="nav" data-page="patients">My patients</button></div>
            <div class="dd-list">${recent.map(p => `<div class="dd-list-item"><div><b>${e(p.name)} <small>${e(p.id)}</small></b><small>${e(p.condition)} · last visit ${fmtDate(p.lastVisit)}</small></div><button class="dd-btn ghost sm" data-act="viewPatient" data-id="${p.id}">View Patient</button></div>`).join('')}</div></div>
        </div>
        <div class="dd-stack">
          <div class="dd-card"><div class="dd-card-head"><h2>Quick Actions</h2></div>
            <div class="dd-stack" style="gap:.6rem">
              <button class="dd-btn danger block" data-act="nav" data-page="emergency">${ic('siren')}View Emergency Cases</button>
              <button class="dd-btn ghost block" data-act="nav" data-page="patients">${ic('users')}View My Patients</button>
              <button class="dd-btn ghost block" data-act="nav" data-page="appointments">${ic('calendar-days')}Open Appointments</button>
              <button class="dd-btn block" data-act="newRxNav">${ic('pill')}Create Prescription</button>
            </div></div>
          <div class="dd-card"><div class="dd-card-head"><h2>Upcoming Schedule</h2></div>
            <div class="dd-timeline">${upcoming.length ? upcoming.map(a => `<div class="dd-tl"><b>${dayLabel(a.date)} · ${fmtTime(a.time)}</b><small>${e(P(a.patientId).name)} — ${e(a.reason)}</small></div>`).join('') : '<p class="dd-meta">No upcoming appointments.</p>'}</div></div>
          <div class="dd-card"><div class="dd-card-head"><h2>Notifications & Alerts</h2><button class="dd-link" data-act="nav" data-page="notifications">View all</button></div>
            <div class="dd-list">${notifs.map(n => `<button class="dd-list-item ${n.read ? '' : 'unread'}" style="text-align:left;width:100%;font:inherit" data-act="openNotif" data-id="${n.id}"><div><b>${e(n.title)}</b><small>${e(n.message)}</small></div><small>${ago(n.minutes)}</small></button>`).join('')}</div></div>
        </div>
      </div></div>`;
  }

  /* =========================================================
     PAGE: EMERGENCY CASES
     ========================================================= */
  function emgFiltered() {
    const f = ui.emg, q = f.q.trim().toLowerCase();
    return liveEmergencyCases.filter(c => {
      const hospital = c.selectedHospitalName || c.hospital || '';
      const department = c.requiredDepartment || c.department || '';
      return (!q || [c.patientName, c.caseId, c.patient?.patientId, c.currentSymptoms, c.whatHappened].some(value => String(value || '').toLowerCase().includes(q))) &&
        (!f.sev || c.severity === f.sev) && (!f.status || c.status === f.status) &&
        (!f.hospital || hospital === f.hospital) && (!f.dept || department === f.dept);
    }).sort((a, b) => (SEV_RANK[a.severity] ?? 1) - (SEV_RANK[b.severity] ?? 1));
  }
  const opt = (arr, cur, all) => `<option value="">${all}</option>` + arr.map(v => `<option ${v === cur ? 'selected' : ''}>${e(v)}</option>`).join('');
  function pageEmergency() {
    const f = ui.emg;
    const hospitals = [...new Set(liveEmergencyCases.map(c => c.selectedHospitalName).filter(Boolean))].sort();
    const departments = [...new Set(liveEmergencyCases.map(c => c.requiredDepartment).filter(Boolean))].sort();
    return `<div class="dd-page-head"><div><h1>Emergency Cases <span class="dd-tag">Live cases</span></h1><p>Cases assigned to your authenticated doctor account.</p></div><div class="dd-row"><button class="dd-btn ghost sm" data-act="refreshEmergencyCases">Refresh cases</button></div></div>
      <div class="dd-filters">
        <input class="dd-input grow" type="search" placeholder="Search patient name, patient ID or case ID" value="${e(f.q)}" data-filter="emg.q" aria-label="Search cases">
        <select class="dd-select" data-filter="emg.sev" aria-label="Severity">${opt(['Critical', 'Serious', 'Stable'], f.sev, 'All severities')}</select>
        <select class="dd-select" data-filter="emg.status" aria-label="Case status">${opt(STATUS, f.status, 'All statuses')}</select>
        <select class="dd-select" data-filter="emg.hospital" aria-label="Hospital">${opt(hospitals, f.hospital, 'All hospitals')}</select>
        <select class="dd-select" data-filter="emg.dept" aria-label="Department">${opt(departments, f.dept, 'All departments')}</select>
      </div>
      <div id="emgResults" class="dd-stack"></div>`;
  }
  function emgResults() {
    if (liveCasesLoading) {
      $('#emgResults').innerHTML = '<div class="dd-card"><p class="dd-meta">Loading assigned emergency cases…</p></div>';
      return;
    }
    if (liveCasesError) {
      $('#emgResults').innerHTML = `<div class="dd-card dd-error" role="alert"><b>Emergency cases could not be loaded</b><p>${e(liveCasesError)}</p><button class="dd-btn danger sm" data-act="refreshEmergencyCases">Try again</button></div>`;
      return;
    }
    const list = emgFiltered();
    $('#emgResults').innerHTML = list.length ? list.map(c => {
      const critical = c.severity === 'Critical';
      return `<article class="dd-case ${critical ? 'Critical' : c.severity === 'Stable' ? 'Stable' : 'Serious'}">
        <div class="dd-case-top"><div class="dd-row">${critical ? '<span class="dd-pulse"></span>' : ''}${sevPill(c.severity || 'Serious')}<span class="dd-tag">${e(c.caseId)}</span></div><span class="dd-pill teal">${e(c.status || 'Not available')}</span></div>
        <h3>${e(c.patientName || 'Not available')} <small class="dd-meta" style="display:inline">· ${e(c.age ?? 'Not available')} / ${e(c.gender || 'Not available')}</small></h3>
        <p class="symptom">${e(c.currentSymptoms || 'Not available')}</p><p class="desc">${e(c.whatHappened || 'Not available')}</p>
        <div class="dd-meta"><span>${ic('hospital')}${e(c.selectedHospitalName || 'Not available')}</span><span>${ic('building-2')}${e(c.requiredDepartment || 'Not available')}</span><span>${ic('stethoscope')}${e(c.requiredSpecialization || 'Not available')}</span></div>
        <div class="dd-case-foot"><span class="dd-tag">${e(c.assignment?.status || 'Doctor Assigned')}</span><button class="dd-btn danger" data-act="openLiveCase" data-id="${e(c.caseId)}">View Emergency</button></div></article>`;
    }).join('') : `<div class="dd-card">${emptyState('No cases match your filters', 'Try clearing a filter or search term.', 'search-x', '<button class="dd-btn ghost sm" data-act="clearEmg">Clear filters</button>')}</div>`;
  }

  function stepper(c) {
    return `<div class="dd-steps" role="group" aria-label="Case status">${STATUS.map((s, i) => `<button class="dd-step ${i < c.status ? 'done' : ''} ${i === c.status ? 'current' : ''}" data-act="setCaseStatus" data-id="${c.id}" data-i="${i}" aria-label="Set status ${e(s)}"><span class="dd-step-dot">${i < c.status ? '✓' : i + 1}</span><span>${e(s)}</span></button>`).join('')}</div>`;
  }
  function caseModal(id) {
    return {
      render: () => {
        const c = caseById(id), p = P(c.patientId), recs = RECORDS.filter(r => r.patientId === p.id);
        return {
          title: `Emergency Case ${c.id}`,
          body: `<div class="dd-sec"><h4>Case status workflow</h4>${stepper(c)}
              <div class="dd-row" style="margin:.4rem 0"><button class="dd-btn sm" data-act="advanceCase" data-id="${c.id}" ${c.status >= 6 ? 'disabled' : ''}>${ic('arrow-right')}Advance to next status</button>${c.status > 0 ? `<button class="dd-btn ghost sm" data-act="setCaseStatus" data-id="${c.id}" data-i="${c.status - 1}">Step back</button>` : ''}</div>
              <p class="dd-note">Demo only — status changes are temporary frontend changes and are not saved to any backend. They reset when the page reloads.</p></div>
            <div class="dd-grid c2">
              <div class="dd-sec"><h4>Patient information</h4><dl class="dd-dl">${row('Full name', e(p.name))}${row('Age', p.age)}${row('Gender', e(p.gender))}${row('Blood group', e(p.blood))}${row('Allergies', e(p.allergies.join(', ')))}${row('Existing conditions', e(p.conditions.join(', ')))}${row('Current medications', e(p.meds.join('; ')))}</dl></div>
              <div class="dd-sec"><h4>Emergency information</h4><dl class="dd-dl">${row('What happened?', e(c.what))}${row('Selected symptom', e(c.symptom))}${row('Additional description', e(c.description))}${row('Symptoms started', e(c.started))}${row('Current condition', e(c.condition))}${row('Severity', sevPill(c.severity))}${row('Case ID', e(c.id))}${row('Current status', caseStatusPill(c.status))}</dl></div>
              <div class="dd-sec"><h4>Emergency contact</h4><dl class="dd-dl">${row('Name', e(p.contact.name))}${row('Relationship', e(p.contact.relation))}${row('Phone', e(p.contact.phone))}</dl></div>
              <div class="dd-sec"><h4>Hospital information</h4><dl class="dd-dl">${row('Hospital', e(c.hospital))}${row('Department', e(c.department))}${row('Required specialization', e(c.spec))}${row('Assigned doctor', e(assignedDoctor(c)))}</dl></div>
            </div>
            <div class="dd-sec"><h4>Medical history (demo records)</h4>${recs.length ? `<div class="dd-list">${recs.map(r => `<div class="dd-list-item"><div><b>${e(r.title)}</b><small>${e(r.hospital)} · ${e(r.department)} · ${e(r.doctor)} · ${r.year} · uploaded ${fmtDate(r.uploaded)}</small></div><button class="dd-btn ghost sm" data-act="previewRecord" data-id="${r.id}">Preview</button></div>`).join('')}</div>` : '<p class="dd-meta">No previous records on file.</p>'}</div>`,
          footer: `<button class="dd-btn ghost" data-act="viewPatient" data-id="${p.id}">View full patient</button><button class="dd-btn" data-act="closeModal">Close</button>`
        };
      }
    };
  }

  const notAvailable = value => value == null || value === '' ? 'Not available' : value;
  const assignmentStatusLabel = value => value === 'Accepted' ? 'Doctor Confirmed' : notAvailable(value);
  const liveField = (label, value) => row(label, e(notAvailable(value)));
  const formatLiveDate = value => {
    if (!value) return 'Not available';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('en-IN');
  };
  function liveHistorySection(detail, patient) {
    const history = detail.history;
    if (detail.historyLoading) return '<div class="dd-sec"><h4>Medical history</h4><p class="dd-meta" role="status">Loading authorized patient medical history…</p></div>';
    if (detail.historyError) return `<div class="dd-sec dd-error" role="alert"><h4>Medical history could not be loaded</h4><p>${e(detail.historyError)}</p><button class="dd-btn ghost sm" data-act="retryLiveHistory" data-id="${e(detail.case.caseId)}">Retry history</button></div>`;
    if (!history) return '<div class="dd-sec"><h4>Medical history</h4><p class="dd-meta">Not available</p></div>';

    const values = value => Array.isArray(value) ? value.filter(Boolean).join(', ') || 'Not available' : notAvailable(value);
    const docs = Array.isArray(history.documents) ? history.documents : [];
    return `<div class="dd-grid c2">
      <section class="dd-sec"><h4>Medical information</h4><dl class="dd-dl">
        ${liveField('Blood group', history.bloodGroup || patient?.bloodGroup)}
        ${liveField('Allergies', history.allergies || patient?.allergies)}
        ${liveField('Existing conditions', history.existingConditions || patient?.medicalConditions)}
        ${liveField('Current medications', history.currentMedications || patient?.medications)}
        ${liveField('Medical history', history.medicalHistory)}
      </dl></section>
      <section class="dd-sec"><h4>Previous care</h4><dl class="dd-dl">
        ${liveField('Previous diagnoses', values(history.previousDiagnoses))}
        ${liveField('Previous consultations', values(history.previousConsultations))}
        ${liveField('Relevant prescriptions', values(history.relevantPrescriptions?.map(item => item.title || item.department)))}
      </dl></section>
      <section class="dd-sec"><h4>Emergency contact</h4><dl class="dd-dl">
        ${liveField('Name', history.emergencyContact?.fullName)}
        ${liveField('Relationship', history.emergencyContact?.relationship)}
        ${liveField('Phone', history.emergencyContact?.mobNo)}
      </dl></section>
      <section class="dd-sec"><h4>Medical documents</h4>
        ${docs.length ? `<div class="dd-list">${docs.map(doc => `<div class="dd-list-item"><div><b>${e(notAvailable(doc.title))}</b><small>${e(notAvailable(doc.hospitalName))} · ${e(notAvailable(doc.hospitalLocation))} · ${e(notAvailable(doc.department))} · ${e(notAvailable(doc.doctor))}${doc.year ? ` · ${e(doc.year)}` : ''}</small><small>${e(notAvailable(doc.fileName))}${doc.uploadedAt ? ` · Uploaded ${e(formatLiveDate(doc.uploadedAt))}` : ''}</small></div>${doc.hasDocument ? `<a class="dd-btn ghost sm" href="${e(doctorEmergencyAPI.getMedicalDocumentUrl(detail.case.caseId, doc.documentIndex))}" target="_blank" rel="noopener noreferrer">View PDF</a>` : '<span class="dd-meta">No document uploaded</span>'}</div>`).join('')}</div>` : '<p class="dd-meta">No document uploaded.</p>'}
        <p class="dd-meta" style="margin-top:.6rem">PDF access is restricted to the doctor assigned to this case.</p>
      </section>
    </div>`;
  }

  function liveCaseModal(caseId) {
    return {
      liveCaseId: caseId,
      render: () => {
        const detail = liveCaseDetails.get(caseId);
        if (!detail || detail.loading) {
          return { title: `Emergency Case ${caseId}`, size: 'md', body: '<p class="dd-meta" role="status">Loading assigned case details…</p>' };
        }
        if (detail.error) {
          return {
            title: `Emergency Case ${caseId}`,
            size: 'md',
            body: `<div class="dd-error" role="alert"><b>Could not load this assigned case</b><p>${e(detail.error)}</p><button class="dd-btn danger sm" data-act="retryLiveCase" data-id="${e(caseId)}">Try again</button></div>`
          };
        }
        const c = detail.case;
        const patient = c.patient || {};
        const assignment = c.assignment || {};
        const accepted = assignment.status === 'Accepted';
        const awaitingConfirmation = !assignment.status || assignment.status === 'Doctor Assigned';
        const canConfirm = awaitingConfirmation && !['Under Care', 'Completed'].includes(c.status) &&
          !detail.historyLoading && !detail.historyError && !!detail.history;
        const canComplete = accepted && c.status === 'Under Care';
        const busy = liveCaseBusy.has(caseId);
        const stateMessage = c.status === 'Under Care' && !accepted
          ? 'Waiting for doctor confirmation. The hospital cannot move this case Under Care yet.'
          : '';
        return {
          title: `Emergency Case ${caseId}`,
          body: `<div class="dd-case ${c.severity === 'Critical' ? 'Critical' : c.severity === 'Stable' ? 'Stable' : 'Serious'}">
              <div class="dd-case-top"><div class="dd-row">${c.severity === 'Critical' ? '<span class="dd-pulse"></span>' : ''}${sevPill(c.severity || 'Serious')}<span class="dd-tag">${e(c.caseId)}</span></div><span class="dd-pill teal">${e(c.status || 'Not available')}</span></div>
              <h3>${e(c.patientName || patient.fullName || 'Not available')} <small class="dd-meta" style="display:inline">· ${e(c.age ?? patient.age ?? 'Not available')} / ${e(c.gender || patient.gender || 'Not available')}</small></h3>
              ${stateMessage ? `<p class="dd-note" role="status">${e(stateMessage)}</p>` : ''}
            </div>
            <div class="dd-grid c2">
              <section class="dd-sec"><h4>Emergency details</h4><dl class="dd-dl">
                ${liveField('Case ID', c.caseId)}
                ${liveField('Severity', c.severity)}
                ${liveField('Current symptoms', c.currentSymptoms)}
                ${liveField('What happened', c.whatHappened)}
                ${liveField('When symptoms started', c.whenDidItStart)}
                ${liveField('Current condition', c.currentCondition)}
                ${liveField('Patient arrival confirmed', c.patientArrivedAt ? formatLiveDate(c.patientArrivedAt) : 'Not yet confirmed')}
              </dl></section>
              <section class="dd-sec"><h4>Assignment details</h4><dl class="dd-dl">
                ${liveField('Required department', c.requiredDepartment)}
                ${liveField('Required specialist', c.requiredSpecialization)}
                ${liveField('Hospital', c.selectedHospitalName)}
                ${liveField('Assignment status', assignmentStatusLabel(assignment.status))}
                ${liveField('Assignment time', assignment.assignedAt ? formatLiveDate(assignment.assignedAt) : assignment.assignmentDate)}
                ${liveField('Assignment date', assignment.assignmentDate)}
              </dl></section>
            </div>
            ${liveHistorySection(detail, patient)}
            <section class="dd-sec"><h4>Emergency attachment</h4><p class="dd-meta">${c.hasEmergencyReport ? 'A report was uploaded. Secure preview is not available.' : 'No document uploaded.'}</p></section>`,
          footer: `<button class="dd-btn ghost" data-act="closeModal">Close</button>
            ${awaitingConfirmation && c.status !== 'Completed' ? `<button class="dd-btn danger-ghost" data-act="confirmLiveEmergency" data-id="${e(caseId)}" ${!canConfirm || busy ? 'disabled' : ''}>${busy ? 'Saving…' : 'Confirm Case'}</button>` : ''}
            ${canComplete ? `<button class="dd-btn danger" data-act="completeLiveEmergency" data-id="${e(caseId)}" ${busy ? 'disabled' : ''}>${busy ? 'Saving…' : 'Complete Case'}</button>` : ''}`
        };
      }
    };
  }

  function openLiveCase(caseId) {
    liveCaseDetails.set(caseId, {
      loading: true, error: '', historyLoading: false, historyError: '', history: null, case: null
    });
    openModal(liveCaseModal(caseId));
    void loadLiveCase(caseId);
  }

  async function loadLiveCase(caseId) {
    const detail = liveCaseDetails.get(caseId);
    if (!detail || detail.loading && detail.case) return;
    detail.loading = true;
    detail.error = '';
    detail.history = null;
    detail.historyError = '';
    paintModal();
    try {
      detail.case = await doctorEmergencyAPI.getCase(caseId);
      detail.loading = false;
      detail.historyLoading = true;
      paintModal();
      try {
        detail.history = await doctorEmergencyAPI.getMedicalHistory(caseId);
      } catch (error) {
        detail.historyError = error.message || 'Could not load authorized patient medical history.';
      } finally {
        detail.historyLoading = false;
      }
    } catch (error) {
      detail.error = error.message || 'Could not load this assigned emergency case.';
      detail.loading = false;
    }
    if (modalStack.length && modalStack[modalStack.length - 1].liveCaseId === caseId) paintModal();
  }

  async function retryLiveHistory(caseId) {
    const detail = liveCaseDetails.get(caseId);
    if (!detail || !detail.case) return;
    detail.historyLoading = true;
    detail.historyError = '';
    paintModal();
    try {
      detail.history = await doctorEmergencyAPI.getMedicalHistory(caseId);
    } catch (error) {
      detail.historyError = error.message || 'Could not load authorized patient medical history.';
    } finally {
      detail.historyLoading = false;
      if (modalStack.length && modalStack[modalStack.length - 1].liveCaseId === caseId) paintModal();
    }
  }

  function confirmLiveEmergency(caseId) {
    const detail = liveCaseDetails.get(caseId);
    if (!detail?.case || !detail.history || detail.historyError || detail.historyLoading) return;
    const patientName = detail.case.patientName || detail.case.patient?.fullName || 'Not available';
    confirmModal({
      title: 'Confirm case?',
      message: `Confirm that you accept emergency case ${caseId} for ${patientName}?`,
      confirmLabel: 'Confirm Case',
      onConfirm: () => { void submitLiveEmergencyAction(caseId, 'confirm'); }
    });
  }

  function completeLiveEmergency(caseId) {
    const detail = liveCaseDetails.get(caseId);
    if (!detail?.case || detail.case.status !== 'Under Care' || detail.case.assignment?.status !== 'Accepted') return;
    const patientName = detail.case.patientName || detail.case.patient?.fullName || 'Not available';
    confirmModal({
      title: 'Complete emergency case?',
      message: `Confirm that care is complete for case ${caseId}, patient ${patientName}?`,
      confirmLabel: 'Complete Case',
      danger: true,
      onConfirm: () => { void submitLiveEmergencyAction(caseId, 'complete'); }
    });
  }

  async function submitLiveEmergencyAction(caseId, action) {
    if (liveCaseBusy.has(caseId)) return;
    liveCaseBusy.add(caseId);
    paintModal();
    try {
      const result = action === 'confirm'
        ? await doctorEmergencyAPI.confirm(caseId)
        : await doctorEmergencyAPI.complete(caseId);
      const detail = liveCaseDetails.get(caseId);
      if (detail && result.assignment) {
        detail.case = {
          ...detail.case,
          ...(result.case && result.case.status ? { status: result.case.status } : {}),
          assignment: result.assignment
        };
      }
      toast(result.message || (action === 'confirm' ? 'Emergency case confirmed.' : 'Emergency case completed.'), 'success');
      await refreshLiveEmergencyCases();
      await loadLiveCase(caseId);
      window.dispatchEvent(new CustomEvent('janseva:cases-changed'));
    } catch (error) {
      toast(error.message || 'The emergency update failed.', 'error');
      const detail = liveCaseDetails.get(caseId);
      if (detail && modalStack.length && modalStack[modalStack.length - 1].liveCaseId === caseId) paintModal();
    } finally {
      liveCaseBusy.delete(caseId);
      if (modalStack.length && modalStack[modalStack.length - 1].liveCaseId === caseId) paintModal();
    }
  }

  /* =========================================================
     PAGE: MY PATIENTS
     ========================================================= */
  function patFiltered() {
    const q = ui.pat.q.trim().toLowerCase(), f = ui.pat.f;
    return PATIENTS.filter(p => {
      if (q && !(p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.condition.toLowerCase().includes(q))) return false;
      if (f === 'active') return p.status === 'Active';
      if (f === 'recent') return p.lastVisit >= addDays(-14);
      if (f === 'upcoming') return !!nextAppt(p.id);
      if (f === 'completed') return p.status === 'Completed';
      return true;
    });
  }
  function pagePatients() {
    const seg = (v, l) => `<button class="${ui.pat.f === v ? 'active' : ''}" data-act="setFilter" data-grp="pat" data-key="f" data-val="${v}">${l}</button>`;
    return `${pageHead('My Patients', 'Patients assigned to you (fictional demo patients).')}
      <input class="dd-input" style="margin-bottom:.8rem" type="search" placeholder="Search by name, patient ID or condition" value="${e(ui.pat.q)}" data-filter="pat.q" aria-label="Search patients">
      <div class="dd-seg">${seg('all', 'All')}${seg('active', 'Active patients')}${seg('recent', 'Recently seen')}${seg('upcoming', 'Upcoming appointment')}${seg('completed', 'Completed cases')}</div>
      <div id="patResults"></div>`;
  }
  function patResults() {
    const list = patFiltered();
    $('#patResults').innerHTML = list.length ? `<div class="dd-table-wrap"><table class="dd-table"><thead><tr><th>Patient</th><th>Age / Gender</th><th>Condition</th><th>Last visit</th><th>Next appointment</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(p => { const n = nextAppt(p.id); return `<tr><td><b>${e(p.name)}</b><small>${e(p.id)}</small></td><td>${p.age} / ${e(p.gender)}</td><td>${e(p.condition)}</td><td>${fmtDate(p.lastVisit)}</td><td>${n ? `${dayLabel(n.date)} · ${fmtTime(n.time)}` : '—'}</td><td><span class="dd-pill ${p.status === 'Active' ? 'teal' : 'green'}">${e(p.status)}</span></td><td><button class="dd-btn sm" data-act="viewPatient" data-id="${p.id}">View Patient</button></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="dd-card">${emptyState('No patients match', 'Adjust the search or filter.', 'user-search', '<button class="dd-btn ghost sm" data-act="clearPat">Clear filters</button>')}</div>`;
  }

  function patientModal(id) {
    const def = { tab: 'overview' };
    def.render = () => {
      const p = P(id), t = def.tab;
      const tabs = [['overview', 'Overview'], ['records', 'Records'], ['consults', 'Consultations & Notes'], ['rx', 'Prescriptions'], ['appts', 'Appointments']];
      let body = '';
      if (t === 'overview') {
        body = `<div class="dd-grid c2">
          <div class="dd-sec"><h4>Personal information</h4><dl class="dd-dl">${row('Name', e(p.name))}${row('Patient ID', e(p.id))}${row('Age / Gender', `${p.age} / ${e(p.gender)}`)}${row('Blood group', e(p.blood))}${row('Phone (demo)', e(p.phone))}${row('Emergency contact', `${e(p.contact.name)} (${e(p.contact.relation)}) ${e(p.contact.phone)}`)}</dl></div>
          <div class="dd-sec"><h4>Medical history</h4>${bullets(p.conditions)}</div>
          <div class="dd-sec"><h4>Allergies</h4>${bullets(p.allergies)}</div>
          <div class="dd-sec"><h4>Current medications</h4>${bullets(p.meds)}</div></div>`;
      } else if (t === 'records') {
        const rs = RECORDS.filter(r => r.patientId === id);
        body = rs.length ? `<div class="dd-list">${rs.map(r => `<div class="dd-list-item"><div><b>${e(r.title)}</b><small>${e(r.type)} · ${e(r.hospital)} · ${r.year}</small></div><button class="dd-btn ghost sm" data-act="previewRecord" data-id="${r.id}">Preview</button></div>`).join('')}</div>` : emptyState('No records', 'No medical records for this patient.', 'folder-open');
      } else if (t === 'consults') {
        body = `<div class="dd-sec"><h4>Previous consultations</h4><div class="dd-timeline">${p.consults.map(c => `<div class="dd-tl"><b>${e(c.title)}</b><small>${fmtDate(c.date)} · ${e(c.doctor)}</small><p>${e(c.note)}</p></div>`).join('')}</div></div>
          <div class="dd-sec"><h4>Treatment notes</h4>${bullets(p.notes)}</div>`;
      } else if (t === 'rx') {
        const rs = RX.filter(r => r.patientId === id);
        body = (rs.length ? `<div class="dd-list">${rs.map(r => `<div class="dd-list-item"><div><b>${e(r.id)} · ${e(r.diagnosis)}</b><small>${fmtDate(r.date)} · ${r.meds.map(m => e(m.name)).join(', ')}</small></div><button class="dd-btn ghost sm" data-act="viewRx" data-id="${r.id}">View</button></div>`).join('')}</div>` : emptyState('No prescriptions', 'No demo prescriptions yet.', 'pill')) +
          `<div><button class="dd-btn sm" data-act="newRxFor" data-id="${id}">${ic('plus')}New prescription</button></div>`;
      } else {
        const as = sortAppts(APPTS.filter(a => a.patientId === id));
        body = as.length ? `<div class="dd-list">${as.map(a => `<div class="dd-list-item"><div><b>${fmtDate(a.date)} · ${fmtTime(a.time)}</b><small>${e(a.reason)}</small></div><div class="dd-row">${apptPill(a.status)}<button class="dd-btn ghost sm" data-act="viewAppt" data-id="${a.id}">View</button></div></div>`).join('')}</div>` : emptyState('No appointments', 'Nothing scheduled.', 'calendar-x');
      }
      return {
        title: `${p.name} · ${p.id}`,
        body: `<p class="dd-note">All patient data shown here is fictional demo data.</p><div class="dd-tabs">${tabs.map(([k, l]) => `<button class="${t === k ? 'active' : ''}" data-act="patTab" data-tab="${k}">${l}</button>`).join('')}</div>${body}`,
        footer: `<button class="dd-btn" data-act="closeModal">Close</button>`
      };
    };
    return def;
  }

  /* =========================================================
     PAGE: APPOINTMENTS
     ========================================================= */
  function apptCard(a) {
    const p = P(a.patientId);
    const acts = [`<button class="dd-btn ghost sm" data-act="viewAppt" data-id="${a.id}">View</button>`];
    if (a.status === 'Scheduled') acts.push(`<button class="dd-btn sm" data-act="startConsult" data-id="${a.id}">Start Consultation</button>`);
    if (a.status === 'In Consultation') acts.push(`<button class="dd-btn sm" data-act="markDone" data-id="${a.id}">Mark Completed</button>`);
    if (a.status === 'Scheduled' || a.status === 'Cancelled') acts.push(`<button class="dd-btn ghost sm" data-act="reschedule" data-id="${a.id}">Reschedule</button>`);
    if (a.status === 'Scheduled') acts.push(`<button class="dd-btn danger-ghost sm" data-act="cancelAppt" data-id="${a.id}">Cancel</button>`);
    return `<div class="dd-appt"><div class="dd-appt-time"><b>${fmtTime(a.time)}</b><small>${dayLabel(a.date)}</small></div>
      <div><h3>${e(p.name)} <small class="dd-meta" style="display:inline">· ${e(a.id)}</small></h3><div class="dd-meta"><span>${ic('calendar')}${fmtDate(a.date)}</span><span>${ic('building-2')}${e(a.department)}</span><span>${ic('notebook-pen')}${e(a.reason)}</span></div></div>
      <div class="dd-appt-side">${apptPill(a.status)}<div class="dd-actions">${acts.join('')}</div></div></div>`;
  }
  function pageAppointments() {
    const tabs = [['today', "Today's Appointments"], ['upcoming', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];
    const cnt = k => APPTS.filter(a => apptTab(a) === k).length;
    return `${pageHead('Appointments', 'Manage consultations. Changes live in this browser tab only — nothing is saved to a database.',
      `<div class="dd-seg" style="margin:0"><button class="${ui.apt.view === 'list' ? 'active' : ''}" data-act="aptView" data-view="list">${'List'}</button><button class="${ui.apt.view === 'calendar' ? 'active' : ''}" data-act="aptView" data-view="calendar">Calendar</button></div>`)}
      ${ui.apt.view === 'list' ? `<div class="dd-tabs">${tabs.map(([k, l]) => `<button class="${ui.apt.tab === k ? 'active' : ''}" data-act="setFilter" data-grp="apt" data-key="tab" data-val="${k}">${l}<span class="cnt">${cnt(k)}</span></button>`).join('')}</div>` : ''}
      <div id="aptResults"></div>`;
  }
  function aptResults() {
    const box = $('#aptResults');
    if (ui.apt.view === 'calendar') {
      const days = Array.from({ length: 7 }, (_, i) => addDays(i));
      box.innerHTML = `<div class="dd-week">${days.map(d => `<div class="dd-day ${d === TODAY ? 'today' : ''}"><h4>${dayLabel(d)}<br><small>${fmtDate(d)}</small></h4>${sortAppts(APPTS.filter(a => a.date === d)).map(a => `<button class="${dutyKey(a.status)}" data-act="viewAppt" data-id="${a.id}"><b>${fmtTime(a.time)}</b>${e(P(a.patientId).name)}</button>`).join('') || '<small class="dd-meta">Free</small>'}</div>`).join('')}</div><p class="dd-meta" style="margin-top:.6rem">Showing the next 7 days. Past appointments are in the list view.</p>`;
      return;
    }
    const list = sortAppts(APPTS.filter(a => apptTab(a) === ui.apt.tab));
    if (ui.apt.tab === 'completed' || ui.apt.tab === 'cancelled') list.reverse();
    box.innerHTML = list.length ? `<div class="dd-stack" style="gap:.7rem">${list.map(apptCard).join('')}</div>` : `<div class="dd-card">${emptyState('No appointments here', 'Nothing in this tab right now.', 'calendar-x')}</div>`;
  }
  function apptModal(id) {
    return { render: () => {
      const a = apptById(id), p = P(a.patientId);
      const foot = [];
      if (a.status === 'Scheduled') foot.push(`<button class="dd-btn" data-act="startConsult" data-id="${a.id}">Start Consultation</button>`);
      if (a.status === 'In Consultation') foot.push(`<button class="dd-btn" data-act="markDone" data-id="${a.id}">Mark Completed</button>`);
      if (a.status === 'Scheduled' || a.status === 'Cancelled') foot.push(`<button class="dd-btn ghost" data-act="reschedule" data-id="${a.id}">Reschedule</button>`);
      if (a.status === 'Scheduled') foot.push(`<button class="dd-btn danger-ghost" data-act="cancelAppt" data-id="${a.id}">Cancel Appointment</button>`);
      foot.push(`<button class="dd-btn ghost" data-act="viewPatient" data-id="${p.id}">View Patient</button>`);
      return { title: `Appointment ${a.id}`, size: 'md',
        body: `<dl class="dd-dl">${row('Patient', `${e(p.name)} (${e(p.id)})`)}${row('Date', fmtDate(a.date))}${row('Time', fmtTime(a.time))}${row('Department', e(a.department))}${row('Reason for visit', e(a.reason))}${row('Status', apptPill(a.status))}</dl><p class="dd-note">Demo interface — appointment changes are not saved to a database.</p>`,
        footer: foot.join('') };
    } };
  }
  function consultModal(id) {
    return { render: () => {
      const a = apptById(id), p = P(a.patientId);
      return { title: `Consultation — ${p.name}`,
        body: `<div class="dd-grid c2"><div class="dd-sec"><h4>Patient summary</h4><dl class="dd-dl">${row('Age / Gender', `${p.age} / ${e(p.gender)}`)}${row('Condition', e(p.condition))}${row('Allergies', e(p.allergies.join(', ')))}${row('Medications', e(p.meds.join('; ')))}</dl></div>
          <div class="dd-sec"><h4>Visit</h4><dl class="dd-dl">${row('Reason', e(a.reason))}${row('Time', fmtTime(a.time))}</dl></div></div>
          ${fld('Consultation notes (demo)', 'consultNote', '<textarea id="consultNote" rows="4" placeholder="Type notes — kept in this tab only"></textarea>')}`,
        footer: `<button class="dd-btn ghost" data-act="closeModal">Keep in progress</button><button class="dd-btn" data-act="completeConsult" data-id="${a.id}">Complete consultation</button>` };
    } };
  }
  function rescheduleModal(id) {
    return { render: () => {
      const a = apptById(id);
      return { title: `Reschedule ${a.id}`, size: 'sm',
        body: `<div class="dd-stack" style="gap:.8rem">${fld('New date', 'rsDate', `<input id="rsDate" type="date" min="${TODAY}" value="${a.date >= TODAY ? a.date : TODAY}">`)}${fld('New time', 'rsTime', `<input id="rsTime" type="time" value="${a.time}">`)}</div>`,
        footer: `<button class="dd-btn ghost" data-act="closeModal">Cancel</button><button class="dd-btn" data-act="doReschedule" data-id="${a.id}">Save new slot</button>` };
    } };
  }

  /* =========================================================
     PAGE: MEDICAL RECORDS
     ========================================================= */
  function recFiltered() {
    const f = ui.rec, q = f.q.trim().toLowerCase();
    return RECORDS.filter(r => {
      const p = P(r.patientId);
      return (!q || r.title.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || r.hospital.toLowerCase().includes(q)) &&
        (!f.dept || r.department === f.dept) && (!f.type || r.type === f.type) && (!f.year || String(r.year) === f.year);
    });
  }
  function pageRecords() {
    const uniq = k => [...new Set(RECORDS.map(r => String(r[k])))].sort();
    const f = ui.rec;
    return `${pageHead('Medical Records', 'Searchable demo records — documents are sample previews only.')}
      <div class="dd-filters">
        <input class="dd-input grow" type="search" placeholder="Search title, patient or hospital" value="${e(f.q)}" data-filter="rec.q" aria-label="Search records">
        <select class="dd-select" data-filter="rec.dept" aria-label="Department">${opt(uniq('department'), f.dept, 'All departments')}</select>
        <select class="dd-select" data-filter="rec.type" aria-label="Document type">${opt(uniq('type'), f.type, 'All types')}</select>
        <select class="dd-select" data-filter="rec.year" aria-label="Year">${opt(uniq('year').reverse(), f.year, 'All years')}</select>
      </div><div id="recResults"></div>`;
  }
  function recResults() {
    const list = recFiltered();
    $('#recResults').innerHTML = list.length ? `<div class="dd-table-wrap"><table class="dd-table"><thead><tr><th>Record</th><th>Patient</th><th>Hospital / Clinic</th><th>Department</th><th>Year</th><th>Uploaded</th><th>Type</th><th>Actions</th></tr></thead><tbody>
      ${list.map(r => { const p = P(r.patientId); return `<tr><td><b>${e(r.title)}</b>${r.reviewed ? '' : '<small style="color:#B9760A;font-weight:700">Pending review</small>'}</td><td>${e(p.name)}</td><td>${e(r.hospital)}</td><td>${e(r.department)}</td><td>${r.year}</td><td>${fmtDate(r.uploaded)}</td><td><span class="dd-pill teal">${e(r.type)}</span></td>
      <td><div class="dd-actions"><button class="dd-btn ghost sm" data-act="viewRecord" data-id="${r.id}">View</button><button class="dd-btn ghost sm" data-act="previewRecord" data-id="${r.id}">Preview</button><button class="dd-btn sm" data-act="viewPatient" data-id="${p.id}">History</button></div></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="dd-card">${emptyState('No records found', 'Try a different search or filter.', 'folder-search', '<button class="dd-btn ghost sm" data-act="clearRec">Clear filters</button>')}</div>`;
  }
  function recordModal(id) {
    return { render: () => {
      const r = recById(id), p = P(r.patientId);
      return { title: r.title, size: 'md',
        body: `<dl class="dd-dl">${row('Patient', e(p.name))}${row('Hospital / clinic', e(r.hospital))}${row('Department', e(r.department))}${row('Doctor', e(r.doctor))}${row('Year', r.year)}${row('Uploaded', fmtDate(r.uploaded))}${row('Document type', e(r.type))}${row('Review status', r.reviewed ? '<span class="dd-pill green">Reviewed</span>' : '<span class="dd-pill amber">Pending review</span>')}</dl>`,
        footer: `${r.reviewed ? '' : `<button class="dd-btn ghost" data-act="markReviewed" data-id="${r.id}">Mark as reviewed</button>`}<button class="dd-btn ghost" data-act="viewPatient" data-id="${p.id}">View patient history</button><button class="dd-btn" data-act="previewRecord" data-id="${r.id}">Preview document</button><button class="dd-btn ghost" data-act="closeModal">Close</button>` };
    } };
  }
  const DOC_ROWS = {
    'ECG': [['Heart rate', '78 bpm', '60–100'], ['PR interval', '0.16 s', '0.12–0.20'], ['QRS duration', '0.09 s', '<0.12'], ['Impression', 'Sample tracing — demo', '—']],
    'Lab Report': [['Total cholesterol', '198 mg/dL', '<200'], ['LDL', '112 mg/dL', '<130'], ['HDL', '46 mg/dL', '>40'], ['TSH', '2.4 mIU/L', '0.4–4.0']],
    'Imaging': [['Ejection fraction', '55 %', '≥ 50'], ['LV size', 'Normal', '—'], ['Valves', 'No significant lesion', '—'], ['Impression', 'Sample report — demo', '—']],
    'Discharge Summary': [['Admission', 'Heart failure exacerbation', '—'], ['Stay', '4 days', '—'], ['Condition at discharge', 'Stable', '—'], ['Follow-up', '1 week', '—']],
    'Clinic Note': [['Average BP', '128/82 mmHg', '<130/80'], ['Pulse', '74 bpm', '60–100'], ['Weight', '71 kg', '—'], ['Advice', 'Continue current plan', '—']]
  };
  function docPreviewModal(id) {
    return { render: () => {
      const r = recById(id), p = P(r.patientId);
      return { title: 'Document preview (demo)', size: 'md',
        body: `<p class="dd-note">This is a generated sample document — not a real patient file or PDF.</p><div class="dd-doc"><h4>${e(r.title)}</h4><p class="dd-meta">${e(r.hospital)} · ${e(r.department)} · ${r.year}</p>
          <p style="margin-top:.7rem;font-size:.86rem"><b>Patient:</b> ${e(p.name)} (${e(p.id)}) · ${p.age}/${e(p.gender)}<br><b>Reported by:</b> ${e(r.doctor)} · <b>Uploaded:</b> ${fmtDate(r.uploaded)}</p>
          <table><thead><tr><th>Parameter</th><th>Result</th><th>Reference</th></tr></thead><tbody>${(DOC_ROWS[r.type] || DOC_ROWS['Clinic Note']).map(x => `<tr><td>${e(x[0])}</td><td>${e(x[1])}</td><td>${e(x[2])}</td></tr>`).join('')}</tbody></table>
          <p class="dd-meta" style="margin-top:1rem">Fictional data for interface demonstration only.</p></div>`,
        footer: `<button class="dd-btn" data-act="closeModal">Close</button>` };
    } };
  }

  /* =========================================================
     PAGE: PRESCRIPTIONS
     ========================================================= */
  const FREQS = ['Once daily', 'Twice daily', 'Thrice daily', 'Every 8 hours', 'At bedtime', 'As needed'];
  const FOLLOW = ['No follow-up needed', 'After 1 week', 'After 2 weeks', 'After 1 month', 'After 3 months'];
  function pagePrescriptions() {
    return `${pageHead('Prescriptions', 'Demo prescriptions only — these are not real medical prescriptions.', `<button class="dd-btn" data-act="newRx">${ic('plus')}Create Prescription</button>`)}
      <input class="dd-input" style="margin-bottom:1rem" type="search" placeholder="Search by patient, diagnosis or medicine" value="${e(ui.rx.q)}" data-filter="rx.q" aria-label="Search prescriptions"><div id="rxResults"></div>`;
  }
  function rxResults() {
    const q = ui.rx.q.trim().toLowerCase();
    const list = RX.filter(r => !q || P(r.patientId).name.toLowerCase().includes(q) || r.diagnosis.toLowerCase().includes(q) || r.meds.some(m => m.name.toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
    $('#rxResults').innerHTML = list.length ? `<div class="dd-grid c2">${list.map(r => `<div class="dd-card"><div class="dd-card-head"><h3>${e(r.id)}</h3><span class="dd-pill ${r.status === 'Draft' ? 'amber' : 'green'}">Demo · ${e(r.status)}</span></div>
      <p><b>${e(P(r.patientId).name)}</b> <small class="dd-meta" style="display:inline">· ${fmtDate(r.date)}</small></p><p class="dd-meta">Diagnosis: ${e(r.diagnosis)}</p>
      <ul class="dd-bullets" style="margin:.6rem 0">${r.meds.map(m => `<li>${e(m.name)} ${e(m.dosage)} — ${e(m.frequency)}, ${e(m.duration)}</li>`).join('')}</ul>
      <div class="dd-row"><button class="dd-btn ghost sm" data-act="viewRx" data-id="${r.id}">View</button>${r.status === 'Draft' ? `<button class="dd-btn sm" data-act="editRx" data-id="${r.id}">Edit draft</button>` : ''}</div></div>`).join('')}</div>` : `<div class="dd-card">${emptyState('No prescriptions found', 'Create a demo prescription to get started.', 'pill', '<button class="dd-btn sm" data-act="newRx">Create Prescription</button>')}</div>`;
  }
  const blankMed = () => ({ name: '', dosage: '', frequency: '', duration: '' });
  function startRx(patientId, existing) {
    rxErr = {}; rxEditing = existing ? existing.id : null;
    rxDraft = existing ? JSON.parse(JSON.stringify({ patientId: existing.patientId, diagnosis: existing.diagnosis, date: existing.date, follow: existing.follow, instructions: existing.instructions, meds: existing.meds }))
      : { patientId: patientId || '', diagnosis: '', date: TODAY, follow: '', instructions: '', meds: [blankMed()] };
    openModal(rxFormModal());
  }
  function readRxForm() {
    const f = $('#ddModalRoot [data-rxform]');
    if (!f || !rxDraft) return;
    rxDraft.patientId = $('#rxPatient', f).value;
    rxDraft.diagnosis = $('#rxDiagnosis', f).value;
    rxDraft.date = $('#rxDate', f).value;
    rxDraft.follow = $('#rxFollow', f).value;
    rxDraft.instructions = $('#rxInstr', f).value;
    rxDraft.meds = $$('[data-medrow]', f).map(r => ({ name: $('[data-k=name]', r).value, dosage: $('[data-k=dosage]', r).value, frequency: $('[data-k=frequency]', r).value, duration: $('[data-k=duration]', r).value }));
  }
  function validateRx(d, strict) {
    const er = {};
    if (!d.patientId) er.patient = 'Select a patient.';
    if (strict) {
      if (!d.diagnosis.trim()) er.diagnosis = 'Diagnosis is required.';
      if (!d.date) er.date = 'Prescription date is required.';
      if (!d.follow) er.follow = 'Choose a follow-up recommendation.';
      d.meds.forEach((m, i) => {
        if (!m.name.trim()) er['m' + i + 'name'] = 'Required';
        if (!m.dosage.trim()) er['m' + i + 'dosage'] = 'Required';
        if (!m.frequency) er['m' + i + 'frequency'] = 'Required';
        if (!m.duration.trim()) er['m' + i + 'duration'] = 'Required';
      });
    }
    return er;
  }
  function rxFormModal() {
    return { render: () => {
      const d = rxDraft, E = rxErr;
      return { title: rxEditing ? `Edit draft ${rxEditing}` : 'Create Prescription (demo)',
        body: `<p class="dd-note">Demo prescription — nothing here is a real medical prescription or is saved to a database.</p>
          <form data-rxform onsubmit="return false" class="dd-stack" style="gap:1rem" novalidate>
          <div class="dd-grid c2">
            ${fld('Select patient *', 'rxPatient', `<select id="rxPatient"><option value="">Choose patient…</option>${PATIENTS.map(p => `<option value="${p.id}" ${d.patientId === p.id ? 'selected' : ''}>${e(p.name)} (${e(p.id)})</option>`).join('')}</select>`, E.patient)}
            ${fld('Prescription date *', 'rxDate', `<input id="rxDate" type="date" value="${e(d.date)}">`, E.date)}
          </div>
          ${fld('Diagnosis *', 'rxDiagnosis', `<input id="rxDiagnosis" type="text" placeholder="e.g. Hypertension" value="${e(d.diagnosis)}">`, E.diagnosis)}
          <div class="section-title">Medicines</div>
          ${d.meds.map((m, i) => `<div class="dd-med-row" data-medrow="${i}"><div class="dd-row" style="justify-content:space-between"><b>Medicine ${i + 1}</b><button type="button" class="dd-btn danger-ghost sm" data-act="removeMed" data-i="${i}" ${d.meds.length === 1 ? 'disabled' : ''}>${ic('trash-2')}Remove</button></div>
            <div class="dd-grid c2">
              ${fld('Medicine name *', 'm' + i + 'n', `<input id="m${i}n" data-k="name" type="text" value="${e(m.name)}" placeholder="e.g. Amlodipine">`, E['m' + i + 'name'])}
              ${fld('Dosage *', 'm' + i + 'd', `<input id="m${i}d" data-k="dosage" type="text" value="${e(m.dosage)}" placeholder="e.g. 5 mg">`, E['m' + i + 'dosage'])}
              ${fld('Frequency *', 'm' + i + 'f', `<select id="m${i}f" data-k="frequency"><option value="">Select…</option>${FREQS.map(x => `<option ${m.frequency === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`, E['m' + i + 'frequency'])}
              ${fld('Duration *', 'm' + i + 'u', `<input id="m${i}u" data-k="duration" type="text" value="${e(m.duration)}" placeholder="e.g. 14 days">`, E['m' + i + 'duration'])}
            </div></div>`).join('')}
          <div><button type="button" class="dd-btn ghost sm" data-act="addMed">${ic('plus')}Add Medicine</button></div>
          ${fld('Instructions', 'rxInstr', `<textarea id="rxInstr" rows="3" placeholder="Optional instructions for the patient">${e(d.instructions)}</textarea>`)}
          ${fld('Follow-up recommendation *', 'rxFollow', `<select id="rxFollow"><option value="">Select…</option>${FOLLOW.map(x => `<option ${d.follow === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`, E.follow)}
          </form>`,
        footer: `<button class="dd-btn ghost" data-act="rxCancel">Cancel</button><button class="dd-btn ghost" data-act="rxDraftSave">Save Draft</button><button class="dd-btn ghost" data-act="rxPreview">Preview Prescription</button><button class="dd-btn" data-act="rxSubmit">Submit Prescription</button>` };
    } };
  }
  function rxDocBody(d, id) {
    const p = P(d.patientId);
    return `<p class="dd-note">DEMO PRESCRIPTION — fictional example, not a real prescription.</p>
      <div class="dd-doc"><h4>${e(DOCTOR.name)} — ${e(DOCTOR.specialization)}</h4><p class="dd-meta">${e(DOCTOR.hospital)} · Reg. ${e(DOCTOR.regNo)}</p>
      <p style="margin-top:.8rem;font-size:.86rem"><b>Patient:</b> ${p ? `${e(p.name)} (${e(p.id)}), ${p.age}/${e(p.gender)}` : '—'}<br><b>Date:</b> ${fmtDate(d.date)}${id ? ` · <b>Ref:</b> ${e(id)}` : ''}<br><b>Diagnosis:</b> ${e(d.diagnosis) || '—'}</p>
      <table><thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr></thead><tbody>${d.meds.map((m, i) => `<tr><td>${i + 1}</td><td>${e(m.name) || '—'}</td><td>${e(m.dosage) || '—'}</td><td>${e(m.frequency) || '—'}</td><td>${e(m.duration) || '—'}</td></tr>`).join('')}</tbody></table>
      <p style="margin-top:.8rem;font-size:.86rem"><b>Instructions:</b> ${e(d.instructions) || '—'}<br><b>Follow-up:</b> ${e(d.follow) || '—'}</p></div>`;
  }
  function rxPreviewModal(snapshot, id, fromForm) {
    return { render: () => ({ title: 'Prescription preview (demo)', size: 'md', body: rxDocBody(snapshot, id),
      footer: fromForm ? `<button class="dd-btn ghost" data-act="closeModal">Back to edit</button><button class="dd-btn" data-act="rxSubmitPreview">Submit Prescription</button>` : `<button class="dd-btn" data-act="closeModal">Close</button>` }) };
  }
  function saveRx(status) {
    const rec = { patientId: rxDraft.patientId, diagnosis: rxDraft.diagnosis.trim(), date: rxDraft.date || TODAY, meds: rxDraft.meds.map(m => ({ ...m })), instructions: rxDraft.instructions.trim(), follow: rxDraft.follow, status };
    if (rxEditing) { Object.assign(rxById(rxEditing), rec); }
    else { rec.id = 'RX-DEMO-' + String(rxSeq++).padStart(4, '0'); RX.push(rec); }
    const saved = rxEditing || rec.id;
    closeAllModals(); rxDraft = null; rxEditing = null;
    if (state.page !== 'prescriptions') navigate('prescriptions'); else repaint();
    toast(status === 'Draft' ? `Draft ${saved} saved to the demo interface only.` : `Prescription ${saved} added to the demo interface (not a real prescription, not saved to a database).`, 'success');
  }

  /* =========================================================
     PAGE: AVAILABILITY
     ========================================================= */
  function pageAvailability() {
    const t = tmpAvail;
    const dirty = JSON.stringify(t) !== JSON.stringify({ days: DOCTOR.days, start: DOCTOR.workStart, end: DOCTOR.workEnd, emergency: DOCTOR.emergency });
    return `${pageHead('Availability & Duty', 'Demo controls — changes affect this interface only.')}
      <div class="dd-stack">
      <div class="dd-card"><div class="dd-card-head"><h2>Current status</h2><span class="dd-duty ${dutyKey(DOCTOR.status)}">${e(DOCTOR.status)}</span></div>
        <div class="dd-status-pick">${[['Available', 'Ready for new cases'], ['Busy', 'Limited availability'], ['Off Duty', 'Not taking cases']].map(([s, d]) => `<button class="${DOCTOR.status === s ? 'on' : ''} ${dutyKey(s)}" data-act="setDuty" data-s="${s}">${s}<small>${d}</small></button>`).join('')}</div></div>
      <div class="dd-grid c2">
        <div class="dd-card"><div class="dd-card-head"><h2>Duty details</h2></div><dl class="dd-dl">${row('Hospital', e(DOCTOR.hospital))}${row('Department', e(DOCTOR.department))}${row('Specialization', e(DOCTOR.specialization))}${row('Working days', e(DOCTOR.days.join(', ')))}${row('Duty start', fmtTime(DOCTOR.workStart))}${row('Duty end', fmtTime(DOCTOR.workEnd))}${row('Emergency availability', DOCTOR.emergency ? '<span class="dd-pill green">Available</span>' : '<span class="dd-pill gray">Unavailable</span>')}${row('Current status', e(DOCTOR.status))}</dl></div>
        <div class="dd-card"><div class="dd-card-head"><h2>Edit schedule ${dirty ? '<span class="dd-pill amber">Unsaved</span>' : ''}</h2></div>
          <div class="dd-stack" style="gap:1rem"><div><p class="dd-meta" style="margin-bottom:.4rem"><b>Working days</b></p><div class="dd-day-pick">${DAYN.map(d => `<button type="button" class="${t.days.includes(d) ? 'on' : ''}" data-act="toggleDay" data-d="${d}">${d}</button>`).join('')}</div></div>
          <div class="dd-grid c2">${fld('Duty start', 'avStart', `<input id="avStart" type="time" value="${t.start}" data-avail="start">`)}${fld('Duty end', 'avEnd', `<input id="avEnd" type="time" value="${t.end}" data-avail="end">`)}</div>
          <div class="dd-set-row" style="padding:0"><div><b>Emergency availability</b><small>Accept incoming emergency cases</small></div><label class="dd-switch"><input type="checkbox" data-avail="emergency" ${t.emergency ? 'checked' : ''} aria-label="Emergency availability"><i></i></label></div>
          <div class="dd-row"><button class="dd-btn" data-act="saveAvail">Save changes (demo)</button><button class="dd-btn ghost" data-act="resetAvail">Reset</button></div></div></div>
      </div></div>`;
  }

  /* =========================================================
     PAGE: NOTIFICATIONS
     ========================================================= */
  const NOTIF_ICON = { case: 'siren', liveCase: 'siren', appointment: 'calendar-days', record: 'folder-open', reminder: 'alarm-clock', duty: 'calendar-clock' };
  function pageNotifications() {
    const f = ui.notif.f, unread = counts().unread;
    return `<div class="dd-page-head"><div><h1>Notifications <span class="dd-tag">Emergency alerts live</span></h1><p>${unread} unread · Other dashboard notifications are demo data.</p></div><div class="dd-row"><button class="dd-btn ghost" data-act="markAllRead" ${unread ? '' : 'disabled'}>${ic('check-check')}Mark All as Read</button></div></div>
      <div class="dd-tabs"><button class="${f === 'all' ? 'active' : ''}" data-act="setFilter" data-grp="notif" data-key="f" data-val="all">All</button><button class="${f === 'unread' ? 'active' : ''}" data-act="setFilter" data-grp="notif" data-key="f" data-val="unread">Unread<span class="cnt">${unread}</span></button></div><div id="notifResults"></div>`;
  }
  function notifResults() {
    const list = notificationItems().filter(n => ui.notif.f === 'all' || !n.read).sort((a, b) => a.minutes - b.minutes);
    $('#notifResults').innerHTML = list.length ? `<div class="dd-list">${list.map(n => `<div class="dd-list-item ${n.read ? '' : 'unread'}"><div style="display:flex;gap:.8rem;align-items:flex-start"><span class="dd-stat-ic ${n.type === 'case' || n.type === 'liveCase' ? 'red' : ''}" style="width:40px;height:40px">${ic(NOTIF_ICON[n.type])}</span><div><b>${e(n.title)} ${n.read ? '' : '<span class="dd-pill teal">Unread</span>'}</b><small>${e(n.message)}</small><small style="display:block">${ago(n.minutes)}</small></div></div>
      <div class="dd-actions">${n.ref || n.type === 'duty' ? `<button class="dd-btn sm" data-act="openNotif" data-id="${n.id}">Open</button>` : ''}${n.read ? '' : `<button class="dd-btn ghost sm" data-act="markRead" data-id="${n.id}">Mark as Read</button>`}</div></div>`).join('')}</div>` : `<div class="dd-card">${emptyState("You're all caught up", 'No unread notifications.', 'bell-off')}</div>`;
  }

  /* =========================================================
     PAGE: PROFILE
     ========================================================= */
  function pageProfile() {
    const d = DOCTOR;
    return `${pageHead('My Profile', 'Demo professional profile.', `<button class="dd-btn" data-act="editProfile">${ic('pencil')}Edit Profile</button>`)}
      <div class="dd-stack"><div class="dd-card"><div class="dd-profile-hero"><span class="dd-avatar lg">${avatarContents(d)}</span><div><h2 style="font-size:1.4rem;font-weight:800">${e(d.name)}</h2><p class="dd-meta">${e(d.specialization)} · ${e(d.department)}</p><div class="dd-row" style="margin-top:.6rem"><span class="dd-duty ${dutyKey(d.status)}">${e(d.status)}</span><button class="dd-btn ghost sm" data-act="chooseDoctorPhoto">${ic('camera')}Upload photo</button><input id="doctorPhotoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden></div></div></div></div>
      <div class="dd-grid c2"><div class="dd-card"><div class="dd-card-head"><h3>Professional details</h3></div><dl class="dd-dl">${row('Medical registration no.', e(d.regNo) + ' <small>(demo)</small>')}${row('Qualifications', e(d.qualifications))}${row('Specialization', e(d.specialization))}${row('Department', e(d.department))}${row('Hospital', e(d.hospital))}${row('Experience', `${d.experience} years`)}</dl></div>
      <div class="dd-card"><div class="dd-card-head"><h3>Contact & availability</h3></div><dl class="dd-dl">${row('Phone', e(d.phone))}${row('Email', e(d.email))}${row('Working hours', `${fmtTime(d.workStart)} – ${fmtTime(d.workEnd)}`)}${row('Working days', e(d.days.join(', ')))}${row('Emergency availability', d.emergency ? 'Available' : 'Unavailable')}</dl></div></div></div>`;
  }
  async function uploadDoctorPhoto(input) {
    const file = input.files && input.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast('Choose an image under 2MB.', 'error');
      input.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('profilePhoto', file);
    try {
      const response = await fetch('/janseva/doctor/auth/profilePhoto', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not upload photo.');

      DOCTOR.profileImage = data.profileImageUrl;
      repaint();
      toast(data.message || 'Profile photo uploaded successfully.');
    } catch (error) {
      toast(error.message || 'Could not upload photo.', 'error');
    } finally {
      input.value = '';
    }
  }
  function profileModal() {
    return { render: () => {
      const d = DOCTOR;
      return { title: 'Edit Profile (demo)', size: 'md',
        body: `<p class="dd-note">Changes are shown in this interface only and are not saved to any account.</p><form class="dd-stack" style="gap:.9rem" onsubmit="return false" novalidate>
          ${fld('Display name *', 'pfName', `<input id="pfName" type="text" value="${e(d.name)}">`)}
          <div class="dd-grid c2">${fld('Phone *', 'pfPhone', `<input id="pfPhone" type="tel" value="${e(d.phone)}">`)}${fld('Years of experience *', 'pfExp', `<input id="pfExp" type="number" min="0" max="60" value="${d.experience}">`)}</div>
          ${fld('Qualifications *', 'pfQual', `<input id="pfQual" type="text" value="${e(d.qualifications)}">`)}
          <div class="dd-grid c2">${fld('Working hours — start', 'pfStart', `<input id="pfStart" type="time" value="${d.workStart}">`)}${fld('Working hours — end', 'pfEnd', `<input id="pfEnd" type="time" value="${d.workEnd}">`)}</div></form>`,
        footer: `<button class="dd-btn ghost" data-act="closeModal">Cancel</button><button class="dd-btn" data-act="saveProfile">Save changes (demo)</button>` };
    } };
  }

  /* =========================================================
     PAGE: SETTINGS
     ========================================================= */
  const sw = (key, title, sub) => `<div class="dd-set-row"><div><b>${title}</b><small>${sub}</small></div><label class="dd-switch"><input type="checkbox" data-set="${key}" ${settings[key] ? 'checked' : ''} aria-label="${e(title)}"><i></i></label></div>`;
  function pageSettings() {
    return `${pageHead('Settings', 'Preferences are stored only in this browser (local demo data).')}
      <div class="dd-grid c2">
        <div class="dd-card"><div class="dd-card-head"><h3>Account preferences</h3></div>
          <div class="dd-set-row"><div><b>Language</b><small>Interface language (demo — English only is translated)</small></div><select class="dd-select" style="width:auto" data-set="lang" aria-label="Language">${['English', 'हिन्दी', 'বাংলা'].map(l => `<option ${settings.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          ${sw('time24', '24-hour time', 'Show times like 14:30')}
          <p class="dd-note" style="margin-top:.6rem">Password and account management need a backend and are intentionally not part of this demo.</p></div>
        <div class="dd-card"><div class="dd-card-head"><h3>Notification preferences</h3></div>
          ${sw('emgAlerts', 'Emergency case alerts', 'Highlight new emergency assignments')}${sw('apptReminders', 'Appointment reminders', 'Remind me before consultations')}${sw('recordUpdates', 'Medical record updates', 'Notify when records are uploaded')}${sw('emailDigest', 'Daily email digest', 'Summary of the day (demo only)')}</div>
        <div class="dd-card"><div class="dd-card-head"><h3>Profile preferences</h3></div>
          ${sw('showPhone', 'Show phone to colleagues', 'Visible inside the hospital directory (demo)')}${sw('showExperience', 'Show experience on profile', 'Display years of experience')}
          <div style="margin-top:.8rem"><button class="dd-btn ghost sm" data-act="nav" data-page="profile">Open My Profile</button></div></div>
        <div class="dd-card"><div class="dd-card-head"><h3>Display preferences</h3></div>
          ${sw('compact', 'Compact density', 'Tighter card spacing')}${sw('reduceMotion', 'Reduce motion', 'Disable animations')}
          <div class="dd-set-row"><div><b>Text size</b><small>Adjust base font size</small></div><select class="dd-select" style="width:auto" data-set="textSize" aria-label="Text size"><option value="sm" ${settings.textSize === 'sm' ? 'selected' : ''}>Small</option><option value="md" ${settings.textSize === 'md' ? 'selected' : ''}>Medium</option><option value="lg" ${settings.textSize === 'lg' ? 'selected' : ''}>Large</option></select></div></div>
        <div class="dd-card"><div class="dd-card-head"><h3>Demo tools</h3></div><p class="dd-meta" style="margin-bottom:.7rem">Preview how the interface behaves when something goes wrong.</p>
          <div class="dd-row"><button class="dd-btn ghost sm" data-act="simError">Show error state on next page</button><button class="dd-btn ghost sm" data-act="resetSettings">Reset preferences</button></div></div>
        <div class="dd-card"><div class="dd-card-head"><h3>Logout</h3></div><p class="dd-meta" style="margin-bottom:.7rem">Sign out of your doctor account.</p><button class="dd-btn danger-ghost" data-act="logout">${ic('log-out')}Logout</button></div>
      </div>`;
  }

  /* =========================================================
     PAGE REGISTRY
     ========================================================= */
  const PAGES = {
    dashboard: { render: pageDashboard },
    emergency: { render: pageEmergency, results: emgResults },
    patients: { render: pagePatients, results: patResults },
    appointments: { render: pageAppointments, results: aptResults },
    records: { render: pageRecords, results: recResults },
    prescriptions: { render: pagePrescriptions, results: rxResults },
    availability: { render: pageAvailability },
    notifications: { render: pageNotifications, results: notifResults },
    profile: { render: pageProfile },
    settings: { render: pageSettings }
  };

  /* =========================================================
     ACTIONS
     ========================================================= */
  function openNotification(id) {
    const n = notificationItems().find(x => x.id === id); if (!n) return;
    if (n.type === 'liveCase') liveNotificationReads.add(n.ref);
    else n.read = true;
    closeDropdowns();
    if (n.type === 'liveCase') { openLiveCase(n.ref); }
    else if (n.type === 'case' && caseById(n.ref)) { openModal(caseModal(n.ref)); }
    else if (n.type === 'appointment' && apptById(n.ref)) { openModal(apptModal(n.ref)); }
    else if (n.type === 'record' && recById(n.ref)) { openModal(recordModal(n.ref)); }
    else if (n.type === 'reminder' && P(n.ref)) { openModal(patientModal(n.ref)); }
    else if (n.type === 'duty') { navigate('availability'); return; }
    renderPage(); updateChrome();
  }

  const ACT = {
    nav: d => navigate(d.page),
    back: () => {
      if (modalStack.length) { closeModal(); return; }
      const previousPage = pageHistory.pop();
      if (previousPage) navigate(previousPage, { fromBack: true });
      else if (state.page !== 'dashboard') navigate('dashboard', { fromBack: true });
      else window.history.back();
    },
    chooseDoctorPhoto: () => $('#doctorPhotoInput').click(),
    retry: d => navigate(d.page),
    refreshEmergencyCases: () => { liveCasesLoading = true; if (state.page === 'emergency' || state.page === 'dashboard') renderPage(); void refreshLiveEmergencyCases(); },
    openNav: () => $('#ddApp').classList.add('nav-open'),
    closeNav: () => $('#ddApp').classList.remove('nav-open'),
    closeModal: () => closeModal(),
    confirmYes: () => { const def = modalStack[modalStack.length - 1]; const fn = def && def.onConfirm; closeModal(); if (fn) fn(); },
    toggleDD: (d) => {
      const el = $('#' + d.dd); const willOpen = el.hidden;
      closeDropdowns(); $('#ddSearchResults').hidden = true;
      if (willOpen) { if (d.dd === 'ddNotifDD') paintNotifDD(); else paintProfileDD(); el.hidden = false; icons(); }
    },
    logout: () => { closeDropdowns(); confirmModal({ title: 'Log out?', message: 'You will be signed out of your doctor account.', confirmLabel: 'Logout', danger: true, onConfirm: logoutDoctor }); },
    setFilter: d => { ui[d.grp][d.key] = d.val; renderPage(); },
    aptView: d => { ui.apt.view = d.view; renderPage(); },
    clearEmg: () => { ui.emg = { q: '', sev: '', status: '', hospital: '', dept: '' }; renderPage(); },
    clearPat: () => { ui.pat = { q: '', f: 'all' }; renderPage(); },
    clearRec: () => { ui.rec = { q: '', dept: '', type: '', year: '' }; renderPage(); },

    viewCase: d => openModal(caseModal(d.id)),
    openLiveCase: d => openLiveCase(d.id),
    retryLiveCase: d => { const detail = liveCaseDetails.get(d.id); if (detail) detail.loading = false; void loadLiveCase(d.id); },
    retryLiveHistory: d => { void retryLiveHistory(d.id); },
    confirmLiveEmergency: d => confirmLiveEmergency(d.id),
    completeLiveEmergency: d => completeLiveEmergency(d.id),
    setCaseStatus: d => { const c = caseById(d.id); c.status = +d.i; repaint(); toast(`Status set to "${STATUS[c.status]}" (demo only — not saved).`, 'success'); },
    advanceCase: d => { const c = caseById(d.id); if (c.status < 6) { c.status++; repaint(); toast(`Status advanced to "${STATUS[c.status]}" (demo only — not saved).`, 'success'); } },
    viewPatient: d => { const def = patientModal(d.id); if (modalStack.length && modalStack[modalStack.length - 1].isPatient) closeModal(); def.isPatient = true; openModal(def); },
    patTab: d => { const def = modalStack[modalStack.length - 1]; def.tab = d.tab; paintModal(); },

    viewAppt: d => openModal(apptModal(d.id)),
    startConsult: d => { const a = apptById(d.id); a.status = 'In Consultation'; if (modalStack.length && modalStack[modalStack.length - 1].isAppt) closeModal(); repaint(); const def = consultModal(d.id); openModal(def); toast('Consultation started (demo).', 'success'); },
    completeConsult: d => { const a = apptById(d.id), p = P(a.patientId); const n = ($('#consultNote') || {}).value || ''; if (n.trim()) { p.notes.unshift(n.trim() + ' (demo note)'); } a.status = 'Completed'; p.lastVisit = TODAY; closeAllModals(); renderPage(); toast('Consultation completed. Notes kept in this tab only.', 'success'); },
    markDone: d => { const a = apptById(d.id); a.status = 'Completed'; P(a.patientId).lastVisit = a.date <= TODAY ? a.date : TODAY; repaint(); toast('Appointment marked completed (demo).', 'success'); },
    cancelAppt: d => confirmModal({ title: 'Cancel appointment?', message: `Cancel ${d.id}? This only changes the demo interface.`, confirmLabel: 'Yes, cancel it', danger: true, onConfirm: () => { apptById(d.id).status = 'Cancelled'; repaint(); toast('Appointment cancelled (demo only).', 'warn'); } }),
    reschedule: d => openModal(rescheduleModal(d.id)),
    doReschedule: d => {
      const dt = $('#rsDate'), tm = $('#rsTime'); let ok = true;
      if (!dt.value) { setErr(dt, 'Pick a date.'); ok = false; } else if (dt.value < TODAY) { setErr(dt, 'Date cannot be in the past.'); ok = false; } else setErr(dt, '');
      if (!tm.value) { setErr(tm, 'Pick a time.'); ok = false; } else setErr(tm, '');
      if (!ok) return;
      const a = apptById(d.id); a.date = dt.value; a.time = tm.value; a.status = 'Scheduled';
      closeModal(); repaint(); toast(`Appointment moved to ${fmtDate(a.date)}, ${fmtTime(a.time)} (demo).`, 'success');
    },

    viewRecord: d => openModal(recordModal(d.id)),
    previewRecord: d => openModal(docPreviewModal(d.id)),
    markReviewed: d => { recById(d.id).reviewed = true; repaint(); toast('Record marked as reviewed (demo).', 'success'); },

    newRx: () => startRx(''),
    newRxNav: () => navigate('prescriptions', { after: () => startRx('') }),
    newRxFor: d => startRx(d.id),
    editRx: d => startRx('', rxById(d.id)),
    viewRx: d => { const r = rxById(d.id); openModal(rxPreviewModal(JSON.parse(JSON.stringify(r)), r.id, false)); },
    addMed: () => { readRxForm(); rxDraft.meds.push(blankMed()); paintModal(); },
    removeMed: d => { readRxForm(); if (rxDraft.meds.length > 1) { rxDraft.meds.splice(+d.i, 1); rxErr = {}; paintModal(); } },
    rxCancel: () => { rxDraft = null; rxEditing = null; rxErr = {}; closeAllModals(); },
    rxDraftSave: () => { readRxForm(); rxErr = validateRx(rxDraft, false); if (Object.keys(rxErr).length) { paintModal(); toast('Select a patient to save a draft.', 'error'); return; } saveRx('Draft'); },
    rxPreview: () => { readRxForm(); rxErr = validateRx(rxDraft, false); if (Object.keys(rxErr).length) { paintModal(); toast('Select a patient to preview.', 'error'); return; } paintModal(); openModal(rxPreviewModal(JSON.parse(JSON.stringify(rxDraft)), rxEditing, true)); },
    rxSubmit: () => { readRxForm(); rxErr = validateRx(rxDraft, true); if (Object.keys(rxErr).length) { paintModal(); toast('Please fix the highlighted fields.', 'error'); return; } saveRx('Submitted'); },
    rxSubmitPreview: () => { rxErr = validateRx(rxDraft, true); if (Object.keys(rxErr).length) { closeModal(); toast('Please fix the highlighted fields.', 'error'); return; } saveRx('Submitted'); },

    setDuty: d => { DOCTOR.status = d.s; repaint(); toast(`Duty status set to ${d.s} (demo only).`, 'success'); },
    toggleDay: d => { const i = tmpAvail.days.indexOf(d.d); if (i >= 0) tmpAvail.days.splice(i, 1); else tmpAvail.days.push(d.d); tmpAvail.days.sort((a, b) => DAYN.indexOf(a) - DAYN.indexOf(b)); renderPage(); },
    saveAvail: () => {
      if (!tmpAvail.days.length) { toast('Select at least one working day.', 'error'); return; }
      if (tmpAvail.end <= tmpAvail.start) { setErr($('#avEnd'), 'End time must be after start time.'); toast('Duty end must be after duty start.', 'error'); return; }
      DOCTOR.days = tmpAvail.days.slice(); DOCTOR.workStart = tmpAvail.start; DOCTOR.workEnd = tmpAvail.end; DOCTOR.emergency = tmpAvail.emergency;
      renderPage(); toast('Availability updated in the demo interface only.', 'success');
    },
    resetAvail: () => { tmpAvail = { days: DOCTOR.days.slice(), start: DOCTOR.workStart, end: DOCTOR.workEnd, emergency: DOCTOR.emergency }; renderPage(); },

    markRead: d => {
      const n = notificationItems().find(item => item.id === d.id);
      if (!n) return;
      if (n.type === 'liveCase') liveNotificationReads.add(n.ref);
      else n.read = true;
      renderPage();
    },
    markAllRead: () => {
      NOTIFS.forEach(n => n.read = true);
      liveEmergencyCases.forEach(c => liveNotificationReads.add(c.caseId));
      renderPage();
      toast('All notifications marked as read.', 'success');
    },
    openNotif: d => openNotification(d.id),

    editProfile: () => openModal(profileModal()),
    saveProfile: () => {
      const g = id => $('#' + id); let ok = true;
      const chk = (id, bad, msg) => { if (bad) { setErr(g(id), msg); ok = false; } else setErr(g(id), ''); };
      chk('pfName', !g('pfName').value.trim(), 'Name is required.');
      chk('pfPhone', !/^[+\d][\d\s-]{7,}$/.test(g('pfPhone').value.trim()), 'Enter a valid phone number.');
      const exp = Number(g('pfExp').value);
      chk('pfExp', g('pfExp').value === '' || exp < 0 || exp > 60, 'Enter 0–60 years.');
      chk('pfQual', !g('pfQual').value.trim(), 'Qualifications are required.');
      chk('pfEnd', !g('pfStart').value || !g('pfEnd').value || g('pfEnd').value <= g('pfStart').value, 'End time must be after start time.');
      if (!ok) return;
      Object.assign(DOCTOR, { name: g('pfName').value.trim(), phone: g('pfPhone').value.trim(), experience: exp, qualifications: g('pfQual').value.trim(), workStart: g('pfStart').value, workEnd: g('pfEnd').value });
      closeModal(); repaint(); toast('Profile updated in the demo interface only.', 'success');
    },

    simError: () => { state.simError = true; toast('The next page you open will show the error state.', 'warn'); },
    resetSettings: () => { Object.assign(settings, { emgAlerts: true, apptReminders: true, recordUpdates: true, emailDigest: false, lang: 'English', time24: false, showPhone: false, showExperience: true, compact: false, textSize: 'md', reduceMotion: false }); saveSettings(); applySettings(); renderPage(); toast('Preferences reset.', 'success'); },

    searchGo: d => {
      $('#ddSearchResults').hidden = true; $('#ddSearch').value = '';
      if (d.kind === 'patient') openModal(patientModal(d.id));
      else if (d.kind === 'case') openModal(caseModal(d.id));
      else openModal(apptModal(d.id));
    }
  };
  // mark appointment modals so "Start Consultation" can swap them out cleanly
  const _apptModal = apptModal;
  apptModal = function (id) { const d = _apptModal(id); d.isAppt = true; return d; };

  /* =========================================================
     GLOBAL SEARCH
     ========================================================= */
  function runSearch(q) {
    const box = $('#ddSearchResults');
    q = q.trim().toLowerCase();
    if (q.length < 2) { box.hidden = true; return; }
    const pats = PATIENTS.filter(p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.condition.toLowerCase().includes(q)).slice(0, 4);
    const cs = CASES.filter(c => c.id.toLowerCase().includes(q) || P(c.patientId).name.toLowerCase().includes(q) || c.symptom.toLowerCase().includes(q)).slice(0, 4);
    const as = APPTS.filter(a => a.id.toLowerCase().includes(q) || P(a.patientId).name.toLowerCase().includes(q) || a.reason.toLowerCase().includes(q)).slice(0, 4);
    let h = '';
    if (pats.length) h += `<div class="dd-sr-group">Patients</div>` + pats.map(p => `<button class="dd-dd-item" data-act="searchGo" data-kind="patient" data-id="${p.id}">${ic('user-round')}<span>${e(p.name)}<span class="sub">${e(p.id)} · ${e(p.condition)}</span></span></button>`).join('');
    if (cs.length) h += `<div class="dd-sr-group">Emergency cases</div>` + cs.map(c => `<button class="dd-dd-item" data-act="searchGo" data-kind="case" data-id="${c.id}">${ic('siren')}<span>${e(c.id)}<span class="sub">${e(P(c.patientId).name)} · ${e(c.symptom)}</span></span></button>`).join('');
    if (as.length) h += `<div class="dd-sr-group">Appointments</div>` + as.map(a => `<button class="dd-dd-item" data-act="searchGo" data-kind="appt" data-id="${a.id}">${ic('calendar-days')}<span>${e(a.id)}<span class="sub">${e(P(a.patientId).name)} · ${fmtDate(a.date)}</span></span></button>`).join('');
    box.innerHTML = h || `<div class="dd-empty" style="padding:1rem"><b>No results</b><p>Nothing matches "${e(q)}".</p></div>`;
    box.hidden = false; icons();
  }

  /* =========================================================
     EVENTS (delegated)
     ========================================================= */
  document.addEventListener('click', ev => {
    const t = ev.target.closest('[data-act]');
    if (t) {
      const fn = ACT[t.dataset.act];
      if (fn) { if (t.tagName === 'A') ev.preventDefault(); fn(t.dataset, t, ev); }
      if (!['toggleDD'].includes(t.dataset.act)) { /* keep dropdowns state managed per action */ }
      if (['nav', 'openNotif', 'logout', 'searchGo'].includes(t.dataset.act)) closeDropdowns();
      return;
    }
    if (!ev.target.closest('.dd-dd-wrap') && !ev.target.closest('.dd-search-wrap')) closeDropdowns();
  });

  function handleField(ev) {
    const t = ev.target;
    if (t.dataset.filter) {
      const [g, k] = t.dataset.filter.split('.');
      ui[g][k] = t.value; refreshResults(); return;
    }
    if (t.dataset.set) {
      const k = t.dataset.set;
      settings[k] = t.type === 'checkbox' ? t.checked : t.value;
      saveSettings(); applySettings();
      if (k === 'time24') renderPage();
      toast('Preference updated (stored in this browser only).', 'success'); return;
    }
    if (t.dataset.avail && tmpAvail) {
      const k = t.dataset.avail;
      tmpAvail[k] = t.type === 'checkbox' ? t.checked : t.value;
      if (ev.type === 'change') { const was = document.activeElement; renderPage(); void was; }
    }
  }
  document.addEventListener('input', ev => { if (ev.target.dataset.filter && ev.target.tagName === 'INPUT') handleField(ev); });
  document.addEventListener('change', ev => {
    if (ev.target.id === 'doctorPhotoInput') {
      void uploadDoctorPhoto(ev.target);
      return;
    }
    handleField(ev);
  });
  $('#ddSearch').addEventListener('input', ev => runSearch(ev.target.value));
  $('#ddSearch').addEventListener('focus', ev => { if (ev.target.value.trim().length >= 2) runSearch(ev.target.value); });
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    if (modalStack.length) { closeModal(); return; }
    closeDropdowns(); $('#ddApp').classList.remove('nav-open');
  });
  window.addEventListener('hashchange', () => { const p = location.hash.slice(1); if (PAGES[p] && p !== state.page) navigate(p); });

  /* =========================================================
     INIT
     ========================================================= */
  applySettings();
  const startPage = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  navigate(startPage);
  void refreshLiveEmergencyCases();
  window.setInterval(() => { void refreshLiveEmergencyCases(); }, 5000);
})();