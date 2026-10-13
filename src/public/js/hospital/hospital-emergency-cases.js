/* ============================================================
   JanSeva — Hospital Emergency Cases (incoming list + case detail)
   ============================================================
   Load AFTER hospitalDash.js, emergency-api.js AND doctor-assignment.js.

   Does not change the existing dashboard layout, colors or cards —
   it loads incoming emergency cases from the server, and injects
   a View Case modal with patient info, emergency info, matching
   info, and a status-update UI.

   CHANGE: clicking "Doctor Assigned" in Emergency Coordination now
   opens the doctor-selection modal (doctor-assignment.js) instead of
   changing the status directly. All other status buttons behave as before.
   ============================================================ */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icons = () => { try { lucide.createIcons(); } catch (e) {} };

function toast(msg, isErr) {
  const n = document.createElement('div');
  n.setAttribute('role', 'status'); n.textContent = msg;
  n.style.cssText = `position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:${isErr ? '#B42318' : '#263B3A'};color:#fff;padding:.75rem 1.1rem;border-radius:999px;font-size:.85rem;z-index:999;box-shadow:0 10px 25px -10px rgba(0,0,0,.4);max-width:calc(100vw - 2rem);text-align:center`;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 4000);
}

/* ---------------- modal shell (injected once) ---------------- */
function ensureModal() {
  if ($('caseModal')) return;
  const el = document.createElement('div');
  el.id = 'caseModal';
  el.className = 'hidden fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm p-4 overflow-y-auto';
  el.innerHTML = `<div class="max-w-2xl mx-auto my-8 bg-white rounded-3xl border border-line p-7 relative" id="caseModalBody"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => { if (e.target.id === 'caseModal') closeCaseModal(); });
}
function closeCaseModal() { $('caseModal')?.classList.add('hidden'); document.body.style.overflow = ''; openCaseId = null; lastCaseRefreshError = ''; }

const sevColor = { Critical: 'bg-emerg text-white', Serious: 'bg-warn/20 text-warn', Stable: 'bg-ok/15 text-ok' };

let lastLoadError = '';
let lastCaseRefreshError = '';
let openCaseId = null;
let caseRefreshBusy = false;

/* ---------------- incoming cases table ---------------- */
async function refreshIncomingCases() {
  const host = document.getElementById('casesBody');
  if (!host) return;
  try {
    const cases = await window.EmergencyAPI.getHospitalCases();
    host.innerHTML = cases.length ? cases.map(c => `
      <tr data-live-case="${esc(c.caseId)}">
        <td class="font-semibold">${esc(c.patientName)}</td>
        <td>${esc(c.age || '--')} / ${esc((c.gender || '-')[0] || '-')}</td>
        <td>${esc(c.caseId)}</td>
        <td><span class="text-[10px] font-bold px-2 py-1 rounded-full ${sevColor[c.severity] || sevColor.Serious}">${esc((c.severity || 'Serious').toUpperCase())}</span></td>
        <td>—</td>
        <td class="font-semibold ${c.status === 'Completed' ? 'text-ink2' : 'text-ok'}">${esc(c.status)}</td>
        <td><button class="rounded-full bg-t1 text-white text-xs font-semibold px-3 py-1.5" data-view-case="${esc(c.caseId)}">View Case</button></td>
      </tr>`).join('') : '<tr><td colspan="7" class="py-5 text-center text-sm text-ink2">No emergency cases have been sent to this hospital.</td></tr>';
    const badge = document.querySelector('[data-nav="cases"] span.bg-emerg');
    if (badge) badge.textContent = String(cases.filter(c => c.status !== 'Completed').length);
    const incoming = document.getElementById('statIncoming');
    if (incoming) incoming.textContent = String(cases.filter(c => c.status !== 'Completed').length);
    const critical = document.getElementById('statCritical');
    if (critical) critical.textContent = String(cases.filter(c => c.severity === 'Critical' && c.status !== 'Completed').length);
    lastLoadError = '';
    icons();
    const modal = $('caseModal');
    if (openCaseId && modal && !modal.classList.contains('hidden') && !caseRefreshBusy) {
      caseRefreshBusy = true;
      try {
        const latest = await window.EmergencyAPI.getHospitalCase(openCaseId);
        if (latest && latest.caseId === openCaseId) {
          lastCaseRefreshError = '';
          renderCaseModal(latest);
          icons();
        }
      } catch (error) {
        const message = error.message || 'Could not refresh the open emergency case.';
        if (lastCaseRefreshError !== message) toast(message, true);
        lastCaseRefreshError = message;
      } finally {
        caseRefreshBusy = false;
      }
    }
  } catch (error) {
    if (lastLoadError !== error.message) toast(error.message || 'Could not load emergency cases.', true);
    lastLoadError = error.message;
  }
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-view-case]');
  if (btn) openCaseModal(btn.dataset.viewCase);
});
window.addEventListener('janseva:cases-changed', refreshIncomingCases);
setInterval(refreshIncomingCases, 4000);

/* ---------------- case detail modal ---------------- */
async function openCaseModal(caseId) {
  ensureModal();
  openCaseId = caseId;
  try {
    const c = await window.EmergencyAPI.getHospitalCase(caseId);
    if (!c || openCaseId !== caseId) return;
    renderCaseModal(c);
    $('caseModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    icons();
  } catch (error) {
    toast(error.message || 'Could not open this emergency case.', true);
  }
}

function fld(l, v) {
  return `<div><p class="text-xs text-ink2">${l}</p><p class="font-semibold text-sm mt-0.5">${v ? esc(v) : '<span class="text-ink2 font-normal">Not provided</span>'}</p></div>`;
}

/* Assigned doctor block — shown only when an assignment has been confirmed for THIS case */
function assignedDoctorSection(c) {
  const rec = window.JanSevaDoctorAssign?.normalizeAssignment(c.assignment)
    || window.JanSevaDoctorAssign?.getAssignment(c.caseId);
  if (!rec) return '';
  const d = rec.doctor;
  return `
   <section class="mt-5" id="assignedDoctorSection">
    <h3 class="font-extrabold text-sm">Assigned Doctor</h3>
    <div class="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-soft p-4">
     ${window.JanSevaDoctorAssign.avatar(d, 52)}
     <div class="min-w-0 flex-1">
      <p class="font-extrabold leading-tight">${esc(d.name)}</p>
      <p class="text-xs text-t1 font-semibold">${esc(d.spec)}</p>
      <p class="text-xs text-ink2">${esc(d.dept)}${d.unit ? ' · ' + esc(d.unit) : ''}</p>
     </div>
     <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-ok/15 text-ok shrink-0">${esc(rec.status)}</span>
    </div>
   </section>`;
}

function renderCaseModal(c) {
  const flow = window.EmergencyAPI.CASE_STATUS_FLOW;
  const idx = flow.indexOf(c.status);

  $('caseModalBody').innerHTML = `
   <button data-close-case class="absolute top-5 right-5 text-ink2"><i data-lucide="x"></i></button>
   <div class="flex items-center justify-between flex-wrap gap-2 pr-8">
    <div>
     <h2 class="text-xl font-extrabold">${esc(c.patientName)}</h2>
     <p class="text-xs text-ink2">${esc(c.caseId)} · ${esc(c.age || '--')} / ${esc(c.gender || '-')}</p>
    </div>
    <span class="text-[11px] font-bold px-2.5 py-1 rounded-full ${sevColor[c.severity] || sevColor.Serious}">${esc((c.severity || 'Serious').toUpperCase())}</span>
   </div>

   <div class="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
    ${flow.map((s, i) => `<span class="px-2.5 py-1 rounded-full ${i <= idx ? 'bg-t1 text-white' : 'bg-soft text-ink2'}">${s}</span>`).join('')}
   </div>

   <div class="mt-5 grid sm:grid-cols-2 gap-5">
    <section>
     <h3 class="font-extrabold text-sm">Patient Information</h3>
     <div class="mt-3 grid grid-cols-2 gap-3">
      ${fld('Blood Group', c.bloodGroup)}${fld('Allergies', c.allergies)}
      ${fld('Existing Conditions', c.medicalConditions)}${fld('Current Medications', c.medications)}
     </div>
    </section>
    <section>
     <h3 class="font-extrabold text-sm">Emergency Information</h3>
     <div class="mt-3 grid gap-3">
      ${fld('What happened?', c.whatHappened)}
      ${fld('Current symptom', c.otherSymptom ? `Other: ${c.otherSymptom}` : c.currentSymptoms)}
      ${fld('When it started', c.whenDidItStart)}
      ${fld('Current condition', c.currentCondition)}
     </div>
    </section>
   </div>

   <section class="mt-5">
    <h3 class="font-extrabold text-sm">Medical Document</h3>
    ${c.reportUrl ? `<a href="${esc(c.reportUrl)}" target="_blank" rel="noopener noreferrer" class="text-t1 text-sm font-bold mt-2 inline-block">Open uploaded report/photo ↗</a>` : `<p class="text-sm text-ink2 mt-1">No document uploaded.</p>`}
   </section>

   <section class="mt-5 grid sm:grid-cols-2 gap-5">
    <div>
     <h3 class="font-extrabold text-sm">Emergency Contact</h3>
     <div class="mt-3 grid gap-3">
      ${fld('Name', c.emergencyContact?.fullName)}${fld('Relationship', c.emergencyContact?.relationship)}${fld('Phone', c.emergencyContact?.mobNo)}
     </div>
    </div>
    <div>
     <h3 class="font-extrabold text-sm">Matching Information</h3>
     <div class="mt-3 grid gap-3">
      ${fld('Required Department', c.requiredDepartment)}${fld('Required Specialist', c.requiredSpecialization)}
      ${fld('Current Status', c.status)}
     </div>
    </div>
   </section>

   ${assignedDoctorSection(c)}

   <section class="mt-5">
    <h3 class="font-extrabold text-sm">Emergency Coordination</h3>
    ${idx === flow.indexOf('Patient Arriving') && c.assignment?.status !== 'Accepted' ? '<p class="mt-2 text-sm text-ink2" role="status">Waiting for doctor confirmation before this case can move Under Care.</p>' : ''}
    <div class="mt-3 flex flex-wrap gap-2">
     ${flow.map((s, i) => {
        const disabled = i <= idx || i > idx + 1 ||
          (s === 'Under Care' && c.assignment?.status !== 'Accepted') ||
          s === 'Completed';
        return `<button class="rounded-full text-xs font-semibold px-3 py-1.5 ${disabled ? 'border border-line text-ink2 cursor-not-allowed' : 'bg-t1 text-white'}" data-status="${s}" ${disabled ? 'disabled' : ''}>${s}</button>`;
      }).join('')}
    </div>
   </section>
  `;

  $('caseModalBody').querySelector('[data-close-case]').addEventListener('click', closeCaseModal);
  $('caseModalBody').querySelectorAll('[data-status]:not([disabled])').forEach(btn => {
    btn.addEventListener('click', async () => {
      /* Doctor Assigned → open the doctor-selection modal; status changes only after confirmation */
      if (btn.dataset.status === 'Doctor Assigned') {
        if (!window.JanSevaDoctorAssign) { toast('Doctor assignment is not available right now.', true); return; }
        window.JanSevaDoctorAssign.open(c, {
          onAssigned: updated => {
            renderCaseModal(updated);
            icons();
            refreshIncomingCases();
          },
        });
        return;
      }
      /* every other status button: unchanged behaviour */
      try {
        const updated = await window.EmergencyAPI.updateCaseStatus(c.caseId, btn.dataset.status);
        toast(`Case ${c.caseId} status updated to ${btn.dataset.status}.`);
        renderCaseModal(updated);
        refreshIncomingCases();
      } catch (error) {
        toast(error.message || 'Could not update emergency status.', true);
      }
    });
  });
  icons();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCaseModal(); });

refreshIncomingCases();

})();