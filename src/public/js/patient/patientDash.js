function icons(){try{lucide.createIcons()}catch(e){}}
icons();
setTimeout(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')),1200);
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
document.querySelectorAll('.profile-completion-bar').forEach(bar=>{bar.style.width=`${Number(bar.dataset.completion||0)}%`;});
setTimeout(()=>{const ring=document.getElementById('ring');const completion=Number(ring.dataset.completion||0);ring.style.transition='stroke-dashoffset 1.2s ease';ring.style.strokeDashoffset=188.5*(1-completion/100);},400);

/* ============================================================
   EMERGENCY MODAL — single-select symptom (radio) + "Other"
   ============================================================ */
const EMERGENCY_SYMPTOMS=['Chest pain','Breathing difficulty','Severe bleeding','Loss of consciousness','Severe pain','Accident / Injury','Other'];

// Replace the old multi-select checkbox grid with a single-select radio list.
document.querySelector('#emgModal .grid.grid-cols-2').outerHTML=`
<div class="grid grid-cols-1 gap-2" id="symptomGrid">
 ${EMERGENCY_SYMPTOMS.map(s=>`
  <label class="symptom-card flex items-center gap-2 border border-line rounded-lg px-3 py-2 cursor-pointer transition-colors" data-symptom="${s}">
   <input type="radio" name="emergencySymptom" value="${s}" style="accent-color:#008F83">
   <span class="text-sm">${s}</span>
  </label>`).join('')}
 <p id="symptomErr" class="text-xs text-emerg mt-0.5 hidden">Please select a symptom or choose Other.</p>

 <div id="otherSymptomWrap" class="overflow-hidden transition-all duration-300 ease-in-out" style="max-height:0;opacity:0">
  <div class="pt-2">
   <label class="font-semibold text-sm">Please describe your problem:</label>
   <textarea id="otherSymptomInput" rows="3" placeholder="Please describe your symptoms or medical problem" class="mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm"></textarea>
   <p id="otherSymptomErr" class="text-xs text-emerg mt-1 hidden">Please describe your problem.</p>
  </div>
 </div>

 <div class="mt-2"><label class="font-semibold">When did it start?</label><input id="onsetInput" type="text" required placeholder="e.g. 10 minutes ago" class="mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2"></div>
 <div><label class="font-semibold">Current condition</label><select id="conditionInput" required class="mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2"><option>Conscious</option><option>Unconscious</option><option>Difficulty speaking</option><option>Difficulty breathing</option></select></div>
 <div><label class="font-semibold">Upload current report/photo (optional)</label><input id="emgFileInput" type="file" accept=".pdf,.jpg,.jpeg,.png" class="mt-1 w-full text-xs"></div>
 <button class="mt-2 rounded-full bg-emerg text-white py-3 font-bold">Continue →</button>
</div>`;

function updateSymptomCardStyles(){
  document.querySelectorAll('#symptomGrid .symptom-card').forEach(card=>{
    const checked=card.querySelector('input[type="radio"]').checked;
    card.classList.toggle('bg-t1/10',checked);
    card.classList.toggle('border-t1',checked);
    card.classList.toggle('text-t1',checked);
    card.classList.toggle('font-semibold',checked);
  });
}

function toggleOtherField(show){
  const wrap=document.getElementById('otherSymptomWrap');
  const input=document.getElementById('otherSymptomInput');
  if(show){
    wrap.style.opacity='1';
    wrap.style.maxHeight=wrap.scrollHeight+'px';
    requestAnimationFrame(()=>{ wrap.style.maxHeight=wrap.scrollHeight+'px'; }); // recalc once content is laid out
  }else{
    wrap.style.maxHeight='0px';
    wrap.style.opacity='0';
    input.value='';
    document.getElementById('otherSymptomErr').classList.add('hidden');
  }
}

document.querySelectorAll('#symptomGrid input[name="emergencySymptom"]').forEach(radio=>{
  radio.addEventListener('change',()=>{
    updateSymptomCardStyles();
    document.getElementById('symptomErr').classList.add('hidden');
    toggleOtherField(radio.value==='Other');
  });
});

document.getElementById('otherSymptomInput').addEventListener('input',e=>{
  if(e.target.value.trim()) document.getElementById('otherSymptomErr').classList.add('hidden');
});

function openEmg(){
  document.getElementById('emgModal').classList.remove('hidden');
  document.body.style.overflow='hidden';
  icons();
}
function closeEmg(){
  document.getElementById('emgModal').classList.add('hidden');
  document.body.style.overflow='';
}

async function submitEmg(e){
  e.preventDefault();
  const symptomErr=document.getElementById('symptomErr');
  const otherErr=document.getElementById('otherSymptomErr');
  symptomErr.classList.add('hidden');
  otherErr.classList.add('hidden');

  const selected=document.querySelector('#symptomGrid input[name="emergencySymptom"]:checked');
  if(!selected){
    symptomErr.classList.remove('hidden');
    return false;
  }

  const symptom=selected.value;
  let otherSymptom='';
  if(symptom==='Other'){
    otherSymptom=document.getElementById('otherSymptomInput').value.trim();
    if(!otherSymptom){
      otherErr.classList.remove('hidden');
      document.getElementById('otherSymptomInput').focus();
      return false;
    }
  }

  const form=e.currentTarget;
  const submitButton=form.querySelector('button[type="submit"]');
  const formData=new FormData();
  formData.append('whatHappened',document.getElementById('whatHappenedInput').value.trim());
  formData.append('currentSymptoms',symptom==='Other' ? `Other: ${otherSymptom}` : symptom);
  formData.append('whenDidItStart',document.getElementById('onsetInput').value.trim());
  formData.append('currentCondition',document.getElementById('conditionInput').value);
  const report=document.getElementById('emgFileInput').files[0];
  if(report) formData.append('reportPdf',report);

  submitButton.disabled=true;
  try{
    const response=await fetch('/janseva/patient-feature/createEmergency',{
      method:'POST',
      credentials:'same-origin',
      body:formData
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.message || 'Could not create the emergency case.');
    closeEmg();
    form.reset();
    updateSymptomCardStyles();
    toggleOtherField(false);
    showDashboardNotice(data.message || 'Emergency case created successfully.');
  }catch(error){
    showDashboardNotice(error.message || 'Could not reach the server. Please try again.',true);
  }finally{
    submitButton.disabled=false;
  }
  return false;
}

function toggleMedicalDocForm(){
  document.getElementById('medicalDocForm').classList.toggle('hidden');
}

async function submitMedicalDocument(e){
  e.preventDefault();
  const form=e.currentTarget;
  const submitButton=form.querySelector('button[type="submit"]');
  submitButton.disabled=true;
  try{
    const response=await fetch('/janseva/patient-feature/uploadMedicalHistory',{
      method:'POST',
      credentials:'same-origin',
      body:new FormData(form)
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.message || 'Could not upload the medical document.');

    const emptyMessage=document.querySelector('#medicalDocumentsList > p');
    if(emptyMessage) emptyMessage.remove();
    const link=document.createElement('a');
    link.href=data.medicalHistory.reportPdfUrl;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.className='flex items-center justify-between gap-3 rounded-xl bg-soft px-3 py-2 text-sm';
    const title=document.createElement('span');
    title.className='font-semibold';
    title.textContent=data.medicalHistory.title;
    const action=document.createElement('span');
    action.className='text-xs text-t1';
    action.textContent='Open document ↗';
    link.append(title,action);
    document.getElementById('medicalDocumentsList').prepend(link);
    form.reset();
    form.classList.add('hidden');
    showDashboardNotice(data.message || 'Medical document uploaded successfully.');
  }catch(error){
    showDashboardNotice(error.message || 'Could not reach the server. Please try again.',true);
  }finally{
    submitButton.disabled=false;
  }
  return false;
}

function showDashboardNotice(message,isError=false){
  const notice=document.createElement('div');
  notice.setAttribute('role','status');
  notice.textContent=message;
  notice.style.cssText=`position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:${isError?'#B42318':'#263B3A'};color:#fff;padding:.75rem 1.1rem;border-radius:999px;font-size:.85rem;z-index:999;box-shadow:0 10px 25px -10px rgba(0,0,0,.4);max-width:calc(100vw - 2rem);text-align:center`;
  document.body.appendChild(notice);
  setTimeout(()=>notice.remove(),4000);
}

async function loadNearbyHospitals(){
  const container=document.getElementById('nearbyHospitals');
  container.classList.remove('hidden');
  container.textContent='Loading nearby hospitals…';
  try{
    const response=await fetch('/janseva/patient-feature/getHospitals',{credentials:'same-origin'});
    const data=await response.json();
    if(!response.ok) throw new Error(data.message || 'Could not load nearby hospitals.');
    container.replaceChildren();
    if(!data.hospitals.length){
      container.textContent='No hospitals were found in your district.';
      return;
    }
    data.hospitals.forEach(hospital=>{
      const card=document.createElement('article');
      card.className='rounded-2xl border border-line bg-white p-4';
      const name=document.createElement('h3');
      name.className='font-bold';
      name.textContent=hospital.hospitalName;
      const location=document.createElement('p');
      location.className='mt-1 text-sm text-ink2';
      location.textContent=[hospital.address?.city,hospital.address?.district,hospital.address?.state].filter(Boolean).join(', ');
      const services=document.createElement('p');
      services.className='mt-1 text-xs text-ink2';
      services.textContent=`Emergency services: ${(hospital.emergencyServices || []).flat().join(', ') || 'Not listed'}`;
      card.append(name,location,services);
      if(hospital.contacts?.phone){
        const phone=document.createElement('a');
        phone.className='mt-2 inline-block text-sm font-semibold text-t1';
        phone.href=`tel:${hospital.contacts.phone}`;
        phone.textContent=`Call ${hospital.contacts.phone}`;
        card.append(phone);
      }
      container.append(card);
    });
  }catch(error){
    container.textContent=error.message || 'Could not reach the server. Please try again.';
  }
}

document.addEventListener('click',e=>{
  if(e.target.id==='emgModal') closeEmg();
  if(!e.target.closest('#pmenu') && !e.target.closest('button')) document.getElementById('pmenu')?.classList.add('hidden');
});


/* ============================================================
   MY PROFILE + COMPLETE PROFILE MODULE
   ============================================================ */
/* ============================================================
   JanSeva — My Profile + Complete Profile (modular)
   Load AFTER patientDash.js. Reads window.JANSEVA_PATIENT.
   Backend: set CFG.useApi=true once the update route exists.
   ============================================================ */
(()=>{
'use strict';

const CFG={
  useApi:true,                                            // false = local-only (demo); true = POST to backend
  updateUrl:'/janseva/patient-feature/updateProfile',      // receives nested JSON patch
  uploadUrl:'/janseva/patient-feature/uploadMedicalHistory',// existing route
  photoUrl: '/janseva/patient-feature/profilePhoto'       // POST (file field 'profilePhoto') -> {profilePhotoUrl}; DELETE removes
};

/* ---------- state ---------- */
const P=window.JANSEVA_PATIENT||{};
P.profilePhoto = typeof P.profilePhoto==='string'
  ? P.profilePhoto
  : (P.profilePhotoUrl || (P.profilePhoto?.data ? CFG.photoUrl : ''));
P.address=P.address||{}; P.emergencyContact=P.emergencyContact||{}; P.medicalHistory=P.medicalHistory||[];
P.dob=P.dob||P.dateOfBirth;
P.address.pin=P.address.pin||P.address.pincode;
if(P.dob) P.dob=String(P.dob).slice(0,10);

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const has=v=>v!=null&&String(v).trim()!==''&&String(v).trim()!=='Not added';
const get=(o,k)=>k.split('.').reduce((a,b)=>a?.[b],o);
const set=(o,k,v)=>{const ks=k.split('.');ks.slice(0,-1).forEach(x=>o=o[x]=o[x]||{});o[ks.pop()]=v;};
const initials=n=>has(n)?n.trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase():'';
const fmtDate=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});};
const loc=()=>[P.address.city,P.address.state].filter(Boolean).join(', ')||'Location not added';
const age=()=>{
  if(P.dob){const d=new Date(P.dob),n=new Date();if(!isNaN(d)){let a=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))a--;return a;}}
  return window.JANSEVA_AGE;
};
const refreshIcons=()=>{try{icons()}catch(e){}};

function toast(msg,isErr=false){
  const n=document.createElement('div');
  n.setAttribute('role','status');n.textContent=msg;
  n.style.cssText=`position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:${isErr?'#EF5350':'#20A56B'};color:#fff;padding:.75rem 1.1rem;border-radius:999px;font-size:.85rem;font-weight:600;z-index:999;box-shadow:0 10px 25px -10px rgba(0,0,0,.35);max-width:calc(100vw - 2rem);text-align:center`;
  document.body.appendChild(n);setTimeout(()=>n.remove(),3500);
}

/* ---------- completion (computed from real data) ---------- */
function completion(){
  const a=P.address,e=P.emergencyContact;
  const parts=[
    {key:'personal', label:'Personal information',w:20,ok:[P.fullName,P.dob,P.gender,P.mobNo,P.email].every(has)},
    {key:'address',  label:'Address',             w:20,ok:[a.street,a.city,a.state,a.pin].every(has)},
    {key:'blood',    label:'Blood group',         w:15,ok:has(P.bloodGroup)},
    {key:'emergency',label:'Emergency contact',   w:20,ok:[e.fullName,e.relationship,e.mobNo].every(has)},
    {key:'conditions',label:'Medical conditions', w:10,ok:has(P.medicalConditions)},
    {key:'allergies',label:'Allergies',           w:5, ok:has(P.allergies)},
    {key:'meds',     label:'Current medications', w:5, ok:has(P.medications)},
    {key:'docs',     label:'Medical documents',   w:5, ok:P.medicalHistory.some(r=>r.reportPdfUrl)}
  ];
  return {parts,pct:parts.reduce((s,p)=>s+(p.ok?p.w:0),0),by:Object.fromEntries(parts.map(p=>[p.key,p.ok]))};
}
const li=(ok,label)=>`<li class="flex items-center gap-2 ${ok?'text-ok font-semibold':'text-ink2'}"><i class="${ok?'ri-checkbox-circle-fill':'ri-checkbox-blank-circle-line'}" style="font-size:16px"></i>${label}</li>`;

/* ---------- persistence ---------- */
async function save(flat){
  const patch={};Object.entries(flat).forEach(([k,v])=>set(patch,k,v));
  if(CFG.useApi){
    try{
      const r=await fetch(CFG.updateUrl,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});
      const isJson=r.headers.get('content-type')?.includes('application/json');
      const d=isJson?await r.json():null;
      if(!r.ok) throw new Error(d?.message||`Could not save your profile (HTTP ${r.status}).`);
      if(!d) throw new Error('The server returned an unexpected response while saving your profile.');
    }catch(err){toast(err.message||'Could not reach the server. Please try again.',true);return false;}
  }
  Object.entries(flat).forEach(([k,v])=>set(P,k,v));
  syncDashboard();
  return true;
}
const readForm=f=>{const o={};new FormData(f).forEach((v,k)=>{if(typeof v==='string')o[k]=v.trim();});return o;};

/* ---------- dashboard sync (data-bind hooks) ---------- */
function syncDashboard(first=false){
  const c=completion(),e=P.emergencyContact;
  const profileComplete=c.pct===100;
  $('welcomeLayout')?.classList.toggle('lg:grid-cols-[2fr_1fr]',!profileComplete);
  $('welcomeGroup')?.classList.toggle('sm:grid-cols-[1.4fr_1fr]',!profileComplete);
  $('profileCompletionCard')?.classList.toggle('hidden',profileComplete);
  $('welcomeChecklistCard')?.classList.toggle('hidden',profileComplete);
  const vals={
    fullName:P.fullName,initials:initials(P.fullName),firstName:(P.fullName||'').split(/\s+/)[0],
    completion:c.pct+'%',
    bloodGroup:has(P.bloodGroup)?P.bloodGroup:'Not added',
    allergies:has(P.allergies)?P.allergies:'Not added',
    medicalConditions:has(P.medicalConditions)?P.medicalConditions:'Not added',
    medications:has(P.medications)?P.medications:'Not added',
    emergencyName:e.fullName||'No emergency contact',
    emergencyMeta:`${e.relationship||'Relationship not added'} · ${e.mobNo||'Number not added'}`,
    emergencyInitials:initials(e.fullName)||'--'
  };
  document.querySelectorAll('[data-bind]').forEach(el=>{
    const k=el.dataset.bind;
    if(k==='ringSummary') el.innerHTML=`${esc(P.fullName)} · ${esc(age()??'--')} yrs<br>${esc(has(P.bloodGroup)?P.bloodGroup:'Blood group not added')} · ${esc(loc())}`;
    else if(k==='initials') el.innerHTML=P.profilePhoto?`<img src="${esc(P.profilePhoto)}" alt="" class="w-full h-full rounded-full object-cover">`:esc(vals.initials);
    else if(k in vals) el.textContent=vals[k];
  });
  const slot=document.querySelector('[data-bind-photo]');
  if(slot){
    if(slot._orig===undefined) slot._orig=slot.innerHTML;
    slot.innerHTML=P.profilePhoto?`<img src="${esc(P.profilePhoto)}" alt="Patient photo" class="relative w-28 h-28 rounded-full border-4 border-white shadow-lg object-cover">`:slot._orig;
  }
  document.querySelectorAll('.profile-completion-bar').forEach(b=>{b.dataset.completion=c.pct;b.style.width=c.pct+'%';});
  const ring=$('ring');
  if(ring){ring.dataset.completion=c.pct;if(!first)ring.style.strokeDashoffset=188.5*(1-c.pct/100);}
  const lists={
    welcome:[['personal','Account information'],['emergency','Emergency contact'],['blood','Blood group'],['conditions','Medical conditions'],['docs','Medical documents']],
    readiness:[['personal','Personal information completed'],['blood','Blood group added'],['emergency','Emergency contact added'],['allergies','Allergy information added'],['docs','Medical documents added','Medical documents incomplete']]
  };
  document.querySelectorAll('[data-checklist]').forEach(ul=>{
    ul.innerHTML=(lists[ul.dataset.checklist]||[]).map(([k,done,todo])=>li(c.by[k],c.by[k]?done:(todo||done))).join('');
  });
}

/* ---------- views ---------- */
const VIEWS={dashboard:'view-dashboard',profile:'view-profile',complete:'view-complete',medical:'view-medical-history'};
let currentView='dashboard';
const viewHistory=[];
function showView(name,anchor){
  if(name!==currentView){
    viewHistory.push(currentView);
    currentView=name;
  }
  Object.entries(VIEWS).forEach(([k,id])=>$(id)?.classList.toggle('hidden',k!==name));
  document.querySelectorAll('[data-mobile-view]').forEach(button=>{
    if(button.dataset.mobileView===name) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  $('mmenu')?.classList.add('hidden');$('pmenu')?.classList.add('hidden');
  if(name==='profile') renderProfile();
  if(name==='complete') renderWizard();
  if(name==='medical') window.JanSevaMedicalHistory?.render();
  refreshIcons();
  if(anchor&&$(anchor)) $(anchor).scrollIntoView({behavior:'smooth',block:'start'});
  else window.scrollTo({top:0});
}

/* ---------- field definitions ---------- */
const BLOOD=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const REL=['Father','Mother','Brother','Sister','Spouse','Guardian','Other'];
const PHONE='[0-9+\\s\\-]{10,15}';
const PERSONAL=[
  {name:'fullName',label:'Full Name',req:1},
  {name:'dob',label:'Date of Birth',type:'date',req:1},
  {name:'gender',label:'Gender',type:'select',options:['Male','Female','Other'],req:1},
  {name:'mobNo',label:'Mobile Number',type:'tel',req:1,pattern:PHONE,ph:'+91 XXXXX XXXXX'},
  {name:'email',label:'Email Address',type:'email',req:1,span:1}
];
const ADDRESS=[
  {name:'address.street',label:'House / Street',req:1,span:1},
  {name:'address.city',label:'City',req:1},
  {name:'address.state',label:'State',req:1},
  {name:'address.pin',label:'PIN Code',req:1,pattern:'[0-9]{6}',ph:'6-digit PIN'}
];
const EMERGENCY=[
  {name:'emergencyContact.fullName',label:'Full Name',req:1},
  {name:'emergencyContact.relationship',label:'Relationship',type:'select',options:REL,req:1},
  {name:'emergencyContact.mobNo',label:'Mobile Number',type:'tel',req:1,pattern:PHONE},
  {name:'emergencyContact.email',label:'Email (optional)',type:'email'}
];
const UPLOAD=[
  {name:'title',label:'Document Name',req:1,span:1},
  {name:'hospitalName',label:'Hospital / Clinic',span:1},
  {name:'hospitalLocation',label:'Location',span:1},
  {name:'reportPdf',label:'File (PDF, JPG, PNG)',type:'file',req:1,span:1}
];

const C='mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:outline-none focus:border-t1';
function fieldHTML(f,raw){
  const v=has(raw)?raw:'',req=f.req?'required':'';
  let ctl;
  if(f.type==='select') ctl=`<select name="${f.name}" ${req} class="${C}"><option value="">Select</option>${f.options.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
  else if(f.type==='textarea') ctl=`<textarea name="${f.name}" rows="2" placeholder="${esc(f.ph||'')}" class="${C}">${esc(v)}</textarea>`;
  else if(f.type==='file') ctl=`<input type="file" name="${f.name}" ${req} accept=".pdf,.jpg,.jpeg,.png" class="mt-1 w-full text-xs">`;
  else ctl=`<input type="${f.type||'text'}" name="${f.name}" value="${esc(v)}" ${req} ${f.pattern?`pattern="${f.pattern}"`:''} ${f.type==='date'?`max="${new Date().toISOString().slice(0,10)}"`:''} maxlength="150" placeholder="${esc(f.ph||'')}" class="${C}">`;
  return `<div class="${f.span?'sm:col-span-2':''}"><label class="text-sm font-semibold">${f.label}${f.req?' <span class="text-t1">*</span>':''}</label>${ctl}</div>`;
}

/* ---------- modal ---------- */
let modalSubmit=null;
function openModal({title,sub,fields,label='Save Changes',onSubmit}){
  const m=$('pfModal');
  m.innerHTML=`<div class="max-w-lg mx-auto my-8 bg-white rounded-3xl border border-line p-7 relative">
    <button type="button" data-action="close-modal" aria-label="Close" class="absolute top-5 right-5 text-ink2"><i class="ri-close-line" style="font-size:22px"></i></button>
    <h2 class="text-xl font-extrabold">${title}</h2>${sub?`<p class="text-xs text-ink2 mt-1">${sub}</p>`:''}
    <form id="pfModalForm" class="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
      ${fields.map(f=>fieldHTML(f,get(P,f.name))).join('')}
      <div class="sm:col-span-2 flex justify-end gap-3 mt-2">
        <button type="button" data-action="close-modal" class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">Cancel</button>
        <button type="submit" class="btn rounded-full bg-t1 text-white px-5 py-2.5 text-sm font-semibold">${label}</button>
      </div></form></div>`;
  modalSubmit=onSubmit;m.classList.remove('hidden');document.body.style.overflow='hidden';
}
function closeModal(){$('pfModal').classList.add('hidden');$('pfModal').innerHTML='';document.body.style.overflow='';}

function done(msg){
  if(!$('view-profile').classList.contains('hidden')) renderProfile();
  closeModal();toast(msg);
}
const editProfile=()=>openModal({title:'Edit Profile',sub:'Update your personal details and address.',fields:[...PERSONAL,...ADDRESS],
  onSubmit:async f=>{if(await save(readForm(f)))done('Profile updated successfully.');}});
const editEmergency=()=>openModal({title:'Edit Emergency Contact',sub:'This person is contacted if you need urgent care.',fields:EMERGENCY,
  onSubmit:async f=>{if(await save(readForm(f)))done('Profile updated successfully.');}});
const uploadDoc=()=>openModal({title:'Upload Document',sub:'Add a report or record to your medical documents.',fields:UPLOAD,label:'Upload Document',
  onSubmit:async f=>{
    let rec;
    if(CFG.useApi){
      try{
        const r=await fetch(CFG.uploadUrl,{method:'POST',credentials:'same-origin',body:new FormData(f)});
        const d=await r.json();if(!r.ok) throw new Error(d.message||'Could not upload the document.');
        rec=d.medicalHistory;
      }catch(err){toast(err.message||'Could not reach the server. Please try again.',true);return;}
    }else{
      const o=readForm(f),file=f.reportPdf.files[0];
      rec={title:o.title,hospitalName:o.hospitalName,hospitalLocation:o.hospitalLocation,reportPdfUrl:URL.createObjectURL(file),createdAt:new Date().toISOString()};
    }
    P.medicalHistory.unshift(rec);
    const list=$('medicalDocumentsList');
    if(list){
      list.querySelector(':scope > p')?.remove();
      const a=document.createElement('a');
      a.href=rec.reportPdfUrl;a.target='_blank';a.rel='noopener noreferrer';
      a.className='flex items-center justify-between gap-3 rounded-xl bg-soft px-3 py-2 text-sm';
      a.innerHTML=`<span class="font-semibold">${esc(rec.title)}</span><span class="text-xs text-t1">Open document ↗</span>`;
      list.prepend(a);
    }
    syncDashboard();done('Document uploaded successfully.');
  }});

/* ---------- MY PROFILE ---------- */
const card=(id,title,action,body)=>`<div id="${id}" class="card rounded-3xl bg-card border border-line p-6"><div class="flex justify-between items-center gap-3"><h3 class="font-extrabold">${title}</h3>${action||''}</div><div class="mt-4">${body}</div></div>`;
const fld=(l,v)=>`<div><p class="text-xs text-ink2">${l}</p><p class="font-semibold text-sm mt-0.5 break-words">${has(v)?esc(v):'<span class="text-ink2 font-normal">Not added</span>'}</p></div>`;
const hcard=(icon,l,v)=>`<div class="card rounded-2xl bg-card border border-line p-5 flex items-center gap-3"><div class="w-11 h-11 rounded-xl bg-t1/10 text-t1 grid place-items-center shrink-0"><i class="${icon}" style="font-size:26px"></i></div><div class="min-w-0"><p class="text-xs text-ink2">${l}</p><p class="font-extrabold break-words">${has(v)?esc(v):'Not added'}</p></div></div>`;

function renderProfile(){
  const c=completion(),e=P.emergencyContact,a=P.address,docs=P.medicalHistory;
  const sub=[age()!=null?`${age()} Years`:'',P.gender].filter(Boolean).join(' · ');
  const personal=`<div class="grid sm:grid-cols-2 gap-4">${fld('Full Name',P.fullName)}${fld('Date of Birth',fmtDate(P.dob))}${fld('Age',age()!=null?age()+' years':'')}${fld('Gender',P.gender)}${fld('Mobile Number',P.mobNo)}${fld('Email Address',P.email)}</div>
    <p class="text-xs font-bold text-ink2 mt-5 mb-3">Address</p>
    <div class="grid sm:grid-cols-2 gap-4">${fld('House / Street',a.street)}${fld('City',a.city)}${fld('State',a.state)}${fld('PIN Code',a.pin)}</div>`;
  const health=`<div class="grid sm:grid-cols-2 gap-4">${hcard('ri-a-b','Blood Group',P.bloodGroup)}${hcard('ri-spy-line','Allergies',P.allergies)}${hcard('ri-file-history-fill','Medical Conditions',P.medicalConditions)}${hcard('ri-medicine-bottle-line','Current Medications',P.medications)}</div>`;
  const emergency=has(e.fullName)
    ?`<div class="flex items-center gap-3"><div class="w-12 h-12 rounded-full bg-t1/10 text-t1 grid place-items-center font-bold">${esc(initials(e.fullName))}</div><div><p class="font-semibold">${esc(e.fullName)}</p><p class="text-xs text-ink2">${esc(e.relationship||'Relationship not added')}</p></div></div>
      <div class="grid gap-3 mt-4">${fld('Phone Number',e.mobNo)}${fld('Email',e.email)}</div>`
    :`<p class="text-sm text-ink2">No emergency contact added yet.</p>`;
  const history=docs.length
    ?`<ol class="relative border-l-2 border-line pl-5 space-y-4">${docs.map(r=>`<li><span class="absolute -left-[7px] w-3 h-3 rounded-full bg-t1"></span><p class="font-semibold text-sm">${esc(r.title)}</p><p class="text-xs text-ink2">${esc(r.hospitalName||'Healthcare provider not specified')}</p><p class="text-xs text-ink2">${esc(r.hospitalLocation||'Location not specified')}${fmtDate(r.date||r.createdAt)?' · '+fmtDate(r.date||r.createdAt):''}</p></li>`).join('')}</ol>`
    :`<p class="text-sm text-ink2">No medical history added. Your medical records will appear here.</p>`;
  const docList=docs.filter(r=>r.reportPdfUrl).length
    ?`<div class="grid sm:grid-cols-2 gap-3">${docs.filter(r=>r.reportPdfUrl).map(r=>`<div class="rounded-2xl bg-soft border border-line p-4 flex flex-col gap-1"><p class="font-semibold text-sm">${esc(r.title)}</p><p class="text-xs text-ink2">${esc(r.hospitalName||'Clinic not specified')}</p><p class="text-xs text-ink2">${esc(r.hospitalLocation||'Location not specified')}${fmtDate(r.date||r.createdAt)?' · Uploaded '+fmtDate(r.date||r.createdAt):''}</p><a href="${esc(r.reportPdfUrl)}" target="_blank" rel="noopener noreferrer" class="text-t1 text-sm font-bold mt-2">View Document →</a></div>`).join('')}</div>`
    :`<p class="text-sm text-ink2">No medical documents uploaded yet.</p>`;

  $('view-profile').innerHTML=`<div class="grid gap-5">
   <div class="flex flex-wrap items-start justify-between gap-3">
    <div><h1 class="text-2xl font-extrabold">My Profile</h1><p class="text-sm text-ink2 mt-1">Manage your personal and health information.</p></div>
    <button data-action="edit-profile" class="btn rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2"><i class="ri-edit-line"></i>Edit Profile</button>
   </div>
   <div class="card rounded-3xl bg-gradient-to-br from-t3/15 to-soft border border-line p-6 grid md:grid-cols-[1fr_auto] gap-6 items-center">
    <div class="flex items-center gap-5">
     <div class="relative shrink-0">
      <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-t1 text-white grid place-items-center text-2xl font-extrabold border-4 border-white shadow-lg overflow-hidden">${P.profilePhoto?`<img src="${esc(P.profilePhoto)}" alt="Profile photo" class="w-full h-full object-cover">`:esc(initials(P.fullName)||'--')}</div>
      <button type="button" data-action="change-photo" aria-label="Change profile photo" class="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white border border-line text-t1 grid place-items-center shadow"><i class="ri-camera-line"></i></button>
      <input id="pfPhotoInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden">
     </div>
     <div class="min-w-0">
      <h2 class="text-2xl font-extrabold break-words">${esc(P.fullName||'')}</h2>
      <span class="inline-block mt-1 rounded-full bg-t1/10 text-t1 text-xs font-bold px-3 py-1">Patient</span>
      <p class="text-sm text-ink2 mt-2">${esc(sub||'Age and gender not added')}</p>
      <p class="text-sm text-ink2 mt-0.5"><b class="text-ink">${esc(has(P.bloodGroup)?P.bloodGroup:'Blood group not added')}</b> · ${esc(loc())}</p>
      ${P.profilePhoto?'<button type="button" data-action="remove-photo" class="text-xs text-ink2 underline mt-2">Remove photo</button>':''}
     </div>
    </div>
    <div class="md:w-56">
     <div class="flex justify-between text-xs font-bold"><span class="text-ink2">Profile completion</span><span class="text-t1">${c.pct}% Complete</span></div>
     <div class="mt-2 h-2 bg-white rounded-full overflow-hidden"><div class="h-full bg-t1 rounded-full" style="width:${c.pct}%"></div></div>
    </div>
   </div>
   <div class="grid lg:grid-cols-[2fr_1fr] gap-5 items-start">
    <div class="grid gap-5">
     ${card('pf-personal','Personal Information','<button data-action="edit-profile" class="text-t1 text-sm font-bold">Edit</button>',personal)}
     ${card('pf-health','Health Information','<button data-action="complete" class="text-t1 text-sm font-bold">Update</button>',health)}
     ${card('pf-history','Medical History','',history)}
     ${card('pf-docs','Medical Documents','<button data-action="upload-doc" class="text-t1 text-sm font-bold">+ Upload Document</button>',docList)}
    </div>
    <div class="grid gap-5">
     ${card('pf-emergency','Emergency Contact','',emergency+`<button data-action="edit-emergency" class="btn mt-4 w-full rounded-full bg-t1 text-white py-2.5 text-sm font-semibold">Edit Emergency Contact</button>`)}
     ${card('pf-complete','Profile Completion',`<span class="font-extrabold text-t1">${c.pct}%</span>`,
       `<div class="h-2 bg-soft rounded-full overflow-hidden"><div class="h-full bg-t1 rounded-full" style="width:${c.pct}%"></div></div>
        <ul class="mt-3 text-sm grid gap-1.5">${c.parts.map(p=>li(p.ok,p.label)).join('')}</ul>
        ${c.pct<100?'<button data-action="complete" class="btn mt-4 w-full rounded-full bg-t1 text-white py-2.5 text-sm font-semibold">Complete Profile →</button>':''}`)}
    </div>
   </div>
   <div class="card rounded-3xl bg-soft border border-line p-6 flex flex-wrap items-center justify-between gap-4">
    <div class="max-w-xl"><h3 class="font-extrabold">Your Health Information</h3><p class="text-sm text-ink2 mt-1">JanSeva is designed around controlled access to relevant health information.</p></div>
    <div class="flex flex-wrap gap-3"><button class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">Privacy Settings</button><button class="rounded-full bg-t1 text-white px-5 py-2.5 text-sm font-semibold">View Access Information</button></div>
   </div>
  </div>`;
}

/* ---------- COMPLETE PROFILE FLOW ---------- */
let step=0;
const STEPS=[
  {title:'Complete Your Profile',sub:'Add your information so JanSeva can provide faster and safer emergency care.',name:'Personal Information',fields:PERSONAL},
  {title:'Your Address',sub:'Used to connect you with nearby hospitals.',name:'Address',fields:ADDRESS},
  {title:'Health Information',sub:'Helps care teams treat you safely.',name:'Health Information',health:true},
  {title:'Emergency Contact',sub:'Someone we can reach if you need urgent care.',name:'Emergency Contact',fields:EMERGENCY}
];
function healthHTML(){
  const al=P.allergies,type=!has(al)?'':(al==='No known allergies'?al:'Other');
  return fieldHTML({name:'bloodGroup',label:'Blood Group',type:'select',options:BLOOD,req:1,span:1},P.bloodGroup)
   +`<div class="sm:col-span-2"><label class="text-sm font-semibold">Allergies <span class="text-t1">*</span></label>
     <select id="allergyType" name="allergyType" required class="${C}"><option value="">Select</option>${['No known allergies','Other'].map(o=>`<option ${o===type?'selected':''}>${o}</option>`).join('')}</select>
     <div id="allergyOther" class="${type==='Other'?'':'hidden'} mt-2"><input name="allergies" ${type==='Other'?'required':''} value="${type==='Other'?esc(al):''}" placeholder="e.g. Penicillin" class="${C}"></div></div>`
   +fieldHTML({name:'medicalConditions',label:'Medical Conditions',type:'textarea',ph:'e.g. Hypertension (leave blank if none)',span:1},P.medicalConditions)
   +fieldHTML({name:'medications',label:'Current Medications',type:'textarea',ph:'e.g. Amlodipine 5mg (leave blank if none)',span:1},P.medications);
}
function renderWizard(){
  const host=$('view-complete');
  if(step>=STEPS.length) return renderSuccess();
  const s=STEPS[step],last=step===STEPS.length-1;
  host.innerHTML=`<div class="max-w-2xl mx-auto grid gap-5">
   <div class="card rounded-3xl bg-card border border-line p-6 sm:p-8">
    <div class="flex items-center justify-between text-xs font-bold"><span class="text-t1">Step ${step+1} of ${STEPS.length}</span><span class="text-ink2">${s.name}</span></div>
    <div class="mt-2 grid grid-cols-4 gap-2">${STEPS.map((_,i)=>`<div class="h-2 rounded-full ${i<=step?'bg-t1':'bg-sec'}"></div>`).join('')}</div>
    <h1 class="text-2xl font-extrabold mt-6">${s.title}</h1><p class="text-sm text-ink2 mt-1">${s.sub}</p>
    <form id="wizForm" class="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
     ${s.health?healthHTML():s.fields.map(f=>fieldHTML(f,get(P,f.name))).join('')}
     <div class="sm:col-span-2 flex items-center justify-between gap-3 mt-2">
      ${step>0?'<button type="button" data-action="wiz-back" class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">← Back</button>':'<span></span>'}
      <button type="submit" class="btn rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold">${last?'Complete Profile':'Continue →'}</button>
     </div>
    </form>
   </div>
   <p class="text-center text-xs text-t1 font-semibold underline cursor-pointer" data-action="dashboard">Skip for now</p>
  </div>`;
  window.scrollTo({top:0});
}
async function wizNext(form){
  const o=readForm(form);
  if('allergyType' in o){ if(o.allergyType==='No known allergies') o.allergies='No known allergies'; delete o.allergyType; }
  if(!await save(o)) return;
  step++;renderWizard();
}
function renderSuccess(){
  const c=completion();
  const items=[['personal','Personal Information'],['address','Address'],['blood','Blood Group'],['emergency','Emergency Contact'],['conditions','Health Information']];
  $('view-complete').innerHTML=`<div class="max-w-lg mx-auto card rounded-3xl bg-card border border-line p-8 text-center">
   <div class="text-4xl">🎉</div>
   <h1 class="text-2xl font-extrabold mt-3">Profile Completed</h1>
   <p class="text-sm text-ink2 mt-1">Your JanSeva health profile is now ready.</p>
   <div class="mt-6 flex items-center justify-center gap-4">
    <svg width="70" height="70" viewBox="0 0 70 70"><circle cx="35" cy="35" r="30" fill="none" stroke="#E5F2EF" stroke-width="8"/><circle cx="35" cy="35" r="30" fill="none" stroke="#008F83" stroke-width="8" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="${188.5*(1-c.pct/100)}" transform="rotate(-90 35 35)"/></svg>
    <div class="text-left"><p class="text-xs font-bold text-ink2">Profile Completion</p><p class="text-2xl font-extrabold">${c.pct}%</p></div>
   </div>
   <ul class="mt-6 text-sm grid gap-2 text-left max-w-xs mx-auto">${items.map(([k,l])=>li(c.by[k]||(k==='conditions'&&c.by.allergies),l)).join('')}</ul>
   ${c.pct<100?`<p class="text-xs text-ink2 mt-4">Upload a medical document to reach 100%.</p>`:''}
   <div class="mt-6 flex flex-wrap justify-center gap-3">
    ${c.pct<100?'<button data-action="upload-doc" class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">+ Upload Document</button>':''}
    <button data-action="dashboard" class="btn rounded-full bg-t1 text-white px-6 py-2.5 text-sm font-semibold">Go to Dashboard →</button>
   </div></div>`;
}
const startWizard=()=>{step=0;showView('complete');};







/* ---------- Profile Photo Upload ---------- */

async function uploadPhoto(file) {
  if (!file) {
    return;
  }

  // Validate image type
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
    toast(
      'Please choose a PNG, JPG or WebP image.',
      true
    );
    return;
  }

  // Validate image size: maximum 2 MB
  if (file.size > 2 * 1024 * 1024) {
    toast('Photo must be under 2 MB.', true);
    return;
  }

  // Upload photo to the backend
  if (CFG.useApi) {
    try {
      const fd = new FormData();

      fd.append('profilePhoto', file);

      const response = await fetch(CFG.photoUrl, {
        method: 'POST',
        credentials: 'same-origin',
        body: fd
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not upload the photo.'
        );
      }

      // Set the saved photo URL
      const baseUrl =
        data.profilePhotoUrl || CFG.photoUrl;

      P.profilePhoto =
        baseUrl +
        (baseUrl.includes('?') ? '&' : '?') +
        't=' + Date.now();

    } catch (error) {
      toast(
        error.message || 'Could not upload the photo.',
        true
      );
      return;
    }
  } else {
    // Show local preview when API is disabled
    if (
      P.profilePhoto &&
      P.profilePhoto.startsWith('blob:')
    ) {
      URL.revokeObjectURL(P.profilePhoto);
    }

    P.profilePhoto = URL.createObjectURL(file);
  }

  // Refresh dashboard and profile
  syncDashboard();
  renderProfile();

  toast('Profile photo updated.');
}


/* ---------- Remove Profile Photo ---------- */

async function removePhoto() {
  // Remove photo from the backend
  if (CFG.useApi) {
    try {
      const response = await fetch(CFG.photoUrl, {
        method: 'DELETE',
        credentials: 'same-origin'
      });

      if (!response.ok) {
        const data = await response.json().catch(
          () => ({})
        );

        throw new Error(
          data.message || 'Could not remove the photo.'
        );
      }

    } catch (error) {
      toast(
        error.message || 'Could not remove the photo.',
        true
      );
      return;
    }
  } else {
    // Release local preview memory
    if (
      P.profilePhoto &&
      P.profilePhoto.startsWith('blob:')
    ) {
      URL.revokeObjectURL(P.profilePhoto);
    }
  }

  // Clear the photo
  P.profilePhoto = '';

  // Refresh dashboard and profile
  syncDashboard();
  renderProfile();

  toast('Profile photo removed.');
}

/* ---------- event wiring ---------- */
const ACTIONS={
  back:()=>{
    if($('emgModal')&&!$('emgModal').classList.contains('hidden')) return closeEmg();
    const previousView=viewHistory.pop();
    if(previousView) showView(previousView);
    else window.history.back();
  },
  logout:async()=>{
    try{
      const response=await fetch('/janseva/patient-auth/logout',{
        method:'POST',
        credentials:'same-origin'
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.message||'Could not log out.');
      window.location.replace('/');
    }catch(error){
      window.alert(error.message||'Could not log out. Please try again.');
    }
  },
  'edit-profile':editProfile,'edit-emergency':editEmergency,'upload-doc':uploadDoc,
  'close-modal':closeModal,'dashboard':()=>showView('dashboard'),'profile':()=>showView('profile'),
  documents:()=>showView('profile','pf-docs'),'medical':()=>showView('medical'),'emergency':openEmg,
  'change-photo':()=>$('pfPhotoInput')?.click(),'remove-photo':removePhoto,
  'complete':startWizard,'wiz-back':()=>{step=Math.max(0,step-1);renderWizard();}
};
const NAV={
  'Dashboard':['dashboard'],'My Profile':['profile'],'My Health':['profile','pf-health'],
  'Medical History':['medical'],'Documents':['profile','pf-docs'],
  'Emergency Contacts':['profile','pf-emergency'],'View Full Health Profile →':['profile','pf-health']
};

document.addEventListener('click',e=>{
  if(e.target.id==='pfModal') return closeModal();
  const a=e.target.closest('[data-action],a,button');
  if(!a) return;
  const act=a.dataset.action;
  if(act) return ACTIONS[act]?.();
  if(a.closest('#view-profile,#view-complete,#pfModal')) return;
  const text=a.textContent.replace(/\s+/g,' ').trim();
  if(/^Complete (My )?Profile/.test(text)) return startWizard();
  if(a.closest('aside,#mmenu,#pmenu,#mobileBottomNav,main')&&NAV[text]) showView(...NAV[text]);
});
document.addEventListener('submit',async e=>{
  const form=e.target;
  if(form.id==='wizForm'){
    e.preventDefault();
    await wizNext(form);
  }else if(form.id==='pfModalForm'){
    e.preventDefault();
    const button=form.querySelector('[type=submit]');
    button.disabled=true;
    try{await modalSubmit?.(form);}finally{button.disabled=false;}
  }
});
document.addEventListener('change',e=>{
  if(e.target.id==='pfPhotoInput'){
    const file=e.target.files[0];
    e.target.value='';
    if(file) uploadPhoto(file);
    return;
  }
  if(e.target.id!=='allergyType') return;
  const show=e.target.value==='Other',wrap=$('allergyOther');
  wrap.classList.toggle('hidden',!show);
  wrap.querySelector('input').required=show;
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('pfModal').classList.contains('hidden')) closeModal();
});

syncDashboard(true);
window.JanSevaProfile={showView,startWizard,getPatient:()=>P,completion};
})();
