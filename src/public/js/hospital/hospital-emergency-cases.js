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
let showingArchivedCases = false;
const busyCaseActions = new Map();
const knownCaseStatuses = new Map();
const knownAssignmentStatuses = new Map();

/* ---------------- incoming cases table ---------------- */
async function refreshIncomingCases() {
  const host = document.getElementById('casesBody');
  if (!host) return;
  try {
    const activeCases = await window.EmergencyAPI.getHospitalCases();
    const cases = showingArchivedCases
      ? await window.EmergencyAPI.getHospitalCases({ archived: true })
      : activeCases;
    activeCases.forEach(c => {
      const previousStatus = knownCaseStatuses.get(c.caseId);
      const previousAssignment = knownAssignmentStatuses.get(c.caseId);
      if (previousStatus && previousStatus !== c.status && c.status === 'Completed') {
        toast(`Case ${c.caseId} has been completed by the assigned doctor.`);
      }
      if (previousAssignment === 'Doctor Assigned' && c.assignment?.status === 'Accepted') {
        toast(`${c.assignment.doctorDetails?.fullName || 'The assigned doctor'} confirmed case ${c.caseId}.`);
      }
      knownCaseStatuses.set(c.caseId, c.status);
      knownAssignmentStatuses.set(c.caseId, c.assignment?.status || '');
    });
    const heading = $('casesHeading');
    if (heading) heading.textContent = showingArchivedCases ? 'Archived Emergency Cases' : 'Incoming Emergency Cases';
    const viewButton = document.querySelector('[data-case-view]');
    if (viewButton) {
      viewButton.dataset.caseView = showingArchivedCases ? 'active' : 'archived';
      viewButton.textContent = showingArchivedCases ? 'View Active Cases →' : 'View Archived History →';
    }
    host.innerHTML = cases.length ? cases.map(c => `
      <tr data-live-case="${esc(c.caseId)}">
        <td class="font-semibold">${esc(c.patientName)}</td>
        <td>${esc(c.age || '--')} / ${esc((c.gender || '-')[0] || '-')}</td>
        <td>${esc(c.caseId)}</td>
        <td><span class="text-[10px] font-bold px-2 py-1 rounded-full ${sevColor[c.severity] || sevColor.Serious}">${esc((c.severity || 'Serious').toUpperCase())}</span></td>
        <td>${esc(c.assignment?.doctorDetails?.fullName || '—')}</td>
        <td class="font-semibold ${c.status === 'Completed' ? 'text-ink2' : 'text-ok'}">${esc(c.status)}${c.isArchived ? ' · Archived' : ''}</td>
        <td><button class="rounded-full bg-t1 text-white text-xs font-semibold px-3 py-1.5" data-view-case="${esc(c.caseId)}">View Case</button></td>
      </tr>`).join('') : `<tr><td colspan="7" class="py-5 text-center text-sm text-ink2">${showingArchivedCases ? 'No archived emergency cases are available.' : 'No emergency cases have been sent to this hospital.'}</td></tr>`;
    const badge = document.querySelector('[data-nav="cases"] span.bg-emerg');
    if (badge) badge.textContent = String(activeCases.filter(c => c.status !== 'Completed').length);
    const incoming = document.getElementById('statIncoming');
    if (incoming) incoming.textContent = String(activeCases.filter(c => c.status !== 'Completed').length);
    const critical = document.getElementById('statCritical');
    if (critical) critical.textContent = String(activeCases.filter(c => c.severity === 'Critical' && c.status !== 'Completed').length);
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
  const viewButton = e.target.closest('[data-case-view]');
  if (viewButton) {
    showingArchivedCases = viewButton.dataset.caseView === 'archived';
    void refreshIncomingCases();
    return;
  }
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
     <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-ok/15 text-ok shrink-0">${esc(rec.status === 'Accepted' ? 'Doctor Confirmed' : rec.status)}</span>
    </div>
   </section>`;
}

function renderCaseModal(c) {
  const flow = window.EmergencyAPI.CASE_STATUS_FLOW;
  const idx = flow.indexOf(c.status);
  const busyAction = busyCaseActions.get(c.caseId);
  const assignmentConfirmed = c.assignment?.status === 'Accepted';
  const statusHelp = !assignmentConfirmed && ['Doctor Assigned', 'Preparing', 'Patient Arriving'].includes(c.status)
    ? 'The assigned doctor must confirm this case before it can progress.'
    : c.status === 'Preparing'
      ? 'Mark Patient Arriving only after the arrival process has actually started.'
      : c.status === 'Patient Arriving' && !c.patientArrivedAt
        ? 'Confirm patient arrival after the hospital has physically received the patient. Under Care remains disabled until then.'
        : c.status === 'Patient Arriving'
          ? 'The patient has arrived. Under Care may be selected when care begins.'
        : '';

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
    ${flow.map((s, i) => `<span class="px-2.5 py-1 rounded-full ${i < idx ? 'bg-t1 text-white' : i === idx ? 'bg-t1 text-white ring-2 ring-t1/30' : 'bg-soft text-ink2'}">${s}</span>`).join('')}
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
     ${statusHelp ? `<p class="mt-2 text-sm text-ink2" role="status">${esc(statusHelp)}</p>` : ''}
    <div class="mt-3 flex flex-wrap gap-2">
     ${flow.map((s, i) => {
        const disabled = i <= idx || i > idx + 1 ||
           (['Preparing', 'Patient Arriving', 'Under Care'].includes(s) && !assignmentConfirmed) ||
           (s === 'Under Care' && !c.patientArrivedAt) ||
           s === 'Completed' || Boolean(busyAction);
         const loading = busyAction === s;
         return `<button class="rounded-full text-xs font-semibold px-3 py-1.5 ${disabled ? 'border border-line text-ink2 cursor-not-allowed' : 'bg-t1 text-white'}" data-status="${s}" ${disabled ? 'disabled' : ''}>${loading ? 'Saving…' : s}</button>`;
       }).join('')}
     </div>
     ${c.status === 'Patient Arriving' && !c.patientArrivedAt ? `<button type="button" data-confirm-arrival="${esc(c.caseId)}" class="mt-4 rounded-full bg-t1 text-white text-xs font-semibold px-3 py-1.5" ${!assignmentConfirmed || Boolean(busyAction) ? 'disabled' : ''}>${busyAction === 'arrival' ? 'Confirming arrival…' : 'Confirm Patient Arrived'}</button>` : ''}
     ${c.patientArrivedAt ? `<p class="mt-3 text-sm text-ink2" role="status">Patient arrival confirmed${c.patientArrivedAt ? ` at ${esc(new Date(c.patientArrivedAt).toLocaleString('en-IN'))}` : ''}.</p>` : ''}
     ${c.status === 'Completed' && !c.isArchived ? `<button type="button" data-archive-case="${esc(c.caseId)}" class="mt-4 rounded-full bg-t1 text-white text-xs font-semibold px-3 py-1.5" ${busyAction ? 'disabled' : ''}>${busyAction === 'archive' ? 'Archiving…' : 'Archive Case'}</button>` : ''}
     ${c.isArchived ? `<p class="mt-3 text-sm text-ink2" role="status">Archived${c.archivedAt ? ` on ${esc(new Date(c.archivedAt).toLocaleString('en-IN'))}` : ''}. This case remains in archived history.</p>` : ''}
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
        $('caseModalBody').querySelector('[data-confirm-arrival]')?.addEventListener('click', async () => {
          if (busyCaseActions.has(c.caseId) || !assignmentConfirmed) return;
          busyCaseActions.set(c.caseId, 'arrival');
          renderCaseModal(c);
          try {
            const updated = await window.EmergencyAPI.markPatientArrived(c.caseId);
            toast(`Patient arrival confirmed for case ${c.caseId}.`);
            renderCaseModal(updated);
            refreshIncomingCases();
          } catch (error) {
            toast(error.message || 'Could not confirm patient arrival.', true);
            renderCaseModal(c);
          } finally {
            busyCaseActions.delete(c.caseId);
            if (openCaseId === c.caseId) {
              const latest = await window.EmergencyAPI.getHospitalCase(c.caseId).catch(() => null);
              if (latest) renderCaseModal(latest);
            }
          }
        });
        return;
      }
      if (busyCaseActions.has(c.caseId)) return;
      busyCaseActions.set(c.caseId, btn.dataset.status);
      renderCaseModal(c);
      try {
        const updated = await window.EmergencyAPI.updateCaseStatus(c.caseId, btn.dataset.status);
        toast(`Case ${c.caseId} status updated to ${btn.dataset.status}.`);
        renderCaseModal(updated);
        refreshIncomingCases();
      } catch (error) {
        toast(error.message || 'Could not update emergency status.', true);
        renderCaseModal(c);
      } finally {
        busyCaseActions.delete(c.caseId);
        if (openCaseId === c.caseId) {
          const latest = await window.EmergencyAPI.getHospitalCase(c.caseId).catch(() => null);
          if (latest) renderCaseModal(latest);
        }
      }
    });
  });
  $('caseModalBody').querySelector('[data-archive-case]')?.addEventListener('click', async () => {
    if (busyCaseActions.has(c.caseId)) return;
    if (!window.confirm(`Archive completed case ${c.caseId}? It will be removed from active cases but remain in archived history.`)) return;
    busyCaseActions.set(c.caseId, 'archive');
    renderCaseModal(c);
    try {
      const archived = await window.EmergencyAPI.archiveCase(c.caseId);
      toast(`Case ${c.caseId} archived.`);
      renderCaseModal(archived);
      await refreshIncomingCases();
    } catch (error) {
      toast(error.message || 'Could not archive this case.', true);
      renderCaseModal(c);
    } finally {
      busyCaseActions.delete(c.caseId);
      if (openCaseId === c.caseId) {
        const latest = await window.EmergencyAPI.getHospitalCase(c.caseId).catch(() => null);
        if (latest) renderCaseModal(latest);
      }
    }
  });
  icons();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCaseModal(); });

refreshIncomingCases();

})();