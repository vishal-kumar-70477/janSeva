function icons(){try{lucide.createIcons()}catch(e){}}
icons();
document.querySelectorAll('.reveal').forEach(el=>el.classList.add('pre'));
setTimeout(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.remove('pre')),900);

/* ---------------- Illustrated portrait avatars (no external images allowed here) ---------------- */
const SKIN=['#E7B08A','#D89A72','#C88A5E','#F0C29A'];
const HAIR=['#3B2A22','#22201D','#5B3A29','#171412'];
const TOP=['#008F83','#16A394','#667573','#006F68','#F4A340'];
function personIcon(seed, gender, size){
  size=size||38;
  let h=0; for(const c of seed) h=(h*31+c.charCodeAt(0))>>>0;
  const skin=SKIN[h%SKIN.length], hair=HAIR[(h>>2)%HAIR.length], top=TOP[(h>>4)%TOP.length];
  const hairPath = gender==='F'
    ? `<path d="M34 40c0-16 10-28 26-28s26 12 26 28c0 6-2 10-2 10s-4-16-24-16-24 16-24 16-2-4-2-10Z" fill="${hair}"/><path d="M30 46c-2 10-2 22 2 30l4-2c-3-8-4-18-2-26Z" fill="${hair}"/><path d="M90 46c2 10 2 22-2 30l-4-2c3-8 4-18 2-26Z" fill="${hair}"/>`
    : `<path d="M36 40c0-15 9-26 24-26s24 11 24 26c-4-2-7-9-7-9s-6 7-17 7-16-7-16-7-4 7-8 9Z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="rounded-full shrink-0" style="background:#EEF7F5">
    <circle cx="60" cy="54" r="22" fill="${skin}"/>
    ${hairPath}
    <path d="M18 118c4-24 20-38 42-38s38 14 42 38Z" fill="${top}"/>
    <path d="M48 82h24l-3 9-9 5-9-5Z" fill="#F9FCFB"/>
  </svg>`;
}

const readiness=[
 {ic:'bed',l:'Emergency Bed',v:'Available',ok:1},{ic:'heart-pulse',l:'ICU Bed',v:'Available',ok:1},
 {ic:'building-2',l:'Emergency Dept.',v:'Ready',ok:1},{ic:'user-round-check',l:'Doctor',v:'Dr. Anil Kumar',ok:1},
 {ic:'users',l:'Specialist',v:'Cardiologist Available',ok:1},{ic:'scissors',l:'OT',v:'Available',ok:1},
];
document.querySelector('main div.grid.sm\\:grid-cols-3.lg\\:grid-cols-6').innerHTML=readiness.map(r=>`
 <div class="rounded-2xl bg-ok/8 border border-ok/20 p-3 flex items-center gap-2"><div class="w-8 h-8 rounded-lg bg-white grid place-items-center text-ok"><i data-lucide="${r.ic}" style="width:15px"></i></div><div><p class="text-[11px] text-ink2">${r.l}</p><p class="font-bold text-xs">${r.v}</p></div></div>`).join('');

const beds=[{l:'Emergency Beds',a:8,t:12},{l:'ICU Beds',a:6,t:10},{l:'General Beds',a:24,t:40},{l:'Isolation Beds',a:4,t:8}];
document.getElementById('bedsBody').innerHTML=beds.map(b=>`<div><div class="flex justify-between text-sm"><span class="font-semibold">${b.l}</span><span class="font-bold">${b.a} / ${b.t} Available</span></div><div class="bar mt-1"><span style="width:${Math.round(b.a/b.t*100)}%"></span></div></div>`).join('');

const docs=[{n:'Dr. Anil Kumar',s:'Emergency Medicine',st:'Available',c:3},{n:'Dr. Priya Singh',s:'Cardiologist',st:'Available',c:2},{n:'Dr. Rahul Verma',s:'Neurologist',st:'Busy',c:5}];
document.getElementById('docsBody').innerHTML=docs.map(d=>`<div class="flex items-center justify-between"><div class="flex items-center gap-3">${personIcon(d.n,d.n.includes('Priya')?'F':'M',38)}<div><p class="font-semibold text-sm">${d.n}</p><p class="text-xs text-ink2">${d.s}</p></div></div><div class="text-right"><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${d.st==='Available'?'bg-ok/15 text-ok':'bg-warn/20 text-warn'}">${d.st}</span><p class="text-[10px] text-ink2 mt-1">${d.c} cases</p></div><button class="rounded-full border border-line text-xs font-semibold px-3 py-1.5 ml-2">Assign</button></div>`).join('');

const ambs=[{n:'#108',p:'Rahul Sharma',eta:'8 min'},{n:'#214',p:'Sita Devi',eta:'12 min'},{n:'#332',p:'Aman Kumar',eta:'20 min'}];
document.getElementById('ambBody').innerHTML=ambs.map(a=>`<div class="flex items-center justify-between"><div><p class="font-semibold text-sm flex items-center gap-1.5"><i data-lucide="truck" style="width:14px" class="text-t1"></i>Ambulance ${a.n}</p><p class="text-xs text-ink2">Patient: ${a.p} · ETA ${a.eta}</p></div><button class="rounded-full border border-line text-xs font-semibold px-3 py-1.5">Track</button></div>`).join('');

const notifs=[{m:'New emergency patient incoming',t:'10:15 AM'},{m:'ICU bed reserved for Rahul Sharma',t:'10:17 AM'},{m:'Doctor assigned to Case JAN-EMG-1024',t:'10:18 AM'},{m:'Ambulance arriving in 8 minutes',t:'10:18 AM'}];
document.getElementById('notifBody').innerHTML=notifs.map(n=>`<li class="flex gap-2"><span class="w-2 h-2 rounded-full bg-t1 mt-1.5 shrink-0"></span><div><p class="font-semibold">${n.m}</p><p class="text-ink2">${n.t}</p></div></li>`).join('');
icons();

document.addEventListener('click',e=>{if(!e.target.closest('#pmenu')&&!e.target.closest('button'))document.getElementById('pmenu')?.classList.add('hidden')});
document.addEventListener('click',async e=>{
 const logoutButton=e.target.closest('[data-logout]');
 if(!logoutButton) return;
 logoutButton.disabled=true;
 try{
   const response=await fetch('/janseva/hospital/auth/logout',{
     method:'POST',
     credentials:'same-origin'
   });
   const data=await response.json();
   if(!response.ok) throw new Error(data.message||'Could not log out.');
   sessionStorage.removeItem('janseva_hospital_token');
   window.location.replace('/');
 }catch(error){
   logoutButton.disabled=false;
   window.alert(error.message||'Could not log out. Please try again.');
 }
});

/* ---------------- Backend service layer ---------------- */
const AUTH_TOKEN_KEY='janseva_hospital_token'; // set via sessionStorage after /hospital/login — never localStorage for credentials
const HospitalAPI={
 base:'/hospital',
 async _get(path){ /* TODO: replace with real fetch once endpoint exists */
   const res=await fetch(this.base+path,{headers:{Authorization:'Bearer '+sessionStorage.getItem(AUTH_TOKEN_KEY)}});
   if(!res.ok) throw new Error('Request failed: '+path);
   return res.json();
 },
 getProfile(){ return this._get('/profile'); },          // GET /hospital/profile
 getDashboard(){ return this._get('/dashboard'); },        // GET /hospital/dashboard
 getEmergencyCases(){ return this._get('/emergency-cases'); }, // GET /hospital/emergency-cases
 getCase(id){ return this._get('/emergency-cases/'+id); }, // GET /hospital/emergency-cases/:caseId
 getBeds(){ return this._get('/beds'); },                  // GET /hospital/beds
 async _doctorRequest(path, options){
   const res=await fetch('/janseva/doctor/feature'+path,{credentials:'same-origin',...options});
   const body=await res.json().catch(()=>({}));
   if(!res.ok) throw new Error(body.message||'Doctor request failed.');
   return body;
 },
 getDoctors(){ return this._doctorRequest('/getDoctors'); },
 getDepartments(){ return this._get('/departments'); },    // GET /hospital/departments
 getAmbulances(){ return this._get('/ambulances'); },       // GET /hospital/ambulances
 getNotifications(){ return this._get('/notifications'); },// GET /hospital/notifications
 addDoctor(payload){
   return this._doctorRequest('/createDoctor',{
     method:'POST',
     headers:{'Content-Type':'application/json'},
     body:JSON.stringify(payload),
   });
 },
 updateDoctor(id,payload,photoFile,photoRemoved){
   const body=new FormData();
   body.append('doctorData',JSON.stringify(payload));
   body.append('photoRemoved',String(photoRemoved));
   if(photoFile) body.append('profilePhoto',photoFile);
   return this._doctorRequest('/doctors/'+encodeURIComponent(id),{
     method:'PATCH',
     body,
   });
 },
};
/* When these endpoints are live, fetch and populate #wHospName / #hdrHospName / #hdrHospId / #sbHospName
   from HospitalAPI.getProfile() instead of the hardcoded demo strings above. */


/* ============================================================
   DOCTORS & SPECIALISTS  +  DEPARTMENTS
   ============================================================ */

const DEPARTMENTS=[
 {key:'cardiology',      name:'Cardiology',       icon:'heart-pulse'},
 {key:'neurology',       name:'Neurology',        icon:'brain'},
 {key:'orthopedics',     name:'Orthopedics',      icon:'bone'},
 {key:'pediatrics',      name:'Pediatrics',       icon:'baby'},
 {key:'dermatology',     name:'Dermatology',      icon:'sparkles'},
 {key:'general-medicine',name:'General Medicine', icon:'stethoscope'},
];
let DEMO_DOCTORS=[];
let doctorNotice='';

function deptName(key){ const d=DEPARTMENTS.find(x=>x.key===key); return d?d.name:key; }
function deptIcon(key){ const d=DEPARTMENTS.find(x=>x.key===key); return d?d.icon:'building'; }
function doctorsInDept(key){ return DEMO_DOCTORS.filter(d=>d.dept===key); }
function isSpecialist(d){ return !/general physician/i.test(d.spec); }
const DOCTOR_DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function escapeHTML(value){
  return String(value??'').replace(/[&<>"']/g,character=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;',
  })[character]);
}
function inlineJSString(value){
  return escapeHTML(JSON.stringify(String(value)).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029'));
}

function mapDoctorRecord(doctor){
  const departmentValue=String(doctor.department||'');
  const department=DEPARTMENTS.find(item=>
    item.key===departmentValue.toLowerCase() ||
    item.name.toLowerCase()===departmentValue.toLowerCase()
  );
  const availability=Array.isArray(doctor.availability)?doctor.availability:[];
  const firstAvailability=availability[0]||{};
  return {
    id:doctor.registrationNumber||doctor.doctorId||doctor._id,
    name:doctor.fullName,
    email:doctor.email||'',
    phone:doctor.phone||'',
    g:doctor.gender==='Female'?'F':'M',
    dept:department?department.key:departmentValue.toLowerCase().replace(/\s+/g,'-'),
    spec:doctor.specialization,
    qualification:Array.isArray(doctor.qualification)?doctor.qualification.join(', '):doctor.qualification,
    exp:doctor.experienceYears||0,
    status:doctor.status==='Inactive'||doctor.status==='On Leave'?'On Leave':'Available',
    hours:{start:firstAvailability.startTime||'—',end:firstAvailability.endTime||'—'},
    days:DOCTOR_DAYS.map(day=>availability.some(item=>item.day===day)),
    emergency:doctor.emergencyAvailable===true,
    active:doctor.status!=='Inactive',
    photo:doctor.profileImage||null,
  };
}

function updateDoctorStats(){
  const onDuty=DEMO_DOCTORS.filter(d=>d.status==='On Duty').length;
  const specialists=DEMO_DOCTORS.filter(isSpecialist).length;
  const availableNow=DEMO_DOCTORS.filter(d=>d.status!=='On Leave').length;
  const values={
    doctorCount:DEMO_DOCTORS.length,
    doctorOnDutyCount:onDuty,
    doctorSpecialistCount:specialists,
    doctorAvailableCount:availableNow,
  };
  Object.entries(values).forEach(([id,value])=>{
    const element=document.getElementById(id);
    if(element) element.textContent=String(value);
  });
}

async function loadDoctors(){
  const message=document.getElementById('doctorLoadMessage');
  const grid=document.getElementById('doctorsGrid');
  if(grid) grid.innerHTML='<div class="col-span-full text-center text-sm text-ink2 py-10">Loading doctors...</div>';
  try{
    const result=await HospitalAPI.getDoctors();
    if(!Array.isArray(result.doctors)) throw new Error('Invalid doctors response from server.');
    DEMO_DOCTORS=result.doctors.map(mapDoctorRecord);
    if(message) message.textContent='';
    updateDoctorStats();
    renderDoctorsList();
  }catch(error){
    DEMO_DOCTORS=[];
    updateDoctorStats();
    if(grid) grid.innerHTML='<div class="col-span-full text-center text-sm text-ink2 py-10">Doctor records could not be loaded.</div>';
    if(message) message.textContent='Unable to load doctors: '+error.message;
  }
}

const STATUS_BADGE={
 'Available':'bg-ok/15 text-ok',
 'On Duty':'bg-t1/15 text-t1',
 'On Leave':'bg-warn/20 text-warn',
};

/* ---------------- View routing ---------------- */
const VIEWS=['dash','doctors','doctor-profile','add-doctor','departments','department-detail'];
const HOSPITAL_VIEW_KEY='janseva_hospital_dashboard_view';
let currentView='dash';
const viewHistory=[];
function showView(name,options={}){
  if(name!==currentView){
    if(!options.fromBack) viewHistory.push(currentView);
    currentView=name;
  }
  const viewName=name==='cases'?'dash':name;
  VIEWS.forEach(v=>{ const el=document.getElementById('view-'+v); if(el) el.classList.toggle('hidden', v!==viewName); });
  const savedView={
    'doctor-profile':'doctors',
    'add-doctor':'doctors',
    'department-detail':'departments',
  }[name]||name;
  sessionStorage.setItem(HOSPITAL_VIEW_KEY,savedView);
  document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active', a.dataset.nav===name || (name==='doctor-profile'&&a.dataset.nav==='doctors') || (name==='add-doctor'&&a.dataset.nav==='doctors') || (name==='department-detail'&&a.dataset.nav==='departments')));
  document.querySelectorAll('.hospital-mobile-nav [data-nav]').forEach(button=>{
    const active=button.dataset.nav===name;
    button.classList.toggle('active',active);
    if(active) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  document.getElementById('mmenu')?.classList.add('hidden');
  document.querySelector('.hospital-mobile-nav [data-menu-toggle]')?.setAttribute('aria-expanded','false');
  if(name==='cases'){
    window.dispatchEvent(new Event('janseva:cases-changed'));
    requestAnimationFrame(()=>document.getElementById('incomingCases')?.scrollIntoView({behavior:'smooth',block:'start'}));
  }else{
    window.scrollTo({top:0,behavior:'smooth'});
  }
  icons();
}
document.querySelectorAll('[data-nav]').forEach(el=>{
  el.addEventListener('click',(e)=>{
    e.preventDefault();
    const n=el.dataset.nav;
    if(n==='doctors'){ renderDoctorsPage(); showView('doctors'); }
    else if(n==='departments'){ renderDepartmentsPage(); showView('departments'); }
    else if(n==='dash'){ showView('dash'); }
    else if(n==='cases'){ showView('cases'); }
  });
});
document.querySelector('.hospital-mobile-nav [data-menu-toggle]')?.addEventListener('click',()=>{
  const menu=document.getElementById('mmenu');
  const button=document.querySelector('.hospital-mobile-nav [data-menu-toggle]');
  const isOpening=menu.classList.contains('hidden');
  menu.classList.toggle('hidden',!isOpening);
  button.setAttribute('aria-expanded',String(isOpening));
});
document.getElementById('dashboardBackButton')?.addEventListener('click',()=>{
  const previousView=viewHistory.pop();
  if(previousView) showView(previousView,{fromBack:true});
  else if(currentView!=='dash') showView('dash',{fromBack:true});
  else window.history.back();
});

/* ---------------- Doctors & Specialists page ---------------- */
let docFilters={q:'', spec:'all', dept:'all', avail:'all'};

function renderDoctorsPage(){
  const total=DEMO_DOCTORS.length;
  const onDuty=DEMO_DOCTORS.filter(d=>d.status==='On Duty').length;
  const specialists=DEMO_DOCTORS.filter(isSpecialist).length;
  const availableNow=DEMO_DOCTORS.filter(d=>d.status!=='On Leave').length;

  document.getElementById('view-doctors').innerHTML=`
  <div class="reveal flex flex-wrap items-start justify-between gap-4">
   <div><h1 class="text-2xl font-extrabold">Doctors &amp; Specialists</h1><p class="text-sm text-ink2 mt-1">Manage doctors, specialists, availability and hospital medical staff.</p></div>
   <button onclick="renderAddDoctorForm()" class="btn shrink-0 rounded-full bg-t1 text-white px-5 py-2.5 text-sm font-semibold flex items-center gap-2"><i data-lucide="plus" style="width:16px"></i>Add Doctor</button>
  </div>
  <p id="doctorLoadMessage" class="text-sm text-emerg" role="status"></p>
  <p id="doctorNotice" class="text-sm text-ok font-semibold" role="status"></p>

  <div class="reveal grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
   <div class="card rounded-2xl bg-t1/8 border border-t1/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Total Doctors</p><p id="doctorCount" class="text-3xl font-extrabold mt-1">${DEMO_DOCTORS.length}</p></div><div class="w-11 h-11 rounded-xl bg-t1/15 text-t1 grid place-items-center"><i class="ri-stethoscope-fill" style="font-size: 30px"></i></i></div></div>
   <div class="card rounded-2xl bg-ok/8 border border-ok/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Doctors On Duty</p><p id="doctorOnDutyCount" class="text-3xl font-extrabold mt-1">${onDuty}</p></div><div class="w-11 h-11 rounded-xl bg-ok/15 text-ok grid place-items-center"><i class="ri-user-line" style="font-size: 30px"></i></i></div></div>
   <div class="card rounded-2xl bg-t3/10 border border-t3/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Specialists</p><p id="doctorSpecialistCount" class="text-3xl font-extrabold mt-1">${specialists}</p></div><div class="w-11 h-11 rounded-xl bg-t3/15 text-t3 grid place-items-center"><i class="ri-award-line" style="font-size: 30px"></i></i></div></div>
   <div class="card rounded-2xl bg-ok/8 border border-ok/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Available Now</p><p id="doctorAvailableCount" class="text-3xl font-extrabold mt-1">${availableNow}</p></div><div class="w-11 h-11 rounded-xl bg-ok/15 text-ok grid place-items-center"><i class="ri-chat-check-fill" style="font-size: 30px"></i></i></div></div>
  </div>
  <div class="reveal card rounded-3xl bg-card border border-line p-5">
   <div class="flex items-center gap-2 bg-soft rounded-full px-4 py-2.5 text-sm text-ink2">
    <i data-lucide="search" style="width:16px"></i>
    <input id="docSearch" type="text" placeholder="Search doctor by name, specialization, department..." class="bg-transparent outline-none flex-1 text-ink">
   </div>
   <div class="mt-4 flex flex-wrap gap-3">
    <select id="fSpec" class="filter-input">
     <option value="all">All Specialists</option>
     ${DEPARTMENTS.map(d=>`<option value="${d.key}">${d.name}</option>`).join('')}
    </select>
    <select id="fDept" class="filter-input">
     <option value="all">All Departments</option>
     ${DEPARTMENTS.map(d=>`<option value="${d.key}">${d.name}</option>`).join('')}
    </select>
    <select id="fAvail" class="filter-input">
     <option value="all">All</option>
     <option value="Available">Available</option>
     <option value="On Duty">On Duty</option>
     <option value="On Leave">On Leave</option>
    </select>
   </div>
  </div>

  <div id="doctorsGrid" class="reveal grid sm:grid-cols-2 lg:grid-cols-3 gap-5"></div>
  `;
  renderDoctorsList();

  const q=document.getElementById('docSearch');
  q.value=docFilters.q;
  q.addEventListener('input',()=>{ docFilters.q=q.value.trim().toLowerCase(); renderDoctorsList(); });
  const fS=document.getElementById('fSpec'); fS.value=docFilters.spec;
  fS.addEventListener('change',()=>{ docFilters.spec=fS.value; renderDoctorsList(); });
  const fD=document.getElementById('fDept'); fD.value=docFilters.dept;
  fD.addEventListener('change',()=>{ docFilters.dept=fD.value; renderDoctorsList(); });
  const fA=document.getElementById('fAvail'); fA.value=docFilters.avail;
  fA.addEventListener('change',()=>{ docFilters.avail=fA.value; renderDoctorsList(); });
  const notice=document.getElementById('doctorNotice');
  if(notice) notice.textContent=doctorNotice;
  doctorNotice='';
  loadDoctors();
  icons();
}

function filteredDoctors(){
  return DEMO_DOCTORS.filter(d=>{
    if(docFilters.spec!=='all' && d.dept!==docFilters.spec) return false;
    if(docFilters.dept!=='all' && d.dept!==docFilters.dept) return false;
    if(docFilters.avail!=='all' && d.status!==docFilters.avail) return false;
    if(docFilters.q){
      const hay=(d.name+' '+d.spec+' '+deptName(d.dept)).toLowerCase();
      if(!hay.includes(docFilters.q)) return false;
    }
    return true;
  });
}

function docAvatar(d, size){
  size=size||52;
  if(d && d.photo) return `<img src="${escapeHTML(d.photo)}" width="${size}" height="${size}" class="rounded-full shrink-0 object-cover" style="width:${size}px;height:${size}px" alt="${escapeHTML(d.name||'Doctor')} photo">`;
  return personIcon(d?d.name:'New Doctor', d?d.g:'M', size);
}

function doctorCardHTML(d){
  return `
  <div class="doc-card card rounded-3xl bg-card border border-line p-5">
   <div class="flex items-start gap-3">
    ${docAvatar(d,52)}
    <div class="flex-1 min-w-0">
     <p class="font-extrabold">${escapeHTML(d.name)}</p>
     <p class="text-xs text-t1 font-semibold">${escapeHTML(d.spec)}</p>
     <p class="text-xs text-ink2">${escapeHTML(deptName(d.dept))}</p>
    </div>
    <span class="text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${STATUS_BADGE[d.status]}">${escapeHTML(d.status)}</span>
   </div>
   <dl class="mt-4 grid gap-1.5 text-xs">
    <div class="flex justify-between"><dt class="text-ink2">Qualification</dt><dd class="font-semibold text-right">${escapeHTML(d.qualification)}</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Experience</dt><dd class="font-semibold">${escapeHTML(d.exp)} Years</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Registration No.</dt><dd class="font-semibold">${escapeHTML(d.id)}</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Working Hours</dt><dd class="font-semibold">${escapeHTML(d.hours.start)} - ${escapeHTML(d.hours.end)}</dd></div>
   </dl>
   <div class="mt-4 flex gap-2">
    <button onclick="renderDoctorProfile(${inlineJSString(d.id)})" class="btn flex-1 rounded-full bg-t1 text-white text-xs font-semibold py-2.5">View Profile</button>
    <button onclick="renderAddDoctorForm(${inlineJSString(d.id)})" class="btn flex-1 rounded-full border border-line text-xs font-semibold py-2.5">Edit</button>
   </div>
  </div>`;
}

function renderDoctorsList(){
  const grid=document.getElementById('doctorsGrid');
  if(!grid) return;
  const list=filteredDoctors();
  grid.innerHTML = list.length
    ? list.map(doctorCardHTML).join('')
    : `<div class="col-span-full text-center text-sm text-ink2 py-10">${DEMO_DOCTORS.length?'No doctors match these filters.':'No doctors have been added yet.'}</div>`;
  icons();
}

/* ---------------- Doctor Profile page ---------------- */
function renderDoctorProfile(id){
  const d=DEMO_DOCTORS.find(x=>x.id===id);
  if(!d){ renderDoctorsPage(); showView('doctors'); return; }
  const dayLabels=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

  document.getElementById('view-doctor-profile').innerHTML=`
  <button onclick="renderDoctorsPage();showView('doctors')" class="reveal text-sm text-t1 font-semibold flex items-center gap-1 w-fit"><i data-lucide="arrow-left" style="width:15px"></i>Back to Doctors &amp; Specialists</button>

  <div class="reveal card rounded-3xl bg-card border border-line p-6 flex flex-wrap items-center gap-5">
   ${docAvatar(d,84)}
   <div class="flex-1 min-w-[200px]">
    <div class="flex items-center gap-2 flex-wrap"><h1 class="text-2xl font-extrabold">${escapeHTML(d.name)}</h1><span class="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[d.status]}"><span class="w-1.5 h-1.5 rounded-full ${d.status==='On Leave'?'bg-warn':'bg-ok'}"></span>${escapeHTML(d.status)}</span></div>
    <p class="text-t1 font-semibold mt-1">${escapeHTML(d.spec)} · ${escapeHTML(deptName(d.dept))}</p>
    <p class="text-sm text-ink2 mt-2">${escapeHTML(d.qualification)}</p>
    <div class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
     <span class="flex items-center gap-1.5 text-ink2"><i data-lucide="briefcase" style="width:14px"></i>${escapeHTML(d.exp)} Years Experience</span>
     <span class="flex items-center gap-1.5 text-ink2"><i data-lucide="badge-check" style="width:14px"></i>Medical Registration: <span class="font-semibold text-ink">${escapeHTML(d.id)}</span></span>
    </div>
   </div>
   <button onclick="renderAddDoctorForm(${inlineJSString(d.id)})" class="btn shrink-0 rounded-full border border-line px-5 py-2.5 text-sm font-semibold">Edit Doctor</button>
  </div>

  <div class="reveal card rounded-3xl bg-card border border-line p-6">
   <h3 class="font-extrabold">Professional Information</h3>
   <dl class="mt-4 grid sm:grid-cols-2 gap-4 text-sm">
    <div><dt class="text-ink2">Specialization</dt><dd class="font-bold mt-0.5">${escapeHTML(d.spec)}</dd></div>
    <div><dt class="text-ink2">Department</dt><dd class="font-bold mt-0.5">${escapeHTML(deptName(d.dept))}</dd></div>
    <div><dt class="text-ink2">Qualification</dt><dd class="font-bold mt-0.5">${escapeHTML(d.qualification)}</dd></div>
    <div><dt class="text-ink2">Experience</dt><dd class="font-bold mt-0.5">${escapeHTML(d.exp)} Years</dd></div>
    <div><dt class="text-ink2">Registration Number</dt><dd class="font-bold mt-0.5">${escapeHTML(d.id)}</dd></div>
    <div><dt class="text-ink2">Emergency Availability</dt><dd class="font-bold mt-0.5 ${d.emergency?'text-ok':'text-ink2'}">${d.emergency?'Available':'Not Available'}</dd></div>
   </dl>
  </div>

  <div class="reveal card rounded-3xl bg-card border border-line p-6">
   <h3 class="font-extrabold">Availability</h3>
   <div class="mt-4 grid gap-2 text-sm">
    ${dayLabels.map((l,i)=>{
      const on=d.days[i];
      return `<div class="avail-row ${on?'on':'off'}"><span class="font-semibold">${l}</span><span class="${on?'text-ok font-bold':'text-ink2 font-semibold'}">${on? escapeHTML(d.hours.start)+' - '+escapeHTML(d.hours.end) : 'Not Available'}</span></div>`;
    }).join('')}
   </div>
  </div>
  `;
  showView('doctor-profile');
}

/* ---------------- Add / Edit Doctor ---------------- */
let pendingPhoto=null;
let pendingPhotoFile=null;
let photoRemoved=false;

function renderAddDoctorForm(editId){
  const d = editId ? DEMO_DOCTORS.find(x=>x.id===editId) : null;
  const dayLabels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const days = d ? d.days : [true,true,true,true,true,true,false];
  pendingPhoto = d && d.photo ? d.photo : null;
  pendingPhotoFile = null;
  photoRemoved = false;

  document.getElementById('view-add-doctor').innerHTML=`
  <button onclick="renderDoctorsPage();showView('doctors')" class="reveal text-sm text-t1 font-semibold flex items-center gap-1 w-fit"><i data-lucide="arrow-left" style="width:15px"></i>Back to Doctors &amp; Specialists</button>

  <div class="reveal card rounded-3xl bg-card border border-line p-6 max-w-3xl">
   <h2 class="text-xl font-extrabold">${d?'Edit Doctor':'Add New Doctor'}</h2>
   <p class="text-sm text-ink2 mt-1">${d?"Update this doctor's profile and availability.":"Add a doctor to this hospital's medical staff."}</p>

   <form id="docForm" class="mt-6 grid gap-4" onsubmit="return submitDoctorForm(event, ${d?inlineJSString(d.id):'null'})">
    <div class="flex items-center gap-4">
     <div id="photoPreviewWrap">${docAvatar(d,60)}</div>
     <div>
      <label class="form-label mb-0">Doctor Photo</label>
      <p class="text-xs text-ink2">Upload a JPG, PNG or WebP image (maximum 2MB).</p>
      <div class="mt-2 flex items-center gap-2">
       <label class="btn rounded-full border border-line text-xs font-semibold px-4 py-2 cursor-pointer">
        Upload Photo
        <input type="file" id="docPhotoInput" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="handleDoctorPhotoChange(event)">
       </label>
       <button type="button" onclick="clearDoctorPhoto()" class="btn rounded-full text-xs font-semibold px-4 py-2 text-ink2 hover:text-emerg">Remove</button>
      </div>
     </div>
    </div>

    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Full Name</label><input required name="name" value="${escapeHTML(d?d.name:'')}" class="form-input" placeholder="Dr. Full Name"></div>
     <div><label class="form-label">Email</label><input required type="email" name="email" value="${escapeHTML(d?(d.email||emailFromName(d.name)):'')}" class="form-input" placeholder="doctor@hospital.com"></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Phone</label><input required name="phone" value="${escapeHTML(d?(d.phone||'+91 98'+String(Math.abs(hashStr(d.id))).slice(0,8)):'')}" class="form-input" placeholder="+91 XXXXX XXXXX"></div>
     <div><label class="form-label">Medical Registration Number</label><input required name="regNo" value="${escapeHTML(d?d.id:'')}" ${d?'readonly':''} class="form-input" placeholder="MED-XXXXX"></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Qualification</label><input required name="qualification" value="${escapeHTML(d?d.qualification:'')}" class="form-input" placeholder="MBBS, MD ..."></div>
     <div><label class="form-label">Years of Experience</label><input required type="number" min="0" max="60" name="exp" value="${d?d.exp:''}" class="form-input" placeholder="e.g. 8"></div>
    </div>
    ${d?'':`<div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Password</label><input required type="password" minlength="8" autocomplete="new-password" name="password" class="form-input" placeholder="At least 8 characters"></div>
     <div><label class="form-label">Confirm Password</label><input required type="password" minlength="8" autocomplete="new-password" name="confirmPassword" class="form-input" placeholder="Re-enter password"></div>
    </div>`}
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Specialization</label><input required name="spec" value="${escapeHTML(d?d.spec:'')}" class="form-input" placeholder="e.g. Cardiologist"></div>
     <div><label class="form-label">Department</label>
      <select required name="dept" class="form-input">
       ${DEPARTMENTS.map(x=>`<option value="${x.key}" ${d&&d.dept===x.key?'selected':''}>${x.name}</option>`).join('')}
      </select>
     </div>
    </div>

    <div>
     <label class="form-label">Available Days</label>
     <div class="grid grid-cols-7 gap-2" id="dayPills">
      ${dayLabels.map((l,i)=>`<span class="day-pill ${days[i]?'sel':''}" data-day="${i}" onclick="this.classList.toggle('sel')">${l}</span>`).join('')}
     </div>
    </div>

    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Working Hours — Start</label><input required name="start" value="${escapeHTML(d?d.hours.start:'09:00 AM')}" class="form-input"></div>
     <div><label class="form-label">Working Hours — End</label><input required name="end" value="${escapeHTML(d?d.hours.end:'05:00 PM')}" class="form-input"></div>
    </div>

    <div class="grid sm:grid-cols-2 gap-4">
     <div>
      <label class="form-label">Emergency Availability</label>
      <select name="emergency" class="form-input">
       <option value="yes" ${d&&d.emergency?'selected':''}>Available</option>
       <option value="no" ${d&&!d.emergency?'selected':''}>Not Available</option>
      </select>
     </div>
     <div>
      <label class="form-label">Doctor Status</label>
      <select name="active" class="form-input">
       <option value="active" ${!d||d.active?'selected':''}>Active</option>
       <option value="inactive" ${d&&!d.active?'selected':''}>Inactive</option>
      </select>
     </div>
    </div>

    <div class="flex gap-3 mt-2">
     <button type="button" onclick="renderDoctorsPage();showView('doctors')" class="btn flex-1 rounded-full border border-line py-3 font-semibold">Cancel</button>
     <button type="submit" class="btn flex-1 rounded-full bg-t1 text-white py-3 font-semibold">${d?'Save Changes':'Add Doctor'}</button>
    </div>
    <p id="docFormMessage" class="text-sm text-emerg" role="alert"></p>
   </form>
  </div>
  `;
  showView('add-doctor');
}

function hashStr(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))>>>0; return h; }
function emailFromName(name){
  const clean=name.toLowerCase().replace(/[^a-z]+/g,'.').replace(/^\.+|\.+$/g,'');
  return clean+'@janseva.health';
}

/* ---------------- Doctor photo selection ---------------- */
function handleDoctorPhotoChange(evt){
  const file = evt.target.files && evt.target.files[0];
  if(!file) return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
    alert('Please choose a JPG, PNG or WebP image.');
    evt.target.value='';
    return;
  }
  if(file.size > 2*1024*1024){ alert('Please choose an image under 2MB.'); evt.target.value=''; return; }
  pendingPhotoFile=file;
  photoRemoved=false;
  const reader = new FileReader();
  reader.onload = () => {
    pendingPhoto = reader.result;
    const wrap = document.getElementById('photoPreviewWrap');
    if(wrap) wrap.innerHTML = `<img src="${pendingPhoto}" width="60" height="60" class="rounded-full shrink-0 object-cover" style="width:60px;height:60px">`;
  };
  reader.onerror = () => {
    pendingPhotoFile=null;
    evt.target.value='';
    alert('Could not preview this photo. Please choose it again.');
  };
  reader.readAsDataURL(file);
}
function clearDoctorPhoto(){
  pendingPhoto = null;
  pendingPhotoFile=null;
  photoRemoved=true;
  const input = document.getElementById('docPhotoInput');
  if(input) input.value='';
  const wrap = document.getElementById('photoPreviewWrap');
  const nameVal = document.querySelector('#docForm input[name="name"]')?.value || 'New Doctor';
  if(wrap) wrap.innerHTML = personIcon(nameVal, 'M', 60);
}

async function submitDoctorForm(e, editId){
  e.preventDefault();
  const fd=new FormData(e.target);
  const days=[...document.querySelectorAll('#dayPills .day-pill')].map(p=>p.classList.contains('sel'));
  const message=document.getElementById('docFormMessage');
  const submitButton=e.target.querySelector('button[type="submit"]');
  const password=fd.get('password');
  const confirmPassword=fd.get('confirmPassword');
  if(!editId && password!==confirmPassword){
    message.textContent='Password and confirm password do not match.';
    return false;
  }
  if(!editId && !days.some(Boolean)){
    message.textContent='Select at least one available day.';
    return false;
  }

  if(editId){
   if(!days.some(Boolean)){
    message.textContent='Select at least one available day.';
    return false;
   }
   const dayNames=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
   const payload={
    fullName:String(fd.get('name')).trim(),
    email:String(fd.get('email')).trim(),
    phone:String(fd.get('phone')).trim(),
    specialization:String(fd.get('spec')).trim(),
    department:fd.get('dept'),
    qualification:String(fd.get('qualification')).split(',').map(value=>value.trim()).filter(Boolean),
    experienceYears:Number(fd.get('exp')),
    availability:days.flatMap((available,index)=>available?[{
      day:dayNames[index],
      startTime:String(fd.get('start')).trim(),
      endTime:String(fd.get('end')).trim(),
    }]:[]),
    emergencyAvailable:fd.get('emergency')==='yes',
    status:fd.get('active')==='active'?'Active':'Inactive',
   };
   submitButton.disabled=true;
   message.classList.remove('text-emerg');
   message.classList.add('text-ok');
   message.textContent='Saving doctor...';
   try{
    const result=await HospitalAPI.updateDoctor(editId,payload,pendingPhotoFile,photoRemoved);
    const updatedDoctor=DEMO_DOCTORS.findIndex(doctor=>doctor.id===editId);
    if(updatedDoctor!==-1) DEMO_DOCTORS[updatedDoctor]=mapDoctorRecord(result.doctor);
    doctorNotice=result.message||'Doctor updated successfully.';
    renderDoctorsPage();
    showView('doctors');
   }catch(error){
    message.classList.remove('text-ok');
    message.classList.add('text-emerg');
    message.textContent=error.message;
   }finally{
    submitButton.disabled=false;
   }
  } else {
   const dayNames=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
   const payload={
    fullName:String(fd.get('name')).trim(),
    email:String(fd.get('email')).trim(),
    phone:String(fd.get('phone')).trim(),
    registrationNumber:String(fd.get('regNo')).trim(),
    qualification:String(fd.get('qualification')).split(',').map(value=>value.trim()).filter(Boolean),
    specialization:String(fd.get('spec')).trim(),
    department:fd.get('dept'),
    experienceYears:Number(fd.get('exp')),
    availability:days.flatMap((available,index)=>available?[{
      day:dayNames[index],
      startTime:String(fd.get('start')).trim(),
      endTime:String(fd.get('end')).trim(),
    }]:[]),
    emergencyAvailable:fd.get('emergency')==='yes',
    status:fd.get('active')==='active'?'Active':'Inactive',
    password,
    confirmPassword,
   };
   submitButton.disabled=true;
   message.classList.remove('text-emerg');
   message.classList.add('text-ok');
   message.textContent='Adding doctor...';
   try{
    const result=await HospitalAPI.addDoctor(payload);
    doctorNotice=`Doctor added successfully. Login ID: ${result.doctorId}`;
    renderDoctorsPage();
    showView('doctors');
   }catch(error){
    message.classList.remove('text-ok');
    message.classList.add('text-emerg');
    message.textContent=error.message;
   }finally{
    submitButton.disabled=false;
   }
  }

  if(editId){
    renderDoctorsPage();
    showView('doctors');
  }
  return false;
}

/* ---------------- Departments page ---------------- */
function renderDepartmentsPage(){
  document.getElementById('view-departments').innerHTML=`
  <div class="reveal"><h1 class="text-2xl font-extrabold">Departments</h1><p class="text-sm text-ink2 mt-1">Hospital departments, their doctors and current availability.</p></div>
  <div class="reveal grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
   ${DEPARTMENTS.map(dept=>{
     const list=doctorsInDept(dept.key);
     const specialists=list.filter(isSpecialist).length;
     const available=list.filter(d=>d.status!=='On Leave').length;
     return `
     <div class="doc-card card rounded-3xl bg-card border border-line p-6">
      <div class="w-12 h-12 rounded-2xl bg-t1/10 text-t1 grid place-items-center"><i data-lucide="${dept.icon}"></i></div>
      <h3 class="mt-4 font-extrabold text-lg">${dept.name}</h3>
      <dl class="mt-3 grid gap-1.5 text-sm">
       <div class="flex justify-between"><dt class="text-ink2">Doctors</dt><dd class="font-bold">${list.length}</dd></div>
       <div class="flex justify-between"><dt class="text-ink2">Specialists</dt><dd class="font-bold">${specialists}</dd></div>
       <div class="flex justify-between"><dt class="text-ink2">Available</dt><dd class="font-bold text-ok">${available}</dd></div>
      </dl>
      <button onclick="renderDepartmentDetail('${dept.key}')" class="btn mt-4 w-full rounded-full bg-t1 text-white py-2.5 text-sm font-semibold">View Department →</button>
     </div>`;
   }).join('')}
  </div>
  `;
  showView('departments');
}

/* ---------------- Department Detail page ---------------- */
function renderDepartmentDetail(key){
  const dept=DEPARTMENTS.find(d=>d.key===key);
  const list=doctorsInDept(key);
  const specialists=list.filter(isSpecialist).length;
  const available=list.filter(d=>d.status!=='On Leave').length;
  const onLeave=list.filter(d=>d.status==='On Leave').length;

  document.getElementById('view-department-detail').innerHTML=`
  <button onclick="renderDepartmentsPage();showView('departments')" class="reveal text-sm text-t1 font-semibold flex items-center gap-1 w-fit"><i data-lucide="arrow-left" style="width:15px"></i>Back to Departments</button>

  <div class="reveal card rounded-3xl bg-card border border-line p-6 flex items-center gap-4">
   <div class="w-14 h-14 rounded-2xl bg-t1/10 text-t1 grid place-items-center shrink-0"><i data-lucide="${dept.icon}"></i></div>
   <div><h1 class="text-2xl font-extrabold">${dept.name}</h1><p class="text-sm text-ink2 mt-1">Department overview and medical staff.</p></div>
  </div>

  <div class="reveal grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
   <div class="card rounded-2xl bg-t1/8 border border-t1/20 p-5"><p class="text-sm font-semibold text-ink2">Doctors</p><p class="text-3xl font-extrabold mt-1">${list.length}</p></div>
   <div class="card rounded-2xl bg-t3/10 border border-t3/20 p-5"><p class="text-sm font-semibold text-ink2">Specialists</p><p class="text-3xl font-extrabold mt-1">${specialists}</p></div>
   <div class="card rounded-2xl bg-ok/8 border border-ok/20 p-5"><p class="text-sm font-semibold text-ink2">Available</p><p class="text-3xl font-extrabold mt-1 text-ok">${available}</p></div>
   <div class="card rounded-2xl bg-warn/10 border border-warn/20 p-5"><p class="text-sm font-semibold text-ink2">On Leave</p><p class="text-3xl font-extrabold mt-1 text-warn">${onLeave}</p></div>
  </div>

  <div class="reveal grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
   ${list.map(doctorCardHTML).join('') || `<div class="col-span-full text-center text-sm text-ink2 py-10">No doctors in this department yet.</div>`}
  </div>
  `;
  showView('department-detail');
}

const savedView=sessionStorage.getItem(HOSPITAL_VIEW_KEY);
if(savedView==='doctors'){
  renderDoctorsPage();
  showView('doctors');
}else if(savedView==='departments'){
  renderDepartmentsPage();
}else if(savedView==='cases'){
  showView('cases');
}else{
  showView('dash');
}