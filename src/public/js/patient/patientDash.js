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

// The existing "What happened?" textarea has no id in the markup — give it one
// (without touching the HTML file) so we can read its value on submit.
const whatHappenedEl=document.querySelector('#emgModal textarea');
if(whatHappenedEl && !whatHappenedEl.id) whatHappenedEl.id='whatHappenedInput';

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

 <div class="mt-2"><label class="font-semibold">When did it start?</label><input id="onsetInput" type="text" placeholder="e.g. 10 minutes ago" class="mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2"></div>
 <div><label class="font-semibold">Current condition</label><select id="conditionInput" class="mt-1 w-full rounded-xl border border-line bg-soft px-3 py-2"><option>Conscious</option><option>Unconscious</option><option>Difficulty speaking</option><option>Difficulty breathing</option></select></div>
 <div><label class="font-semibold">Upload current report/photo (optional)</label><input id="emgFileInput" type="file" class="mt-1 w-full text-xs"></div>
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

function submitEmg(e){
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

  // Shape this is sent to the backend in, once the endpoint exists:
  const emergencyData={
    whatHappened: document.getElementById('whatHappenedInput')?.value || '',
    symptom,
    ...(symptom==='Other' ? {otherSymptom} : {}),
    onsetTime: document.getElementById('onsetInput')?.value || '',
    condition: document.getElementById('conditionInput')?.value || '',
  };

  closeEmg();
  alert('Demo: emergency case created using your existing profile.');
  return false;
}

document.addEventListener('click',e=>{
  if(e.target.id==='emgModal') closeEmg();
  if(!e.target.closest('#pmenu') && !e.target.closest('button')) document.getElementById('pmenu')?.classList.add('hidden');
});