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

/* ---------------- DEMO DATA (replace via HospitalAPI once backend is wired) ---------------- */
const cases=[
 {name:'Rahul Sharma',age:52,g:'M',id:'JAN-EMG-1024',sev:'CRITICAL',eta:'8 min',status:'On the way'},
 {name:'Sita Devi',age:60,g:'F',id:'JAN-EMG-1025',sev:'SERIOUS',eta:'12 min',status:'En Route'},
 {name:'Aman Kumar',age:28,g:'M',id:'JAN-EMG-1026',sev:'STABLE',eta:'20 min',status:'En Route'},
 {name:'Rekha Singh',age:45,g:'F',id:'JAN-EMG-1027',sev:'SERIOUS',eta:'18 min',status:'En Route'},
];
const sevColor={CRITICAL:'bg-emerg text-white',SERIOUS:'bg-warn/20 text-warn',STABLE:'bg-ok/15 text-ok'};
document.getElementById('casesBody').innerHTML=cases.map(c=>`<tr>
 <td class="flex items-center gap-2">${personIcon(c.name,c.g,28)}${c.name}</td>
 <td>${c.age} / ${c.g}</td><td>${c.id}</td>
 <td><span class="text-[10px] font-bold px-2 py-1 rounded-full ${sevColor[c.sev]}">${c.sev}</span></td>
 <td>${c.eta}</td><td class="text-ok font-semibold">${c.status}</td>
 <td><button class="rounded-full bg-t1 text-white text-xs font-semibold px-3 py-1.5">View Case</button></td></tr>`).join('');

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
document.getElementById('preArrivalAvatar').insertAdjacentHTML('afterbegin', personIcon('Rahul Sharma','M',44));

document.getElementById('docsBody').innerHTML=docs.map(d=>`<div class="flex items-center justify-between"><div class="flex items-center gap-3">${personIcon(d.n,d.n.includes('Priya')?'F':'M',38)}<div><p class="font-semibold text-sm">${d.n}</p><p class="text-xs text-ink2">${d.s}</p></div></div><div class="text-right"><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${d.st==='Available'?'bg-ok/15 text-ok':'bg-warn/20 text-warn'}">${d.st}</span><p class="text-[10px] text-ink2 mt-1">${d.c} cases</p></div><button class="rounded-full border border-line text-xs font-semibold px-3 py-1.5 ml-2">Assign</button></div>`).join('');

const ambs=[{n:'#108',p:'Rahul Sharma',eta:'8 min'},{n:'#214',p:'Sita Devi',eta:'12 min'},{n:'#332',p:'Aman Kumar',eta:'20 min'}];
document.getElementById('ambBody').innerHTML=ambs.map(a=>`<div class="flex items-center justify-between"><div><p class="font-semibold text-sm flex items-center gap-1.5"><i data-lucide="truck" style="width:14px" class="text-t1"></i>Ambulance ${a.n}</p><p class="text-xs text-ink2">Patient: ${a.p} · ETA ${a.eta}</p></div><button class="rounded-full border border-line text-xs font-semibold px-3 py-1.5">Track</button></div>`).join('');

const notifs=[{m:'New emergency patient incoming',t:'10:15 AM'},{m:'ICU bed reserved for Rahul Sharma',t:'10:17 AM'},{m:'Doctor assigned to Case JAN-EMG-1024',t:'10:18 AM'},{m:'Ambulance arriving in 8 minutes',t:'10:18 AM'}];
document.getElementById('notifBody').innerHTML=notifs.map(n=>`<li class="flex gap-2"><span class="w-2 h-2 rounded-full bg-t1 mt-1.5 shrink-0"></span><div><p class="font-semibold">${n.m}</p><p class="text-ink2">${n.t}</p></div></li>`).join('');
icons();

document.addEventListener('click',e=>{if(!e.target.closest('#pmenu')&&!e.target.closest('button'))document.getElementById('pmenu')?.classList.add('hidden')});

/* ---------------- Backend-ready service layer (mocked until wired) ---------------- */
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
 getDoctors(){ return this._get('/doctors'); },            // GET /hospital/doctors
 getDepartments(){ return this._get('/departments'); },    // GET /hospital/departments
 getAmbulances(){ return this._get('/ambulances'); },       // GET /hospital/ambulances
 getNotifications(){ return this._get('/notifications'); },// GET /hospital/notifications
 /* Doctor management — not yet backed by a real endpoint; kept here so the UI can be
    swapped from DEMO_DOCTORS to live data with no change to the render functions below. */
 addDoctor(payload){ return Promise.resolve({...payload, id:'MED-'+Math.floor(10000+Math.random()*89999)}); }, // POST /hospital/doctors (TODO)
 updateDoctor(id,payload){ return Promise.resolve({...payload,id}); }, // PATCH /hospital/doctors/:id (TODO)
};
/* When these endpoints are live, fetch and populate #wHospName / #hdrHospName / #hdrHospId / #sbHospName
   from HospitalAPI.getProfile() instead of the hardcoded demo strings above. */


/* ============================================================
   DOCTORS & SPECIALISTS  +  DEPARTMENTS
   Demo data below. Swap DEMO_DOCTORS for HospitalAPI.getDoctors()
   (and DEPARTMENTS for HospitalAPI.getDepartments()) once those
   endpoints exist — render functions do not need to change.
   ============================================================ */

const DEPARTMENTS=[
 {key:'cardiology',      name:'Cardiology',       icon:'heart-pulse'},
 {key:'neurology',       name:'Neurology',        icon:'brain'},
 {key:'orthopedics',     name:'Orthopedics',      icon:'bone'},
 {key:'pediatrics',      name:'Pediatrics',       icon:'baby'},
 {key:'dermatology',     name:'Dermatology',      icon:'sparkles'},
 {key:'general-medicine',name:'General Medicine', icon:'stethoscope'},
];
const DEFAULT_DAYS=[true,true,true,true,true,true,false]; // Mon..Sun
const SAT_HALF_DAYS=[true,true,true,true,true,true,false];

let DOC_SEQ=18;
const DEMO_DOCTORS=[
 {id:'MED-12345',name:'Dr. Rahul Sharma',g:'M',dept:'cardiology',spec:'Senior Cardiologist',qualification:'MBBS, MD Cardiology',exp:8,status:'Available',hours:{start:'09:00 AM',end:'02:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-12346',name:'Dr. Ankit Verma',g:'M',dept:'cardiology',spec:'Cardiologist',qualification:'MBBS, MD Cardiology',exp:6,status:'Available',hours:{start:'10:00 AM',end:'04:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-12347',name:'Dr. Neha Singh',g:'F',dept:'cardiology',spec:'Senior Cardiologist',qualification:'MBBS, DM Cardiology',exp:11,status:'On Leave',hours:{start:'09:00 AM',end:'01:00 PM'},days:SAT_HALF_DAYS,emergency:false,active:true},
 {id:'MED-12348',name:'Dr. Suresh Rao',g:'M',dept:'cardiology',spec:'Cardiac Specialist',qualification:'MBBS, MD Cardiology',exp:5,status:'On Duty',hours:{start:'08:00 AM',end:'03:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},

 {id:'MED-13101',name:'Dr. Priya Mehta',g:'F',dept:'neurology',spec:'Neurologist',qualification:'MBBS, DM Neurology',exp:9,status:'Available',hours:{start:'09:00 AM',end:'02:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-13102',name:'Dr. Vikram Nair',g:'M',dept:'neurology',spec:'Senior Neurologist',qualification:'MBBS, MD Neurology',exp:14,status:'On Duty',hours:{start:'11:00 AM',end:'05:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},

 {id:'MED-14201',name:'Dr. Arjun Kapoor',g:'M',dept:'orthopedics',spec:'Orthopedic Surgeon',qualification:'MBBS, MS Orthopedics',exp:10,status:'Available',hours:{start:'09:00 AM',end:'03:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-14202',name:'Dr. Kavita Joshi',g:'F',dept:'orthopedics',spec:'Orthopedic Specialist',qualification:'MBBS, D.Ortho',exp:7,status:'Available',hours:{start:'10:00 AM',end:'04:00 PM'},days:DEFAULT_DAYS,emergency:false,active:true},
 {id:'MED-14203',name:'Dr. Manish Gupta',g:'M',dept:'orthopedics',spec:'Orthopedic Surgeon',qualification:'MBBS, MS Orthopedics',exp:4,status:'On Leave',hours:{start:'09:00 AM',end:'01:00 PM'},days:SAT_HALF_DAYS,emergency:false,active:true},

 {id:'MED-15301',name:'Dr. Anjali Desai',g:'F',dept:'pediatrics',spec:'Pediatrician',qualification:'MBBS, MD Pediatrics',exp:12,status:'Available',hours:{start:'09:00 AM',end:'02:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-15302',name:'Dr. Rohan Iyer',g:'M',dept:'pediatrics',spec:'Pediatric Specialist',qualification:'MBBS, DCH',exp:6,status:'On Duty',hours:{start:'11:00 AM',end:'05:00 PM'},days:DEFAULT_DAYS,emergency:false,active:true},

 {id:'MED-16401',name:'Dr. Sneha Kulkarni',g:'F',dept:'dermatology',spec:'Dermatologist',qualification:'MBBS, MD Dermatology',exp:5,status:'Available',hours:{start:'10:00 AM',end:'03:00 PM'},days:DEFAULT_DAYS,emergency:false,active:true},

 {id:'MED-17501',name:'Dr. Amit Chawla',g:'M',dept:'general-medicine',spec:'General Physician',qualification:'MBBS, MD Medicine',exp:9,status:'Available',hours:{start:'08:00 AM',end:'02:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-17502',name:'Dr. Pooja Bhatt',g:'F',dept:'general-medicine',spec:'General Physician',qualification:'MBBS',exp:3,status:'Available',hours:{start:'09:00 AM',end:'03:00 PM'},days:DEFAULT_DAYS,emergency:false,active:true},
 {id:'MED-17503',name:'Dr. Sanjay Yadav',g:'M',dept:'general-medicine',spec:'Senior Physician',qualification:'MBBS, MD Medicine',exp:15,status:'On Duty',hours:{start:'08:00 AM',end:'04:00 PM'},days:DEFAULT_DAYS,emergency:true,active:true},
 {id:'MED-17504',name:'Dr. Ritu Agarwal',g:'F',dept:'general-medicine',spec:'General Physician',qualification:'MBBS',exp:4,status:'Available',hours:{start:'10:00 AM',end:'04:00 PM'},days:DEFAULT_DAYS,emergency:false,active:true},
 {id:'MED-17505',name:'Dr. Deepak Malhotra',g:'M',dept:'general-medicine',spec:'Emergency Physician',qualification:'MBBS, MD Medicine',exp:8,status:'On Leave',hours:{start:'07:00 AM',end:'01:00 PM'},days:SAT_HALF_DAYS,emergency:true,active:true},
];

function deptName(key){ const d=DEPARTMENTS.find(x=>x.key===key); return d?d.name:key; }
function deptIcon(key){ const d=DEPARTMENTS.find(x=>x.key===key); return d?d.icon:'building'; }
function doctorsInDept(key){ return DEMO_DOCTORS.filter(d=>d.dept===key); }
function isSpecialist(d){ return !/general physician/i.test(d.spec); }

const STATUS_BADGE={
 'Available':'bg-ok/15 text-ok',
 'On Duty':'bg-t1/15 text-t1',
 'On Leave':'bg-warn/20 text-warn',
};

/* ---------------- View routing ---------------- */
const VIEWS=['dash','doctors','doctor-profile','add-doctor','departments','department-detail'];
function showView(name){
  VIEWS.forEach(v=>{ const el=document.getElementById('view-'+v); if(el) el.classList.toggle('hidden', v!==name); });
  document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active', a.dataset.nav===name || (name==='doctor-profile'&&a.dataset.nav==='doctors') || (name==='add-doctor'&&a.dataset.nav==='doctors') || (name==='department-detail'&&a.dataset.nav==='departments')));
  document.getElementById('mmenu')?.classList.add('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
  icons();
}
document.querySelectorAll('[data-nav]').forEach(el=>{
  el.addEventListener('click',(e)=>{
    e.preventDefault();
    const n=el.dataset.nav;
    if(n==='doctors'){ renderDoctorsPage(); showView('doctors'); }
    else if(n==='departments'){ renderDepartmentsPage(); showView('departments'); }
    else if(n==='dash'){ showView('dash'); }
  });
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

  <div class="reveal grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
   <div class="card rounded-2xl bg-t1/8 border border-t1/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Total Doctors</p><p class="text-3xl font-extrabold mt-1">18</p></div><div class="w-11 h-11 rounded-xl bg-t1/15 text-t1 grid place-items-center"><i data-lucide="stethoscope"></i></div></div>
   <div class="card rounded-2xl bg-ok/8 border border-ok/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Doctors On Duty</p><p class="text-3xl font-extrabold mt-1">12</p></div><div class="w-11 h-11 rounded-xl bg-ok/15 text-ok grid place-items-center"><i data-lucide="user-round-check"></i></div></div>
   <div class="card rounded-2xl bg-t3/10 border border-t3/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Specialists</p><p class="text-3xl font-extrabold mt-1">8</p></div><div class="w-11 h-11 rounded-xl bg-t3/15 text-t3 grid place-items-center"><i data-lucide="award"></i></div></div>
   <div class="card rounded-2xl bg-ok/8 border border-ok/20 p-5 flex items-center justify-between"><div><p class="text-sm font-semibold text-ink2">Available Now</p><p class="text-3xl font-extrabold mt-1">15</p></div><div class="w-11 h-11 rounded-xl bg-ok/15 text-ok grid place-items-center"><i data-lucide="circle-check"></i></div></div>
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
  if(d && d.photo) return `<img src="${d.photo}" width="${size}" height="${size}" class="rounded-full shrink-0 object-cover" style="width:${size}px;height:${size}px" alt="${d.name||'Doctor'} photo">`;
  return personIcon(d?d.name:'New Doctor', d?d.g:'M', size);
}

function doctorCardHTML(d){
  return `
  <div class="doc-card card rounded-3xl bg-card border border-line p-5">
   <div class="flex items-start gap-3">
    ${docAvatar(d,52)}
    <div class="flex-1 min-w-0">
     <p class="font-extrabold">${d.name}</p>
     <p class="text-xs text-t1 font-semibold">${d.spec}</p>
     <p class="text-xs text-ink2">${deptName(d.dept)}</p>
    </div>
    <span class="text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${STATUS_BADGE[d.status]}">${d.status}</span>
   </div>
   <dl class="mt-4 grid gap-1.5 text-xs">
    <div class="flex justify-between"><dt class="text-ink2">Qualification</dt><dd class="font-semibold text-right">${d.qualification}</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Experience</dt><dd class="font-semibold">${d.exp} Years</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Registration No.</dt><dd class="font-semibold">${d.id}</dd></div>
    <div class="flex justify-between"><dt class="text-ink2">Working Hours</dt><dd class="font-semibold">${d.hours.start} - ${d.hours.end}</dd></div>
   </dl>
   <div class="mt-4 flex gap-2">
    <button onclick="renderDoctorProfile('${d.id}')" class="btn flex-1 rounded-full bg-t1 text-white text-xs font-semibold py-2.5">View Profile</button>
    <button onclick="renderAddDoctorForm('${d.id}')" class="btn flex-1 rounded-full border border-line text-xs font-semibold py-2.5">Edit</button>
   </div>
  </div>`;
}

function renderDoctorsList(){
  const grid=document.getElementById('doctorsGrid');
  if(!grid) return;
  const list=filteredDoctors();
  grid.innerHTML = list.length
    ? list.map(doctorCardHTML).join('')
    : `<div class="col-span-full text-center text-sm text-ink2 py-10">No doctors match these filters.</div>`;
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
    <div class="flex items-center gap-2 flex-wrap"><h1 class="text-2xl font-extrabold">${d.name}</h1><span class="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[d.status]}"><span class="w-1.5 h-1.5 rounded-full ${d.status==='On Leave'?'bg-warn':'bg-ok'}"></span>${d.status}</span></div>
    <p class="text-t1 font-semibold mt-1">${d.spec} · ${deptName(d.dept)}</p>
    <p class="text-sm text-ink2 mt-2">${d.qualification}</p>
    <div class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
     <span class="flex items-center gap-1.5 text-ink2"><i data-lucide="briefcase" style="width:14px"></i>${d.exp} Years Experience</span>
     <span class="flex items-center gap-1.5 text-ink2"><i data-lucide="badge-check" style="width:14px"></i>Medical Registration: <span class="font-semibold text-ink">${d.id}</span></span>
    </div>
   </div>
   <button onclick="renderAddDoctorForm('${d.id}')" class="btn shrink-0 rounded-full border border-line px-5 py-2.5 text-sm font-semibold">Edit Doctor</button>
  </div>

  <div class="reveal card rounded-3xl bg-card border border-line p-6">
   <h3 class="font-extrabold">Professional Information</h3>
   <dl class="mt-4 grid sm:grid-cols-2 gap-4 text-sm">
    <div><dt class="text-ink2">Specialization</dt><dd class="font-bold mt-0.5">${d.spec}</dd></div>
    <div><dt class="text-ink2">Department</dt><dd class="font-bold mt-0.5">${deptName(d.dept)}</dd></div>
    <div><dt class="text-ink2">Qualification</dt><dd class="font-bold mt-0.5">${d.qualification}</dd></div>
    <div><dt class="text-ink2">Experience</dt><dd class="font-bold mt-0.5">${d.exp} Years</dd></div>
    <div><dt class="text-ink2">Registration Number</dt><dd class="font-bold mt-0.5">${d.id}</dd></div>
    <div><dt class="text-ink2">Emergency Availability</dt><dd class="font-bold mt-0.5 ${d.emergency?'text-ok':'text-ink2'}">${d.emergency?'Available':'Not Available'}</dd></div>
   </dl>
  </div>

  <div class="reveal card rounded-3xl bg-card border border-line p-6">
   <h3 class="font-extrabold">Availability</h3>
   <div class="mt-4 grid gap-2 text-sm">
    ${dayLabels.map((l,i)=>{
      const on=d.days[i];
      return `<div class="avail-row ${on?'on':'off'}"><span class="font-semibold">${l}</span><span class="${on?'text-ok font-bold':'text-ink2 font-semibold'}">${on? d.hours.start+' - '+d.hours.end : 'Not Available'}</span></div>`;
    }).join('')}
   </div>
  </div>
  `;
  showView('doctor-profile');
}

/* ---------------- Add / Edit Doctor ---------------- */
let pendingPhoto=null; // data URL of a newly chosen photo for the form currently open (demo-only, kept in memory)

function renderAddDoctorForm(editId){
  const d = editId ? DEMO_DOCTORS.find(x=>x.id===editId) : null;
  const dayLabels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const days = d ? d.days : [true,true,true,true,true,true,false];
  pendingPhoto = d && d.photo ? d.photo : null;

  document.getElementById('view-add-doctor').innerHTML=`
  <button onclick="renderDoctorsPage();showView('doctors')" class="reveal text-sm text-t1 font-semibold flex items-center gap-1 w-fit"><i data-lucide="arrow-left" style="width:15px"></i>Back to Doctors &amp; Specialists</button>

  <div class="reveal card rounded-3xl bg-card border border-line p-6 max-w-3xl">
   <h2 class="text-xl font-extrabold">${d?'Edit Doctor':'Add New Doctor'}</h2>
   <p class="text-sm text-ink2 mt-1">${d?"Update this doctor's profile and availability.":"Add a doctor to this hospital's medical staff. This is demo data only and is not yet sent to a server."}</p>

   <form id="docForm" class="mt-6 grid gap-4" onsubmit="return submitDoctorForm(event, ${d?`'${d.id}'`:'null'})">
    <div class="flex items-center gap-4">
     <div id="photoPreviewWrap">${docAvatar(d,60)}</div>
     <div>
      <label class="form-label mb-0">Doctor Photo</label>
      <p class="text-xs text-ink2">Upload a photo, or leave blank to use an illustrated avatar (demo mode — stored in-browser only).</p>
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
     <div><label class="form-label">Full Name</label><input required name="name" value="${d?d.name:''}" class="form-input" placeholder="Dr. Full Name"></div>
     <div><label class="form-label">Email</label><input required type="email" name="email" value="${d?emailFromName(d.name):''}" class="form-input" placeholder="doctor@hospital.com"></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Phone</label><input required name="phone" value="${d?'+91 98'+String(Math.abs(hashStr(d.id))).slice(0,8):''}" class="form-input" placeholder="+91 XXXXX XXXXX"></div>
     <div><label class="form-label">Medical Registration Number</label><input required name="regNo" value="${d?d.id:''}" ${d?'readonly':''} class="form-input" placeholder="MED-XXXXX"></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Qualification</label><input required name="qualification" value="${d?d.qualification:''}" class="form-input" placeholder="MBBS, MD ..."></div>
     <div><label class="form-label">Years of Experience</label><input required type="number" min="0" max="60" name="exp" value="${d?d.exp:''}" class="form-input" placeholder="e.g. 8"></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div><label class="form-label">Specialization</label><input required name="spec" value="${d?d.spec:''}" class="form-input" placeholder="e.g. Cardiologist"></div>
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
     <div><label class="form-label">Working Hours — Start</label><input name="start" value="${d?d.hours.start:'09:00 AM'}" class="form-input"></div>
     <div><label class="form-label">Working Hours — End</label><input name="end" value="${d?d.hours.end:'05:00 PM'}" class="form-input"></div>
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

/* ---------------- Doctor photo upload (demo-only: kept in-browser as a data URL, never sent anywhere) ---------------- */
function handleDoctorPhotoChange(evt){
  const file = evt.target.files && evt.target.files[0];
  if(!file) return;
  if(file.size > 2*1024*1024){ alert('Please choose an image under 2MB.'); evt.target.value=''; return; }
  const reader = new FileReader();
  reader.onload = () => {
    pendingPhoto = reader.result;
    const wrap = document.getElementById('photoPreviewWrap');
    if(wrap) wrap.innerHTML = `<img src="${pendingPhoto}" width="60" height="60" class="rounded-full shrink-0 object-cover" style="width:60px;height:60px">`;
  };
  reader.readAsDataURL(file);
}
function clearDoctorPhoto(){
  pendingPhoto = null;
  const input = document.getElementById('docPhotoInput');
  if(input) input.value='';
  const wrap = document.getElementById('photoPreviewWrap');
  const nameVal = document.querySelector('#docForm input[name="name"]')?.value || 'New Doctor';
  if(wrap) wrap.innerHTML = personIcon(nameVal, 'M', 60);
}

function submitDoctorForm(e, editId){
  e.preventDefault();
  const fd=new FormData(e.target);
  const days=[...document.querySelectorAll('#dayPills .day-pill')].map(p=>p.classList.contains('sel'));
  const payload={
   name: fd.get('name'),
   spec: fd.get('spec'),
   dept: fd.get('dept'),
   qualification: fd.get('qualification'),
   exp: Number(fd.get('exp'))||0,
   hours:{start:fd.get('start'), end:fd.get('end')},
   days,
   emergency: fd.get('emergency')==='yes',
   active: fd.get('active')==='active',
   photo: pendingPhoto || null,
  };

  if(editId){
   const d=DEMO_DOCTORS.find(x=>x.id===editId);
   Object.assign(d, payload, {g:d.g});
   HospitalAPI.updateDoctor(editId,payload).catch(()=>{}); // demo-only, endpoint not live yet
  } else {
   DOC_SEQ++;
   const id='MED-1'+(9000+DOC_SEQ);
   DEMO_DOCTORS.push({id, g: Math.random()>0.5?'M':'F', status:'Available', ...payload});
   HospitalAPI.addDoctor(payload).catch(()=>{}); // demo-only, endpoint not live yet
  }

  renderDoctorsPage();
  showView('doctors');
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