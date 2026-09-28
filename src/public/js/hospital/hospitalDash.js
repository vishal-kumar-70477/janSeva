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

/* ---------------- Dashboard data ---------------- */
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
 base:'/janseva/hospital/auth',
 async _get(path){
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
};

HospitalAPI.getProfile().then(({hospital})=>{
  document.querySelectorAll('#wHospName,#hdrHospName,#sbHospName').forEach(el=>el.textContent=hospital.hospitalName);
  const hospitalId=document.getElementById('hdrHospId');
  if(hospitalId) hospitalId.textContent=hospital.hospitalId;
}).catch(()=>{
  // The server-rendered identity remains visible when the short-lived access token expires.
});