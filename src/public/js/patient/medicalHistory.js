/* ============================================================
   JanSeva — Medical History page (FRONTEND ONLY, demo data)
   Load AFTER patientDash.js (both with defer).
   Backend later: replace `records` with an API response and
   the TODO spots (add / delete / getPdfUrl).
   ============================================================ */
(()=>{
'use strict';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAX=10*1024*1024, NOW=new Date().getFullYear();
const YEARS=Array.from({length:NOW-2014},(_,i)=>NOW-i);            // current year → 2015 (no future years)
const DEPTS=['General Medicine','Cardiology','Neurology','Orthopedics','Pediatrics','Dermatology','Surgery','Pulmonology','ENT','Ophthalmology','Gynecology','Emergency Medicine','Other'];
const ICON={Cardiology:'ri-heart-pulse-line',Neurology:'ri-brain-line',Orthopedics:'ri-walk-line',Pediatrics:'ri-parent-line',Dermatology:'ri-hand-heart-line',Surgery:'ri-surgical-mask-line',Pulmonology:'ri-lungs-line',Ophthalmology:'ri-eye-line',Gynecology:'ri-women-line','Emergency Medicine':'ri-first-aid-kit-line','General Medicine':'ri-stethoscope-line',ENT:'ri-stethoscope-line'};
const TITLES=['Heart Treatment Report','Knee Surgery Report','Blood Test Report','Discharge Summary','Previous Prescription','Diabetes Checkup'];
const C='mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:outline-none focus:border-t1';

const fmtSize=b=>b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const fmtDate=d=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});

/* ---------- demo PDF generator (valid tiny PDF, so View/Download work offline) ---------- */
function demoPdf(r){
  const t=s=>String(s).replace(/[^\x20-\x7E]/g,'?').replace(/[\\()]/g,'\\$&');
  const lines=[r.title,r.hospital+(r.location?', '+r.location:''),'Department: '+(r.department||'-')+'   Doctor: '+(r.doctor||'-'),'Year: '+r.year,'Demo PDF - replace with your backend file URL'];
  const body='BT /F1 20 Tf 56 780 Td ('+t(lines[0])+') Tj /F1 12 Tf'+lines.slice(1).map(l=>' 0 -26 Td ('+t(l)+') Tj').join('')+' ET';
  const objs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>','<</Length '+body.length+'>>\nstream\n'+body+'\nendstream','<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let out='%PDF-1.4\n';const off=[];
  objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
  const x=out.length;
  out+='xref\n0 6\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF';
  return URL.createObjectURL(new Blob([out],{type:'application/pdf'}));
}

/* ---------- state ---------- */
let records=[];

const getPdfUrl = r => r.pdfUrl || r.reportPdfUrl;                                         // TODO backend: return signed/API URL
const F={q:'',year:'',hospital:'',dept:''};
let file=null;

/* ---------- toast (same look as profile module) ---------- */
function toast(msg,isErr=false){
  const n=document.createElement('div');
  n.setAttribute('role','status');n.textContent=msg;
  n.style.cssText=`position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:${isErr?'#EF5350':'#20A56B'};color:#fff;padding:.75rem 1.1rem;border-radius:999px;font-size:.85rem;font-weight:600;z-index:999;box-shadow:0 10px 25px -10px rgba(0,0,0,.35);max-width:calc(100vw - 2rem);text-align:center`;
  document.body.appendChild(n);setTimeout(()=>n.remove(),3500);
}

/* ---------- page shell (rendered once) ---------- */
function shell(){
  $('view-medical-history').innerHTML=`<div class="grid gap-5">
   <div class="flex flex-wrap items-start justify-between gap-3">
    <div><h1 class="text-2xl font-extrabold">Medical History</h1><p class="text-sm text-ink2 mt-1 max-w-xl">Keep your previous medical records organized and securely available when you need them.</p></div>
    <button type="button" data-mh="add" class="btn rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2"><i class="ri-add-line"></i>Add Medical Record</button>
   </div>
   <div class="rounded-2xl bg-soft border border-line px-4 py-3 text-xs text-ink2 flex items-center gap-2"><i class="ri-shield-check-line text-t1" style="font-size:18px"></i>Your medical records are securely stored and available to authorized healthcare providers.</div>
   <div id="mhSummary" class="grid sm:grid-cols-3 gap-4"></div>
   <div class="card rounded-3xl bg-card border border-line p-4 grid gap-3 md:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
    <div class="md:col-span-3 lg:col-span-1 flex items-center gap-2 bg-soft border border-line rounded-full px-4 py-2.5 text-sm text-ink2"><i class="ri-search-line"></i><input id="mhSearch" type="search" autocomplete="off" placeholder="Search medical records..." aria-label="Search medical records" class="bg-transparent flex-1 min-w-0 outline-none text-ink"></div>
    <select id="mhFYear" aria-label="Filter by year" class="${C} mt-0"></select>
    <select id="mhFHospital" aria-label="Filter by hospital" class="${C} mt-0"></select>
    <select id="mhFDept" aria-label="Filter by department" class="${C} mt-0"></select>
   </div>
   <div id="mhList" class="grid gap-8"></div>
  </div>`;
}

/* ---------- render ---------- */
const sumCard=(icon,l,v)=>`<div class="card rounded-2xl bg-card border border-line p-5 flex items-center gap-3"><div class="w-11 h-11 rounded-xl bg-t1/10 text-t1 grid place-items-center shrink-0"><i class="${icon}" style="font-size:26px"></i></div><div><p class="text-xs text-ink2">${l}</p><p class="text-xl font-extrabold">${v}</p></div></div>`;
const meta=(l,v)=>`<div><p class="text-xs text-ink2">${l}</p><p class="text-sm font-semibold break-words">${v?esc(v):'<span class="text-ink2 font-normal">Not added</span>'}</p></div>`;

function setOpts(id,label,vals,key){
  if(F[key]&&!vals.map(String).includes(F[key])) F[key]='';
  $(id).innerHTML=`<option value="">${label}</option>`+vals.map(v=>`<option ${String(v)===F[key]?'selected':''}>${esc(v)}</option>`).join('');
}
function refresh() {
    renderList();
    setOpts(
        'mhFYear',
        'All Years',
        [...new Set(records.map(r => r.year).filter(Boolean))]
            .sort((a, b) => b - a),
        'year'
    );

    setOpts(
        'mhFHospital',
        'All Hospitals',
        [...new Set(records.map(r => r.hospital).filter(Boolean))]
            .sort(),
        'hospital'
    );

    setOpts(
        'mhFDept',
        'All Departments',
        [...new Set(records.map(r => r.department).filter(Boolean))]
            .sort(),
        'dept'
    );

    syncNav();
}
async function loadMedicalHistory(){

    try {

        const response = await fetch(
            '/janseva/patient-feature/medicalHistory',
            {
                method: 'GET',
                credentials: 'same-origin'
            }
        );

        const data = await response.json();

        if(!response.ok || !data.success){
            throw new Error(
                data.message || 'Could not load medical history.'
            );
        }

        records = (data.medicalHistory || []).map(r => ({
            id: r._id,

            title: r.title || '',

            hospital: r.hospitalName || '',

            location: r.hospitalLocation || '',

            department: r.department || '',

            doctor: r.doctor || '',

            year: Number(r.year) || NOW,

            fileName: r.fileName || 'medical-record.pdf',

            fileSize: Number(r.fileSize) || 0,

            uploadedAt: r.uploadedAt || r.createdAt || '',

            pdfUrl: r.reportPdfUrl || '',

            owned: true
        }));

        refresh();

    } catch(error) {

        console.error(
            'Medical history loading error:',
            error
        );

        records = [];

        refresh();

        toast(
            error.message || 'Could not load medical history.',
            true
        );
    }
}

const filtered=()=>{
  const q=F.q.trim().toLowerCase();
  return records.filter(r=>(!F.year||String(r.year)===F.year)&&(!F.hospital||r.hospital===F.hospital)&&(!F.dept||r.department===F.dept)
    &&(!q||[r.title,r.hospital,r.doctor,r.department,r.year].some(v=>String(v||'').toLowerCase().includes(q))));
};
const btnBase='rounded-full px-4 py-2 text-sm font-semibold inline-flex items-center gap-1.5';
const recCard=r=>`<article class="mh-rec card relative rounded-3xl bg-card border border-line p-5">
  <span class="absolute -left-[27px] sm:-left-[31px] top-7 w-3 h-3 rounded-full bg-t1"></span>
  <div class="flex gap-4">
   <div class="w-12 h-12 rounded-xl bg-t1/10 text-t1 grid place-items-center shrink-0"><i class="${ICON[r.department]||'ri-file-text-line'}" style="font-size:26px"></i></div>
   <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-start justify-between gap-2"><h3 class="font-extrabold break-words">${esc(r.title)}</h3><span class="rounded-full bg-t1/10 text-t1 text-xs font-bold px-3 py-1">${r.year}</span></div>
    <p class="text-sm font-semibold mt-1 flex items-center gap-1.5"><i class="ri-hospital-line text-t1"></i>${esc(r.hospital)}</p>
    ${r.location?`<p class="text-xs text-ink2 mt-0.5 flex items-center gap-1.5"><i class="ri-map-pin-line"></i>${esc(r.location)}</p>`:''}
   </div>
  </div>
  <div class="mt-4 grid sm:grid-cols-3 gap-3">${meta('Department',r.department)}${meta('Doctor',r.doctor)}${meta('Uploaded',fmtDate(r.uploadedAt))}</div>
  <div class="mt-4 rounded-2xl bg-soft border border-line px-4 py-3 flex items-center gap-3">
   <div class="w-9 h-9 rounded-lg bg-white text-t1 grid place-items-center shrink-0"><i class="ri-file-pdf-line" style="font-size:20px"></i></div>
   <div class="min-w-0"><p class="text-sm font-semibold break-all">${esc(r.fileName)}</p><p class="text-xs text-ink2">${fmtSize(r.fileSize)}</p></div>
  </div>
  <div class="mt-4 flex flex-wrap gap-2">
   <button type="button" data-mh="view" data-id="${r.id}" class="btn ${btnBase} bg-t1 text-white"><i class="ri-eye-line"></i>View PDF</button>
   <button type="button" data-mh="download" data-id="${r.id}" class="btn ${btnBase} border border-line bg-white text-t1"><i class="ri-download-2-line"></i>Download</button>
   <button type="button" data-mh="delete" data-id="${r.id}" class="${btnBase} border border-line bg-white text-emerg hover:bg-emerg/5"><i class="ri-delete-bin-line"></i>Delete</button>
  </div>
 </article>`;

function renderList(){
  const host=$('mhList');
  if(!records.length){
    host.innerHTML=`<div class="card rounded-3xl bg-card border border-line p-10 text-center"><div class="w-16 h-16 rounded-2xl bg-t1/10 text-t1 grid place-items-center mx-auto"><i class="ri-file-text-line" style="font-size:32px"></i></div><h2 class="text-xl font-extrabold mt-4">No Medical History Yet</h2><p class="text-sm text-ink2 mt-1">Your previous medical reports and treatment records will appear here.</p><button type="button" data-mh="add" class="btn mt-5 rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold">+ Add Medical Record</button></div>`;
    return;
  }
  const list=filtered();
  if(!list.length){
    host.innerHTML=`<div class="card rounded-3xl bg-card border border-line p-10 text-center"><div class="w-16 h-16 rounded-2xl bg-t1/10 text-t1 grid place-items-center mx-auto"><i class="ri-search-line" style="font-size:30px"></i></div><h2 class="text-xl font-extrabold mt-4">No matching records</h2><p class="text-sm text-ink2 mt-1">Try a different search or clear your filters.</p><button type="button" data-mh="clear" class="btn mt-5 rounded-full border border-line bg-white px-6 py-2.5 text-sm font-semibold">Clear filters</button></div>`;
    return;
  }
  const years=[...new Set(list.map(r=>r.year))].sort((a,b)=>b-a);
  host.innerHTML=years.map(y=>{
    const items=list.filter(r=>r.year===y).sort((a,b)=>new Date(b.uploadedAt)-new Date(a.uploadedAt));
    return `<section><div class="flex items-center gap-3"><span class="rounded-full bg-t1 text-white text-sm font-extrabold px-4 py-1">${y}</span><div class="h-px flex-1 bg-line"></div><span class="text-xs text-ink2">${items.length} record${items.length>1?'s':''}</span></div>
     <div class="mt-4 ml-1.5 border-l-2 border-line pl-5 sm:pl-6 grid gap-4">${items.map(recCard).join('')}</div></section>`;
  }).join('');
}

/* ---------- modal ---------- */
function openModal(html,width='max-w-xl'){
  const m=$('mhModal');
  m.innerHTML=`<div class="${width} mx-auto my-8 bg-white rounded-3xl border border-line p-6 sm:p-7 relative mh-pop"><button type="button" data-mh="close" aria-label="Close" class="absolute top-5 right-5 text-ink2"><i class="ri-close-line" style="font-size:22px"></i></button>${html}</div>`;
  m.classList.remove('hidden');document.body.style.overflow='hidden';
}
function closeModal(){const m=$('mhModal');m.classList.add('hidden');m.innerHTML='';document.body.style.overflow='';file=null;}

const lbl=(t,req)=>`<label class="text-sm font-semibold">${t}${req?' <span class="text-t1">*</span>':''}</label>`;
function openAdd(){
  file=null;
  openModal(`<h2 class="text-xl font-extrabold pr-8">Add Medical Record</h2><p class="text-xs text-ink2 mt-1">Add your previous medical record to keep your health history complete.</p>
  <form id="mhForm" novalidate class="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
   <div class="sm:col-span-2">${lbl('Medical Record Title',1)}<input name="recTitle" list="mhTitleList" maxlength="100" placeholder="e.g. Heart Treatment Report" class="${C}"><datalist id="mhTitleList">${TITLES.map(t=>`<option value="${t}">`).join('')}</datalist></div>
   <div>${lbl('Hospital / Clinic Name',1)}<input name="hospital" maxlength="100" placeholder="e.g. Apollo Hospital" class="${C}"></div>
   <div>${lbl('Hospital Location')}<input name="location" maxlength="150" placeholder="e.g. Kolkata, West Bengal" class="${C}"></div>
   <div>${lbl('Department / Treatment Type')}<select name="department" class="${C}"><option value="">Select department</option>${DEPTS.map(d=>`<option>${d}</option>`).join('')}</select></div>
   <div>${lbl('Doctor Name')}<input name="doctor" maxlength="100" placeholder="e.g. Dr. Rahul Sharma" class="${C}"></div>
   <div>${lbl('Year',1)}<select name="year" class="${C}"><option value="">Select year</option>${YEARS.map(y=>`<option>${y}</option>`).join('')}</select></div>
   <div class="sm:col-span-2">${lbl('Upload Medical PDF',1)}
    <input id="mhFile" type="file" accept=".pdf,application/pdf" class="hidden">
    <div id="mhSlot"></div><p id="mhFileErr" class="text-xs text-emerg mt-1.5 hidden" role="alert"></p></div>
   <div class="sm:col-span-2 flex flex-wrap justify-end gap-3 mt-2">
    <button type="button" data-mh="close" class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">Cancel</button>
    <button id="mhSubmit" type="submit" disabled class="btn rounded-full bg-t1 text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">Upload Medical Record →</button>
   </div></form>`);
  renderSlot();
}
function renderSlot(){
  $('mhSlot').innerHTML=file
   ?`<div class="mt-1 rounded-2xl border border-line bg-soft p-4 flex items-center gap-3 flex-wrap"><div class="w-11 h-11 rounded-xl bg-t1/10 text-t1 grid place-items-center shrink-0"><i class="ri-file-pdf-line" style="font-size:26px"></i></div><div class="min-w-0 flex-1"><p class="font-semibold text-sm break-all">${esc(file.name)}</p><p class="text-xs text-ink2">${fmtSize(file.size)}</p><p class="text-xs font-semibold text-ok mt-0.5">✓ PDF ready</p></div><button type="button" data-mh="remove-file" class="rounded-full border border-line bg-white px-4 py-1.5 text-xs font-semibold">Remove</button></div>`
   :`<div data-mh-drop class="mh-drop mt-1 rounded-2xl border-2 border-dashed border-line bg-soft px-4 py-8 text-center"><div class="w-12 h-12 rounded-xl bg-white text-t1 grid place-items-center mx-auto"><i class="ri-file-pdf-line" style="font-size:26px"></i></div><p class="font-bold mt-3">Upload Medical PDF</p><p class="text-sm text-ink2 mt-1">Drag &amp; drop your PDF here or</p><button type="button" data-mh="choose" class="btn mt-3 rounded-full bg-t1 text-white px-5 py-2 text-sm font-semibold">Choose PDF File</button><p class="text-xs text-ink2 mt-3">PDF only • Maximum 10 MB</p></div>`;
}

/* ---------- validation ---------- */
function checkFile(f){
  if(!f) return 'Please select a PDF file.';
  if(!/\.pdf$/i.test(f.name)||f.type!=='application/pdf') return 'Only PDF files are allowed.';
  if(f.size>MAX) return 'PDF size must be less than 10 MB.';
  return '';
}
const val=n=>$('mhForm').elements[n].value.trim();
const formOk=()=>!!(val('recTitle')&&val('hospital')&&val('year')&&+val('year')<=NOW&&!checkFile(file));
function validate(){const b=$('mhSubmit');if(b) b.disabled=!formOk();}
function pick(f){
  if(!f) return;
  const err=checkFile(f);file=err?null:f;
  const p=$('mhFileErr');p.textContent=err;p.classList.toggle('hidden',!err);
  renderSlot();validate();
}
async function submitForm(){

    if(!formOk()) return;

    const formData = new FormData();

    formData.append('title', val('recTitle'));
    formData.append('hospitalName', val('hospital'));
    formData.append('hospitalLocation', val('location'));
    formData.append('department', val('department'));
    formData.append('doctor', val('doctor'));
    formData.append('year', val('year'));
    formData.append('reportPdf', file);

    try {

        const response = await fetch(
            '/janseva/patient-feature/uploadMedicalHistory',
            {
                method: 'POST',
                credentials: 'same-origin',
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || 'Could not upload medical record.'
            );
        }

        const r = data.medicalHistory;

        records.unshift({
            id: r._id,
            title: r.title || '',
            hospital: r.hospitalName || '',
            location: r.hospitalLocation || '',
            department: r.department || '',
            doctor: r.doctor || '',
            year: Number(r.year) || NOW,
            fileName: r.fileName || file.name,
            fileSize: r.fileSize || file.size,
            uploadedAt: r.uploadedAt || new Date().toISOString(),
            pdfUrl: r.reportPdfUrl,
            owned: true
        });

        Object.assign(F, {
            q: '',
            year: '',
            hospital: '',
            dept: ''
        });

        $('mhSearch').value = '';

        closeModal();
        refresh();

        toast('Medical record added successfully.');

    } catch(error) {

        console.error(error);

        toast(
            error.message || 'Could not reach the server.',
            true
        );
    }
}
/* ---------- view / download / delete ---------- */
const find=id=>records.find(r=>r.id===id);
function openView(r){
    const url = getPdfUrl(r);
  openModal(`<h2 class="text-xl font-extrabold pr-8 break-words">${esc(r.title)}</h2><p class="text-xs text-ink2 mt-1">${esc(r.hospital)} · ${r.year}</p>
   <div class="mt-4 rounded-2xl border border-line bg-soft overflow-hidden"><iframe src="${url}" title="PDF preview" class="w-full h-[55vh] sm:h-[65vh] bg-white"></iframe></div>
   <div class="mt-4 flex flex-wrap justify-end gap-3"><a href="${url}" target="_blank" rel="noopener noreferrer" class="rounded-full border border-line bg-white text-t1 px-5 py-2.5 text-sm font-semibold">Open in New Tab ↗</a><button type="button" data-mh="close" class="btn rounded-full bg-t1 text-white px-5 py-2.5 text-sm font-semibold">Close</button></div>`,'max-w-4xl');
}
function download(r){
  const a=document.createElement('a');a.href=getPdfUrl(r);a.download=r.fileName;a.rel='noopener';
  document.body.appendChild(a);a.click();a.remove();
}
function openDelete(r){
  openModal(`<div class="w-12 h-12 rounded-2xl bg-emerg/10 text-emerg grid place-items-center"><i class="ri-delete-bin-line" style="font-size:24px"></i></div>
   <h2 class="text-xl font-extrabold mt-3">Delete Medical Record?</h2><p class="text-sm text-ink2 mt-1">Are you sure you want to remove this medical record?</p>
   <p class="mt-3 rounded-xl bg-soft border border-line px-3 py-2 text-sm font-semibold break-words">${esc(r.title)} · ${esc(r.hospital)} · ${r.year}</p>
   <div class="mt-5 flex flex-wrap justify-end gap-3"><button type="button" data-mh="close" class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">Cancel</button><button type="button" data-mh="confirm-delete" data-id="${r.id}" class="btn rounded-full bg-emerg text-white px-5 py-2.5 text-sm font-semibold">Delete Record</button></div>`,'max-w-md');
}
function confirmDelete(id){
  const r=find(id);if(!r) return;
  // TODO backend: DELETE request here, then update the list on success.
  if(r.owned) URL.revokeObjectURL(r.pdfUrl);
  records=records.filter(x=>x.id!==id);
  closeModal();refresh();toast('Medical record deleted successfully.');
}

/* ---------- sidebar active state (same classes as existing design) ---------- */
function syncNav(){
  const on=!$('view-medical-history').classList.contains('hidden');
  document.querySelectorAll('#sb nav a').forEach(a=>{
    const t=a.textContent.trim(),mh=t==='Medical History';
    if(!mh&&t!=='Dashboard') return;
    const active=on?mh:!mh;
    a.classList.toggle('bg-t1/10',active);a.classList.toggle('text-t1',active);a.classList.toggle('hover:bg-soft',!active);
  });
}

/* ---------- events (registered once) ---------- */
const ACT={
  add:openAdd,close:closeModal,choose:()=>$('mhFile')?.click(),
  'remove-file':()=>{file=null;$('mhFileErr').classList.add('hidden');renderSlot();validate();},
  view:(_,id)=>{const r=find(id);if(r) openView(r);},
  download:(_,id)=>{const r=find(id);if(r) download(r);},
  delete:(_,id)=>{const r=find(id);if(r) openDelete(r);},
  'confirm-delete':(_,id)=>confirmDelete(id),
  clear:()=>{Object.assign(F,{q:'',year:'',hospital:'',dept:''});$('mhSearch').value='';refresh();}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-mh]');
  if(b) ACT[b.dataset.mh]?.(b,b.dataset.id);
  else if(e.target.id==='mhModal') closeModal();
  // Dashboard "Medical History" card → "View All →"
  const a=e.target.closest('a');
  if(a&&/View All/.test(a.textContent)&&a.closest('.card')?.querySelector('h3')?.textContent.trim()==='Medical History') window.JanSevaProfile?.showView('medical');
  setTimeout(syncNav,0);
});
document.addEventListener('input',e=>{
  if(e.target.closest('#mhForm')) validate();
  if(e.target.id==='mhSearch'){F.q=e.target.value;renderList();}
});
document.addEventListener('change',e=>{
  const id=e.target.id;
  if(id==='mhFile'){const f=e.target.files[0];e.target.value='';pick(f);}
  else if(id==='mhFYear'){F.year=e.target.value;renderList();}
  else if(id==='mhFHospital'){F.hospital=e.target.value;renderList();}
  else if(id==='mhFDept'){F.dept=e.target.value;renderList();}
});
document.addEventListener('submit',e=>{if(e.target.id==='mhForm'){e.preventDefault();submitForm();}});
document.addEventListener('dragover',e=>{const z=e.target.closest('[data-mh-drop]');if(z){e.preventDefault();z.classList.add('is-drag');}});
document.addEventListener('dragleave',e=>{e.target.closest?.('[data-mh-drop]')?.classList.remove('is-drag');});
document.addEventListener('drop',e=>{const z=e.target.closest('[data-mh-drop]');if(z){e.preventDefault();z.classList.remove('is-drag');pick(e.dataTransfer.files[0]);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('mhModal').classList.contains('hidden')) closeModal();});

shell();
loadMedicalHistory();
window.JanSevaMedicalHistory={render:()=>{refresh();syncNav();},open:openAdd};
})();