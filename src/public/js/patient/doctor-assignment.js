/* ============================================================
   JanSeva — Doctor Assignment
   ============================================================
   Load on BOTH dashboards, AFTER emergency-api.js and BEFORE
   hospital-emergency-cases.js (hospital page).

   Hospital page : window.JanSevaDoctorAssign.open(caseData, { onAssigned })
   Patient page  : auto-renders an "Assigned Doctor" card once the
                   patient's active case has a confirmed assignment.

   ============================================================ */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
const icons = () => { try { lucide.createIcons(); } catch (e) {} };
const initialsOf = n => String(n || '').replace(/^dr\.?\s*/i, '').trim().split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase() || 'DR';
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function toast(msg, isErr) {
  const n = document.createElement('div');
  n.setAttribute('role', 'status'); n.textContent = msg;
  n.style.cssText = `position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:${isErr ? '#B42318' : '#263B3A'};color:#fff;padding:.75rem 1.1rem;border-radius:999px;font-size:.85rem;z-index:999;box-shadow:0 10px 25px -10px rgba(0,0,0,.4);max-width:calc(100vw - 2rem);text-align:center`;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 4000);
}

/* ============================================================
   DATA LAYER
   ============================================================ */
const assignmentCache = new Map();
const HOSPITAL_TOKEN_KEY = 'janseva_hospital_token';

async function assignmentRequest(path, options) {
  const token = sessionStorage.getItem(HOSPITAL_TOKEN_KEY);
  const response = await fetch(`/janseva/hospital/feature${path}`, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options && options.headers),
    },
  });
  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error('The server returned an unreadable response.');
  }
  if (!response.ok || result.success === false) {
    throw new Error(result.message || 'The doctor assignment request could not be completed.');
  }
  return result;
}

function normalizeAssignment(record) {
  if (!record) return null;
  const d = record.doctor || record.doctorDetails || {};
  return {
    caseId: record.caseId,
    status: record.status || 'Doctor Assigned',
    date: record.date || record.assignmentDate || '',
    assignedAt: record.assignedAt || record.createdAt || '',
    confirmedAt: record.confirmedAt || record.acceptedAt || null,
    doctor: {
      id: d.id || record.doctorId || d._id || '',
      name: d.name || d.fullName || '',
      spec: d.spec || d.specialization || '',
      dept: d.dept || d.department || '',
      unit: d.unit || '',
      photo: d.photo || d.profileImage || null,
    },
  };
}

async function fetchDoctors() {
  const result = await assignmentRequest('/filterDoctor', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return (result.doctors || []).map(d => ({
    id: String(d._id),
    name: d.fullName,
    spec: d.specialization,
    dept: d.department,
    qualification: Array.isArray(d.qualification) ? d.qualification.join(', ') : d.qualification,
    exp: d.experienceYears,
    unit: '',
    status: d.status === 'On Leave' ? 'On Leave' : 'Available',
    days: DAY_NAMES.map(day => d.availability?.some(slot => slot.day === day) ? 1 : 0),
    start: d.availability?.[0]?.startTime || '',
    end: d.availability?.[0]?.endTime || '',
    photo: d.profileImage || null,
  }));
}

async function assignDoctor(caseData, doctor, date) {
  const result = await assignmentRequest(
    `/assignDoctor/${encodeURIComponent(caseData.caseId)}/${encodeURIComponent(doctor.id)}`,
    { method: 'POST', body: JSON.stringify({ date }) }
  );
  const record = normalizeAssignment(result.assignment);
  assignmentCache.set(caseData.caseId, record);
  return { record, case: result.case };
}

function getAssignment(caseId) { return assignmentCache.get(caseId) || null; }

/* ============================================================
   Avatar + eligibility helpers
   ============================================================ */
function avatar(d, size) {
  const s = size || 52;
  if (d.photo) return `<img src="${esc(d.photo)}" alt="${esc(d.name)} photo" class="rounded-full object-cover shrink-0" style="width:${s}px;height:${s}px">`;
  return `<div class="rounded-full bg-t1/10 text-t1 grid place-items-center font-extrabold shrink-0" style="width:${s}px;height:${s}px;font-size:${Math.round(s / 3)}px">${esc(initialsOf(d.name))}</div>`;
}
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
function dayIndex(iso) { const d = new Date(iso + 'T00:00:00'); return (d.getDay() + 6) % 7; } // Mon=0

function eligibility(d, iso) {
  if (d.status === 'On Leave') return { ok: false, reason: 'On leave' };
  if (!d.days[dayIndex(iso)]) return { ok: false, reason: `Not on duty ${DAY_NAMES[dayIndex(iso)]}` };
  return { ok: true, reason: '' };
}
const STATUS_BADGE = { 'On Duty': 'bg-t1/15 text-t1', 'Available': 'bg-ok/15 text-ok', 'On Leave': 'bg-warn/20 text-warn' };

/* ============================================================
   HOSPITAL SIDE — doctor selection modal
   ============================================================ */
let S = null; // modal state

function ensureModal() {
  if ($('doctorModal')) return;
  const el = document.createElement('div');
  el.id = 'doctorModal';
  el.className = 'hidden fixed inset-0 z-[60] bg-ink/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto';
  el.innerHTML = `<div class="w-full max-w-3xl min-w-0 mx-auto my-4 sm:my-8 bg-white rounded-3xl border border-line p-5 sm:p-7 relative" id="doctorModalBody"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => { if (e.target.id === 'doctorModal') closeSelector(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !el.classList.contains('hidden')) { e.stopImmediatePropagation(); closeSelector(); }
  }, true);
}
function closeSelector() {
  const m = $('doctorModal'); if (!m || m.classList.contains('hidden')) return;
  m.classList.add('hidden'); S = null;
}

async function open(caseData, opts) {
  ensureModal();
  if (caseData.assignment) assignmentCache.set(caseData.caseId, normalizeAssignment(caseData.assignment));
  S = {
    c: caseData, onAssigned: opts && opts.onAssigned,
    doctors: [], loading: true, error: '', date: todayISO(),
    q: '', dept: 'required', spec: 'all', avail: 'all',
    selectedId: null, submitting: false,
  };
  $('doctorModal').classList.remove('hidden');
  render();
  try {
    S.doctors = await fetchDoctors();
  } catch (err) {
    S.error = err.message || 'Could not load doctors.';
  }
  if (!S) return;
  S.loading = false;
  render();
}

function visibleDoctors() {
  const reqDept = norm(S.c.requiredDepartment);
  return S.doctors.filter(d => {
    if (S.dept === 'required' && reqDept && norm(d.dept) !== reqDept) return false;
    if (S.dept !== 'required' && S.dept !== 'all' && norm(d.dept) !== S.dept) return false;
    if (S.spec !== 'all' && norm(d.spec) !== S.spec) return false;
    if (S.avail === 'available' && !eligibility(d, S.date).ok) return false;
    if (S.q && !norm(d.name + ' ' + d.spec + ' ' + d.dept).includes(norm(S.q))) return false;
    return true;
  });
}

function doctorCard(d) {
  const el = eligibility(d, S.date);
  const sel = S.selectedId === d.id;
  const reqDept = norm(S.c.requiredDepartment);
  const mismatch = reqDept && norm(d.dept) !== reqDept;
  return `
  <article class="rounded-2xl border ${sel ? 'border-t1 bg-t1/5' : 'border-line bg-card'} p-4 ${el.ok ? '' : 'opacity-70'}" data-doc="${esc(d.id)}">
    <div class="flex items-start gap-3">
      ${avatar(d, 52)}
      <div class="min-w-0 flex-1">
        <p class="font-extrabold leading-tight">${esc(d.name)}</p>
        <p class="text-xs text-t1 font-semibold">${esc(d.spec)}</p>
        <p class="text-xs text-ink2">${esc(d.dept)}${d.unit ? ' · ' + esc(d.unit) : ''}</p>
      </div>
      <span class="text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${STATUS_BADGE[d.status] || 'bg-soft text-ink2'}">${esc(d.status)}</span>
    </div>
    <dl class="mt-3 grid gap-1 text-xs">
      <div class="flex justify-between gap-3"><dt class="text-ink2">Qualification</dt><dd class="font-semibold text-right">${esc(d.qualification || 'Not provided')}</dd></div>
      <div class="flex justify-between gap-3"><dt class="text-ink2">Experience</dt><dd class="font-semibold">${d.exp != null ? esc(d.exp) + ' years' : 'Not provided'}</dd></div>
      <div class="flex justify-between gap-3"><dt class="text-ink2">Duty timing</dt><dd class="font-semibold">${d.start && d.end ? esc(d.start) + ' – ' + esc(d.end) : 'Not provided'}</dd></div>
      <div class="flex justify-between gap-3"><dt class="text-ink2">On ${esc(DAY_NAMES[dayIndex(S.date)])}</dt><dd class="font-bold ${el.ok ? 'text-ok' : 'text-emerg'}">${el.ok ? 'Available' : esc(el.reason)}</dd></div>
    </dl>
    ${mismatch ? '<p class="text-[11px] text-warn font-semibold mt-2">Different department from the one required</p>' : ''}
    <button type="button" data-select="${esc(d.id)}" class="btn mt-3 w-full rounded-full py-2 text-sm font-semibold ${!el.ok ? 'border border-line text-ink2 cursor-not-allowed' : sel ? 'bg-t2 text-white' : 'bg-t1 text-white'}" ${el.ok ? '' : 'disabled'}>${!el.ok ? 'Unavailable' : sel ? 'Selected ✓' : 'Select Doctor'}</button>
  </article>`;
}

function render() {
  if (!S) return;
  const c = S.c;
  const depts = [...new Map(S.doctors.map(d => [norm(d.dept), d.dept])).entries()];
  const specs = [...new Map(S.doctors.map(d => [norm(d.spec), d.spec])).entries()];
  const list = S.loading ? [] : visibleDoctors();
  const chosen = S.doctors.find(d => d.id === S.selectedId);
  const F = 'block w-full min-w-0 max-w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:outline-none focus:border-t1';

  $('doctorModalBody').innerHTML = `
  <button type="button" data-dm-close aria-label="Close" class="absolute top-5 right-5 text-ink2"><i data-lucide="x"></i></button>
  <button type="button" data-dm-close class="text-xs text-t1 font-semibold flex items-center gap-1"><i data-lucide="arrow-left" style="width:14px"></i>Back to case details</button>
  <h2 class="text-xl font-extrabold mt-3">Assign Doctor</h2>

  <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl bg-soft border border-line p-4 text-xs">
    <div class="min-w-0"><p class="text-ink2">Case ID</p><p class="font-bold break-all">${esc(c.caseId)}</p></div>
    <div class="min-w-0"><p class="text-ink2">Patient</p><p class="font-bold break-words">${esc(c.patientName)}</p></div>
    <div class="min-w-0"><p class="text-ink2">Required department</p><p class="font-bold break-words">${esc(c.requiredDepartment || 'Not specified')}</p></div>
    <div class="min-w-0"><p class="text-ink2">Required specialist</p><p class="font-bold break-words">${esc(c.requiredSpecialization || 'Not specified')}</p></div>
  </div>

  <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
    <input id="dmSearch" type="text" value="${esc(S.q)}" placeholder="Search doctor name…" class="${F} sm:col-span-2">
    <select id="dmDept" class="${F}">
      <option value="required" ${S.dept === 'required' ? 'selected' : ''}>Required department${c.requiredDepartment ? ' (' + esc(c.requiredDepartment) + ')' : ''}</option>
      <option value="all" ${S.dept === 'all' ? 'selected' : ''}>All departments</option>
      ${depts.map(([k, v]) => `<option value="${esc(k)}" ${S.dept === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
    </select>
    <select id="dmSpec" class="${F}">
      <option value="all">All specializations</option>
      ${specs.map(([k, v]) => `<option value="${esc(k)}" ${S.spec === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
    </select>
    <input id="dmDate" type="date" value="${esc(S.date)}" min="${todayISO()}" class="${F}" aria-label="Assignment date">
    <select id="dmAvail" class="${F}">
      <option value="all" ${S.avail === 'all' ? 'selected' : ''}>Show all availability</option>
      <option value="available" ${S.avail === 'available' ? 'selected' : ''}>Available on selected date only</option>
    </select>
  </div>

  <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0" id="dmList" aria-live="polite">
    ${S.loading ? '<p class="col-span-full text-center text-sm text-ink2 py-10">Loading doctors…</p>'
      : S.error ? `<p class="col-span-full text-center text-sm text-emerg py-10">${esc(S.error)}</p>`
      : list.length ? list.map(doctorCard).join('')
      : '<p class="col-span-full text-center text-sm text-ink2 py-10">No doctors match these filters. Try “All departments”.</p>'}
  </div>

  ${chosen ? `
  <div class="mt-5 rounded-2xl border border-t1 bg-t1/5 p-4">
    <p class="font-extrabold text-sm">Confirm Assignment</p>
    <div class="mt-3 flex items-center gap-3">${avatar(chosen, 44)}
      <div class="text-sm min-w-0"><p class="font-bold">${esc(chosen.name)}</p><p class="text-xs text-ink2">${esc(chosen.spec)} · ${esc(chosen.dept)}</p></div>
    </div>
    <p class="text-xs text-ink2 mt-3">Case <span class="font-semibold text-ink break-all">${esc(c.caseId)}</span> · ${esc(c.patientName)} · ${esc(S.date)}</p>
    <div class="mt-3 flex flex-wrap gap-3">
      <button type="button" data-dm-confirm class="btn rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold" ${S.submitting ? 'disabled' : ''}>${S.submitting ? 'Assigning…' : 'Confirm Assignment'}</button>
      <button type="button" data-dm-cancel class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold" ${S.submitting ? 'disabled' : ''}>Cancel</button>
    </div>
    <p id="dmError" class="text-xs text-emerg mt-2" role="alert"></p>
  </div>` : ''}`;

  const body = $('doctorModalBody');
  body.querySelectorAll('[data-dm-close]').forEach(b => b.addEventListener('click', closeSelector));
  body.querySelectorAll('[data-select]:not([disabled])').forEach(b => b.addEventListener('click', () => {
    if (S.submitting) return;
    S.selectedId = b.dataset.select; render();
    $('doctorModalBody').querySelector('[data-dm-confirm]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));
  const bind = (id, key, ev) => { const el = $(id); if (el) el.addEventListener(ev, () => { S[key] = el.value; if (key === 'date' || key === 'avail') validateSelection(); render(); if (key === 'q') { const i = $('dmSearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); };
  bind('dmSearch', 'q', 'input'); bind('dmDept', 'dept', 'change'); bind('dmSpec', 'spec', 'change');
  bind('dmDate', 'date', 'change'); bind('dmAvail', 'avail', 'change');
  body.querySelector('[data-dm-cancel]')?.addEventListener('click', () => { S.selectedId = null; render(); });
  body.querySelector('[data-dm-confirm]')?.addEventListener('click', confirmAssignment);
  icons();
}

function validateSelection() { // date change can make the chosen doctor ineligible
  const d = S.doctors.find(x => x.id === S.selectedId);
  if (d && !eligibility(d, S.date).ok) S.selectedId = null;
}

async function confirmAssignment() {
  if (!S || S.submitting) return;
  const doctor = S.doctors.find(d => d.id === S.selectedId);
  if (!doctor || !eligibility(doctor, S.date).ok) return;
  const { c, date } = S;
  S.submitting = true; render();
  let result;
  try {
    result = await assignDoctor(c, doctor, date);
  } catch (err) {
    if (!S) return;
    S.submitting = false; render();
    const e = $('dmError'); if (e) e.textContent = err.message || 'Could not assign the doctor.';
    toast(err.message || 'Could not assign the doctor.', true);
    return;
  }
  const record = result.record;
  const updated = {
    ...c,
    ...result.case,
    statusHistory: result.case.statusHistory,
    assignment: record,
  };
  const cb = S.onAssigned;
  closeSelector();
  toast(`${doctor.name} assigned to case ${c.caseId}.`);
  if (cb) cb(updated, record);
}

/* ============================================================
   PATIENT SIDE — "Assigned Doctor" card on the existing dashboard
   ============================================================ */
let lastCardKey = '';
async function renderPatientCard() {
  const dash = $('view-dashboard');
  if (!dash || !window.EmergencyAPI?.getActiveCaseForPatient) return;
  let active;
  try { active = await window.EmergencyAPI.getActiveCaseForPatient(); } catch (e) { return; }
  const rec = active ? normalizeAssignment(active.assignment) || getAssignment(active.caseId) : null;
  let host = $('assignedDoctorCard');
  if (!rec) { host?.remove(); lastCardKey = ''; return; }

  const key = rec.caseId + rec.doctor.id + (active.selectedHospitalName || '') +
    (active.status || '') + (rec.status || '');
  if (host && key === lastCardKey) return;
  lastCardKey = key;
  if (!host) {
    host = document.createElement('div');
    host.id = 'assignedDoctorCard';
    host.className = 'reveal in card rounded-3xl bg-card border border-line p-6';
    const anchor = $('emgStatusCard');
    if (anchor) anchor.after(host); else dash.insertBefore(host, dash.children[1] || null);
  }
  const d = rec.doctor;
  host.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-2">
      <h3 class="font-extrabold flex items-center gap-2"><i data-lucide="user-round-check" class="text-t1" style="width:17px"></i>Assigned Doctor</h3>
      <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-ok/15 text-ok">${esc(rec.status === 'Accepted' ? 'Doctor Confirmed' : rec.status)}</span>
    </div>
    <div class="mt-4 flex items-center gap-4">
      ${avatar(d, 64)}
      <div class="min-w-0">
        <p class="font-extrabold text-lg leading-tight">${esc(d.name)}</p>
        <p class="text-sm text-t1 font-semibold">${esc(d.spec)}</p>
        <p class="text-xs text-ink2 mt-0.5">${esc(d.dept)}${active.selectedHospitalName || rec.hospitalName ? ' · ' + esc(active.selectedHospitalName || rec.hospitalName) : ''}</p>
        <p class="text-xs text-ink2 mt-0.5">Case ${esc(rec.caseId)}</p>
      </div>
    </div>`;
  icons();
}
if ($('view-dashboard') && window.EmergencyAPI) {
  window.addEventListener('load', renderPatientCard);
  window.addEventListener('janseva:cases-changed', renderPatientCard);
  window.addEventListener('storage', renderPatientCard);
  setInterval(renderPatientCard, 4000);
}

/* ---------------- public API ---------------- */
window.JanSevaDoctorAssign = { open, getAssignment, normalizeAssignment, avatar };
})();