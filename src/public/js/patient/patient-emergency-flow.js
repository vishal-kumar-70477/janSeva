/* ============================================================
   JanSeva — Patient Emergency Flow (hospital matching + selection)
   ============================================================
   Load AFTER patientDash.js AND emergency-api.js.

   Does NOT touch the existing Step 1 form (what happened, single-
   select symptoms, onset, condition, file upload) — that markup and
   its validation stay exactly as already built. This file:
     1. Overrides window.submitEmg so "Continue →" goes to hospital
        matching instead of posting straight to createEmergency.
     2. Injects Step 2 (hospital list), Step 3 (confirm), Step 4
        (sent) screens into #emgModal.
     3. Adds a "Current Emergency" status card to the dashboard once
        a case exists, polling EmergencyAPI for status changes.

   EmergencyAPI requests are persisted by the JanSeva backend.
   ============================================================ */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icons = () => { try { lucide.createIcons(); } catch (e) {} };

/* ---------------- step-1 data captured before we hand off to matching ---------------- */
let draft = null; // { whatHappened, symptom, otherSymptom, onset, condition, reportFile }

/* ---------------- inject steps 2–4 markup into the existing modal ---------------- */
function ensureStepsMarkup() {
  if ($('emgStep2')) return;
  const modalCard = document.querySelector('#emgModal > div');
  const wrap = document.createElement('div');
  wrap.innerHTML = `
  <div id="emgStep2" class="hidden mt-5">
    <h2 class="text-lg font-extrabold">Finding the right hospital for you…</h2>
    <p id="emgStep2Sub" class="text-xs text-ink2 mt-1"></p>
    <div id="emgHospitalList" class="mt-4 grid gap-3 text-sm"></div>
    <div id="emgNoMatch" class="hidden mt-4 text-sm">
      <p class="text-emerg font-semibold" id="emgNoMatchMsg"></p>
      <button type="button" id="emgSearchNearby" class="btn mt-3 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">Search Nearby Districts</button>
    </div>
    <button type="button" data-back="1" class="text-xs text-ink2 font-semibold mt-4 underline">← Back</button>
  </div>

  <div id="emgStep3" class="hidden mt-5">
    <h2 class="text-lg font-extrabold">Selected Hospital</h2>
    <div id="emgSelectedCard" class="mt-3 rounded-2xl border border-t1 bg-t1/5 p-4 text-sm"></div>
    <div class="mt-5 rounded-2xl bg-soft border border-line p-4 text-sm grid gap-1.5">
      <p class="font-extrabold">Emergency Request Ready</p>
      <p><span class="text-ink2">Department:</span> <span id="emgConfirmDept" class="font-semibold"></span></p>
      <p><span class="text-ink2">Problem:</span> <span id="emgConfirmProblem" class="font-semibold"></span></p>
      <p><span class="text-ink2">Condition:</span> <span id="emgConfirmCondition" class="font-semibold"></span></p>
      <p><span class="text-ink2">Started:</span> <span id="emgConfirmOnset" class="font-semibold"></span></p>
      <p class="text-xs text-ink2 mt-1">Your emergency information will be securely sent to the selected hospital.</p>
    </div>
    <p id="emgSendError" class="hidden mt-3 text-sm font-semibold text-emerg" role="alert"></p>
    <div class="mt-4 flex flex-wrap gap-3">
      <button type="button" id="emgConfirmSend" class="btn rounded-full bg-emerg text-white px-6 py-3 font-bold flex-1">Confirm &amp; Send Emergency</button>
      <button type="button" data-back="2" class="rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold">Change Hospital</button>
    </div>
  </div>

  <div id="emgStep4" class="hidden mt-5 text-center">
    <div class="w-14 h-14 rounded-2xl bg-ok/15 text-ok grid place-items-center mx-auto"><i data-lucide="check-circle-2"></i></div>
    <h2 class="text-lg font-extrabold mt-3">Emergency request sent</h2>
    <p class="text-sm text-ink2 mt-1">Case ID <span id="emgCaseId" class="font-bold text-ink"></span> has been sent to <span id="emgSentHospital" class="font-bold text-ink"></span>.</p>
    <button type="button" id="emgCloseFinal" class="btn mt-5 w-full rounded-full bg-t1 text-white py-3 font-semibold">Done</button>
  </div>`;
  modalCard.appendChild(wrap);

  // wire static controls once
  modalCard.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => goToStep(Number(btn.dataset.back)));
  });
  $('emgSearchNearby').addEventListener('click', searchNearbyDistricts);
  $('emgConfirmSend').addEventListener('click', confirmAndSend);
  $('emgCloseFinal').addEventListener('click', () => { closeEmg(); resetFlow(); });
}

function goToStep(n) {
  ['emgStep1form', 'emgStep2', 'emgStep3', 'emgStep4'].forEach((id, i) => {
    const el = i === 0 ? document.querySelector('#emgModal form') : $(id);
    if (el) el.classList.toggle('hidden', i + 1 !== n);
  });
  icons();
}

function resetFlow() {
  draft = null; selectedHospital = null;
  const form = document.querySelector('#emgModal form');
  if (form) form.reset();
  goToStep(1);
}

/* ---------------- Step 1 → Step 2: hijack the existing submit handler ----------------
   NOTE ON LOAD ORDER: patientDash.js declares a global `function submitEmg(e){...}`,
   which (if that script is `defer`red and this one isn't) can execute AFTER this file
   and silently overwrite window.submitEmg again, undoing the override below. To make
   this immune to script-tag order entirely, we:
     1. wait for the `load` event (fires only after every deferred script has run), then
     2. strip the inline onsubmit="return submitEmg(event)" attribute off the form and
        attach our own listener directly — so even if window.submitEmg gets reassigned
        again later, our listener (not the inline attribute) is what actually runs.
   window.submitEmg is still reassigned too, purely so any other code that calls it by
   name gets the new behavior. */
async function handleStep1Submit(e) {
  e.preventDefault();
  const symptomErr = $('symptomErr'), otherErr = $('otherSymptomErr');
  symptomErr.classList.add('hidden'); otherErr.classList.add('hidden');

  const selected = document.querySelector('#symptomGrid input[name="emergencySymptom"]:checked');
  if (!selected) { symptomErr.classList.remove('hidden'); return false; }

  const symptom = selected.value;
  let otherSymptom = '';
  if (symptom === 'Other') {
    otherSymptom = $('otherSymptomInput').value.trim();
    if (!otherSymptom) { otherErr.classList.remove('hidden'); $('otherSymptomInput').focus(); return false; }
  }

  draft = {
    whatHappened: $('whatHappenedInput').value.trim(),
    symptom, otherSymptom,
    onset: $('onsetInput').value.trim(),
    condition: $('conditionInput').value,
    reportFile: $('emgFileInput').files[0] || null,
  };

  ensureStepsMarkup();
  goToStep(2);
  await runHospitalSearch();
  return false;
}

/* wires up handleStep1Submit regardless of script load order — see note above */
function attachStep1Handler() {
  const form = document.querySelector('#emgModal form');
  if (!form) return;
  form.id = form.id || 'emgStep1form';
  form.removeAttribute('onsubmit');          // kill the inline call to the (possibly stale) global submitEmg
  form.onsubmit = null;
  form.addEventListener('submit', handleStep1Submit);
  window.submitEmg = handleStep1Submit;       // compatibility shim for any other direct callers
}

function initPatientEmergencyFlow() {
  attachStep1Handler();
  ensureStepsMarkup();
}
if (document.readyState === 'complete') {
  initPatientEmergencyFlow();
} else {
  window.addEventListener('load', initPatientEmergencyFlow);
}

/* ---------------- Step 2: find + render hospitals ---------------- */
let currentMatch = null; // last findEmergencyHospitals() result
let selectedHospital = null;

function patientDistrict() {
  const p = window.JanSevaProfile?.getPatient?.() || {};
  return p.address?.district || p.address?.city || '';
}

async function runHospitalSearch() {
  const list = $('emgHospitalList');
  const sub = $('emgStep2Sub');
  $('emgNoMatch').classList.add('hidden');
  list.innerHTML = `<p class="text-ink2">Searching hospitals near you…</p>`;
  sub.textContent = '';

  const district = patientDistrict();
  let result;
  try {
    result = await window.EmergencyAPI.findEmergencyHospitals({
      symptom: draft.symptom, otherSymptom: draft.otherSymptom, district,
    });
  } catch (error) {
    list.innerHTML = '';
    $('emgNoMatch').classList.remove('hidden');
    $('emgNoMatchMsg').textContent = error.message || 'Could not search for emergency hospitals.';
    return;
  }
  currentMatch = result;
  sub.textContent = `Looking for: ${result.specialist}`;

  if (!result.hospitals.length) {
    list.innerHTML = '';
    $('emgNoMatch').classList.remove('hidden');
    $('emgNoMatchMsg').textContent = result.message || 'No suitable hospital was found in your district.';
    return;
  }
  renderHospitalCards(result.hospitals, result.message);
}

async function searchNearbyDistricts() {
  const list = $('emgHospitalList');
  $('emgNoMatch').classList.add('hidden');
  list.innerHTML = `<p class="text-ink2">Searching nearby districts…</p>`;
  let result;
  try {
    result = await window.EmergencyAPI.findEmergencyHospitalsAnyDistrict({
      symptom: draft.symptom, otherSymptom: draft.otherSymptom,
    });
  } catch (error) {
    list.innerHTML = '';
    $('emgNoMatch').classList.remove('hidden');
    $('emgNoMatchMsg').textContent = error.message || 'Could not search nearby districts.';
    return;
  }
  currentMatch = result;
  if (!result.hospitals.length) {
    list.innerHTML = '';
    $('emgNoMatch').classList.remove('hidden');
    $('emgNoMatchMsg').textContent = `No suitable hospital with a ${result.specialist} was found nearby.`;
    return;
  }
  renderHospitalCards(result.hospitals, '');
}

function renderHospitalCards(hospitals, noticeMsg) {
  const list = $('emgHospitalList');
  const notice = noticeMsg ? `<p class="text-xs text-warn font-semibold mb-1">${esc(noticeMsg)}</p>` : '';
  list.innerHTML = notice + hospitals.map(h => `
    <article class="hospital-card border border-line rounded-2xl p-4 cursor-pointer transition-colors" data-hid="${h.hospitalId}">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="font-extrabold">${esc(h.hospitalName)}</p>
          <p class="text-xs text-ink2 mt-0.5">${esc(h.location || h.district || 'Nearby')} · ${h.emergencyAvailable ? 'Emergency available' : 'No emergency service'}</p>
        </div>
        <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-soft text-ink2">Bed availability unconfirmed</span>
      </div>
      <div class="mt-2 text-xs grid gap-0.5">
        <p><span class="text-ink2">Required specialist:</span> <span class="font-semibold">${esc(h.specialist)}</span></p>
        <p class="text-ink2">The hospital will confirm its on-duty team after receiving your request.</p>
      </div>
      <button type="button" class="btn mt-3 w-full rounded-full ${h.emergencyAvailable ? 'bg-t1 text-white' : 'border border-line text-ink2'} py-2 text-sm font-semibold" ${h.emergencyAvailable ? '' : 'disabled'}>Select Hospital</button>
    </article>`).join('');

  list.querySelectorAll('.hospital-card button').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.hospital-card');
      selectedHospital = hospitals.find(h => h.hospitalId === card.dataset.hid);
      renderConfirmStep();
      goToStep(3);
    });
  });
}

/* ---------------- Step 3: confirm selected hospital ---------------- */
function renderConfirmStep() {
  const h = selectedHospital;
  $('emgSelectedCard').innerHTML = `
    <p class="font-extrabold flex items-center gap-1.5"><i data-lucide="check-circle-2" style="width:16px" class="text-t1"></i>${esc(h.hospitalName)}</p>
    <p class="text-ink2 mt-1">${esc(h.district || 'Emergency services')} · ${esc(h.specialist)}</p>`;
  $('emgConfirmDept').textContent = h.department;
  $('emgConfirmProblem').textContent = draft.symptom === 'Other' ? draft.otherSymptom : draft.symptom;
  $('emgConfirmCondition').textContent = draft.condition;
  $('emgConfirmOnset').textContent = draft.onset;
  icons();
}

/* ---------------- Step 4: create the case + send to selected hospital only ---------------- */
async function confirmAndSend() {
  const btn = $('emgConfirmSend');
  const errorMessage = $('emgSendError');
  if (btn.disabled || !draft || !selectedHospital) return;
  errorMessage.classList.add('hidden');
  errorMessage.textContent = '';
  btn.disabled = true; btn.textContent = 'Sending…';
  const payload = {
    whatHappened: draft.whatHappened,
    currentSymptoms: draft.symptom,
    otherSymptom: draft.symptom === 'Other' ? draft.otherSymptom : '',
    whenDidItStart: draft.onset,
    currentCondition: draft.condition,
    selectedHospitalId: selectedHospital.hospitalId,
    reportFile: draft.reportFile,
  };

  try {
    const record = await window.EmergencyAPI.createEmergency(payload);
    $('emgCaseId').textContent = record.caseId;
    $('emgSentHospital').textContent = record.selectedHospitalName;
    goToStep(4);
    showDashboardNotice(`Emergency request sent to ${record.selectedHospitalName}.`);
    renderStatusCard(record.caseId);
  } catch (error) {
    const message = error.message || 'Could not send the emergency request. Please try again.';
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    showDashboardNotice(message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Confirm & Send Emergency';
  }
}

/* ---------------- dashboard: live status card ---------------- */
let lastKnownStatus = null;
async function renderStatusCard(caseId) {
  let host = $('emgStatusCard');
  if (!host) {
    host = document.createElement('div');
    host.id = 'emgStatusCard';
    host.className = 'reveal in card rounded-3xl bg-card border border-line p-6';
    const main = document.getElementById('view-dashboard');
    main.insertBefore(host, main.children[1]); // just under the welcome row
  }
  const c = await window.EmergencyAPI.getCase(caseId);
  if (!c) return;
  if (lastKnownStatus && lastKnownStatus !== c.status) {
    showDashboardNotice(statusMessage(c));
  }
  lastKnownStatus = c.status;

  const flow = window.EmergencyAPI.CASE_STATUS_FLOW;
  const idx = flow.indexOf(c.status);
  host.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-2">
      <h3 class="font-extrabold flex items-center gap-2"><i data-lucide="siren" class="text-emerg" style="width:17px"></i>Current Emergency — ${esc(c.caseId)}</h3>
      <span class="text-xs font-bold text-t1">${esc(c.selectedHospitalName)}</span>
    </div>
    <div class="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
      ${flow.map((s, i) => `<span class="px-2.5 py-1 rounded-full ${i < idx ? 'bg-t1 text-white' : i === idx ? 'bg-t1 text-white ring-2 ring-t1/30' : 'bg-soft text-ink2'}">${s}</span>`).join('')}
    </div>
    ${c.assignment?.doctorDetails?.fullName ? `<p class="text-sm text-ink2 mt-3">Doctor assigned: <span class="font-semibold text-ink">${esc(c.assignment.doctorDetails.fullName)}</span></p>` : ''}
  `;
  icons();
}
function statusMessage(c) {
  switch (c.status) {
    case 'Hospital Accepted': return `${c.selectedHospitalName} has accepted your emergency request.`;
    case 'Doctor Assigned': return 'A doctor has been assigned to your emergency case.';
    case 'Preparing': return `${c.selectedHospitalName} is preparing for your arrival.`;
    case 'Patient Arriving': return 'Your arrival is being coordinated with the hospital.';
    case 'Under Care': return 'The hospital has received you and care is in progress.';
    case 'Completed': return 'The assigned doctor has completed your emergency care.';
    default: return `Your emergency case status: ${c.status}.`;
  }
}

/* Polling keeps the patient dashboard in sync while the hospital updates the case. */
async function pollActiveCase() {
  const p = window.JanSevaProfile?.getPatient?.() || {};
  if (!p.fullName) return;
  try {
    const active = await window.EmergencyAPI.getActiveCaseForPatient();
    if (active) renderStatusCard(active.caseId);
  } catch (error) {
    console.error('Could not refresh active emergency status:', error);
  }
}
window.addEventListener('janseva:cases-changed', pollActiveCase);
setInterval(pollActiveCase, 4000);
pollActiveCase();

})();