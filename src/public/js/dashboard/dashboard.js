// JanSeva public dashboard. Only add approved contact details and policy URLs here.
const siteDetails = {
  email: '',
  phone: '',
  social: [], // Example shape: { label, url }
  privacyURL: '',
  termsURL: '',
};

if (window.tailwind) {
  window.tailwind.config = {
    corePlugins: { preflight: false },
    theme: {
      extend: {
        colors: {
          teal1: 'var(--green)',
          ink2: 'var(--muted)',
          line: 'var(--line)',
          mint: 'var(--wash)',
          sgreen: 'var(--wash)',
          bg: 'var(--ivory)',
        },
      },
    },
  };
}

// Prefer the bundled icons. Load a fallback once if the vendor folder is missing.
let iconFallbackRequested = false;
function icons() {
  if (window.lucide) {
    window.lucide.createIcons();
    return;
  }
  if (iconFallbackRequested) return;
  iconFallbackRequested = true;
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js';
  script.addEventListener('load', icons, { once: true });
  document.head.append(script);
}

const byId = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = byId('mmenu');
const menuToggle = byId('mmenu-toggle');
const authDialog = byId('auth');
let returnFocus;

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.classList.toggle('open', open);
  menu.inert = !open;
}

function setupNav() {
  menuToggle.addEventListener('click', () => setMenu(menu.inert));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => {
    if (!menu.inert && !menuToggle.contains(e.target) && !menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('focusin', (e) => {
    if (!menu.inert && !e.target.closest('.topbar')) setMenu(false);
  });
  matchMedia('(min-width:1121px)').addEventListener('change', () => setMenu(false));
  const navLinks = [...document.querySelectorAll('.topbar a[href^="#"]:not(.brand)')];
  const sections = [...new Set(navLinks.map((a) => document.querySelector(a.hash)))].sort(
    (a, b) => a.offsetTop - b.offsetTop,
  );
  let active,
    scheduled = false;
  function update() {
    scheduled = false;
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const visible = sections.filter(
      (section) => section.getBoundingClientRect().top <= Math.max(126, innerHeight * 0.26),
    );
    const id = bottom ? 'contact' : visible.at(-1)?.id || 'home';
    if (id === active) return;
    active = id;
    navLinks.forEach((a) => {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

function setupMotion() {
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        observer.unobserve(el);
        if (el.matches('.count')) {
          const goal = Number(el.dataset.to);
          const start = performance.now();
          function count(now) {
            const p = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 800));
            el.textContent = Math.round(p * goal).toLocaleString();
            if (p < 1) requestAnimationFrame(count);
          }
          requestAnimationFrame(count);
        } else el.classList.add('in');
      }
    },
    { threshold: 0.05 },
  );
  document.querySelectorAll('.reveal,.count').forEach((el) => observer.observe(el));
}

function setupInfo() {
  const info = byId('info');
  const content = byId('info-content');
  function openInfo(id) {
    content.replaceChildren(byId(id).content.cloneNode(true));
    info.showModal();
    icons();
  }
  document.querySelectorAll('[data-info]').forEach((trigger) => {
    const url = trigger.dataset.info === 'privacy-info' ? siteDetails.privacyURL : siteDetails.termsURL;
    trigger.addEventListener('click', () =>
      url ? location.assign(url) : openInfo(trigger.dataset.info),
    );
  });
  info.addEventListener('click', (e) => {
    if (e.target.closest('a')) info.close();
    if (e.target !== info) return;
    const rect = info.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      info.close();
  });
  byId('specialist-request').addEventListener('click', () => {
    openInfo('specialist-info');
    byId('consult-form').addEventListener('submit', (e) => {
      e.preventDefault();
      byId('consult-result').textContent =
        'Demo request for ' +
        byId('specialty').value +
        ' · Rahul Sharma, 52 · Severe chest pain and breathing difficulty. No request was sent.';
    });
    byId('specialty').addEventListener('change', () => byId('consult-result').replaceChildren());
  });
  function contactLink(label, href) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    byId('contact-links').append(a);
  }
  if (siteDetails.email) contactLink(siteDetails.email, 'mailto:' + siteDetails.email);
  if (siteDetails.phone) contactLink(siteDetails.phone, 'tel:' + siteDetails.phone);
  siteDetails.social.forEach(({ label, url }) => contactLink(label, url));
}

window.addEventListener('DOMContentLoaded', () => {
  icons();
  setupNav();
  setupInfo();
  setupMotion();
});

const RoleConfig = {
  patient: {
    label: 'Patient / Family',
    desc: 'Manage your health information and emergency details.',
    icon: 'users',
    bg: 'bg-mint',
    loginTitle: 'Login as Patient / Family',
    loginFields: [
      {
        name: 'mobile',
        label: 'Mobile Number',
        type: 'tel',
        placeholder: '10-digit mobile number',
        validate: 'mobile',
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: '••••••••',
        validate: 'requiredOnly',
      },
    ],
    canRegister: true,
  },
  doctor: {
    label: 'Doctor',
    desc: 'Manage incoming cases and coordinate patient care.',
    icon: 'stethoscope',
    bg: 'bg-sgreen',
    loginTitle: 'Login as Doctor',
    loginFields: [
      {
        name: 'idOrEmail',
        label: 'Registration Number / Email / Mobile',
        type: 'text',
        placeholder: 'MCI-XXXXXX, you@hospital.in or mobile number',
        validate: 'requiredOnly',
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: '••••••••',
        validate: 'requiredOnly',
      },
    ],
    canRegister: true,
  },
  hospital: {
    label: 'Hospital',
    desc: 'Manage emergency cases, beds, doctors and hospital readiness.',
    icon: 'hospital',
    bg: 'bg-bg',
    loginTitle: 'Login as Hospital',
    loginFields: [
      {
        name: 'idOrEmail',
        label: 'Hospital ID / Email',
        type: 'text',
        placeholder: 'HOSP-1042 or admin@hospital.in',
        validate: 'requiredOnly',
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: '••••••••',
        validate: 'requiredOnly',
      },
    ],
    canRegister: true,
  },
  admin: {
    label: 'Administrator',
    desc: 'Manage the JanSeva healthcare network.',
    icon: 'shield',
    bg: '',
    loginTitle: 'Login as Administrator',
    loginFields: [
      {
        name: 'adminId',
        label: 'Admin ID',
        type: 'text',
        placeholder: 'ADM-0001',
        validate: 'requiredOnly',
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: '••••••••',
        validate: 'requiredOnly',
      },
    ],
    canRegister: false,
  },
};

let currentRole = null; // 'patient' | 'doctor' | 'hospital' | 'admin'
let currentMode = 'login'; // 'login' | 'register'
let regStep = 1; // patient wizard step (1..3)
const PatientDraft = { personal: {}, emergency: {}, medical: {}, security: {} };

/* ============================================================
   MODAL OPEN / CLOSE / NAVIGATION
   ============================================================ */
function openAuth(role) {
  if (authDialog.classList.contains('hidden')) returnFocus = document.activeElement;
  setMenu(false);
  byId('mainSite').inert = true;
  authDialog.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  if (role) selectRole(roleKeyFromLabel(role));
  else goStep('stepRole');
  icons();
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-open-role]');
  if (!trigger) return;
  const role = trigger.dataset.openRole;
  if (role) openAuth(role);
});

function closeAuth() {
  if (authDialog.classList.contains('hidden')) return;
  authDialog.classList.add('hidden');
  byId('mainSite').inert = false;
  byId('modeArea').replaceChildren();
  clearDraft();
  returnFocus?.focus({ preventScroll: true });
  document.body.style.overflow = '';
}
function roleKeyFromLabel(l) {
  const map = {
    'Patient / Family': 'patient',
    Doctor: 'doctor',
    Hospital: 'hospital',
    Administrator: 'admin',
  };
  return map[l] || l.toLowerCase();
}
function goStep(id) {
  document.querySelectorAll('.auth-step').forEach((s) => s.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
  authDialog.querySelector('.auth-right').scrollTop = 0;
  byId(id).focus({ preventScroll: true });
}
function clearDraft() {
  for (const key in PatientDraft) PatientDraft[key] = {};
}
function selectRole(role) {
  clearDraft();
  currentRole = role;
  regStep = 1;
  document.getElementById('choiceRoleLabel').textContent = RoleConfig[role].label;
  goStep('stepChoice');
  const cfg = RoleConfig[role];
  const regTab = document.getElementById('tabRegister');
  if (!cfg.canRegister) {
    regTab.classList.add('hidden');
  } else {
    regTab.classList.remove('hidden');
  }
  showAuthMode('login');
}
function showAuthMode(mode) {
  currentMode = mode;
  clearDraft();
  authDialog.querySelector('.auth-right').scrollTop = 0;
  byId('tabLogin').setAttribute('aria-pressed', String(mode === 'login'));
  byId('tabRegister').setAttribute('aria-pressed', String(mode === 'register'));
  document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('tabRegister').classList.toggle('active', mode === 'register');
  const area = document.getElementById('modeArea');
  if (mode === 'login') area.innerHTML = renderLogin(currentRole);
  else area.innerHTML = currentRole === 'admin' ? renderAdminRestricted() : renderRegister(currentRole);
  icons();
  wireForm();
}

/* ============================================================
   VALIDATION
   ============================================================ */
const V = {
  required: (v) => (v.trim().length > 0 ? '' : 'This field is required.'),
  requiredOnly: (v) => (v.trim().length > 0 ? '' : 'This field is required.'),
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.',
  mobile: (v) => (/^[6-9]\d{9}$/.test(v.trim()) ? '' : 'Please enter a valid 10-digit mobile number.'),
  dob: (v) => (v ? '' : 'Please enter your date of birth.'),
  password: (v) =>
    v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)
      ? ''
      : 'Password must be at least 8 characters and include a letter and a number.',
};
function validateField(el) {
  const rule = el.dataset.validate;
  if (!rule) return true;
  const wrap = el.closest('.field') || el.parentElement;
  let msg = '';
  if (el.type === 'checkbox') {
    msg = el.checked ? '' : 'Please accept the terms to continue.';
  } else if (rule === 'confirm') {
    const other = document.querySelector(`[name="${el.dataset.matches}"]`);
    msg = other && el.value === other.value && el.value.length > 0 ? '' : 'Passwords do not match.';
  } else {
    msg = V[rule] ? V[rule](el.value) : '';
  }
  if (!wrap) return !msg;
  el.setAttribute('aria-invalid', String(!!msg));
  wrap.classList.toggle('error', !!msg);
  const errEl = wrap.querySelector('.err');
  if (errEl) errEl.textContent = msg;
  return !msg;
}
function validateForm(form) {
  let ok = true;
  form.querySelectorAll('[data-validate]').forEach((el) => {
    if (!validateField(el)) ok = false;
  });
  if (!ok) form.querySelector('[aria-invalid="true"]')?.focus();
  return ok;
}
function wireForm() {
  const area = byId('modeArea');
  area.querySelectorAll('.field').forEach((wrap) => {
    const el = wrap.querySelector('input,select,textarea');
    const label = wrap.querySelector('label');
    if (!el || !label) return;
    el.id = 'auth-' + el.name;
    label.htmlFor = el.id;
    if (el.hasAttribute('data-validate')) el.setAttribute('aria-required', 'true');
    const message = wrap.querySelector('.err');
    if (message) {
      message.id = el.id + '-error';
      message.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-describedby', message.id);
    }
  });
  if (!area.contains(document.activeElement) && !document.activeElement.closest('.tab-switch')) {
    const heading = area.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  document.querySelectorAll('#modeArea [data-validate]').forEach((el) => {
    el.addEventListener('blur', () => validateField(el));
    el.addEventListener('input', () => {
      const wrap = el.closest('.field') || el.parentElement;
      if (wrap?.classList.contains('error')) validateField(el);
    });
  });

  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.closest('.password-wrap')?.querySelector('input');
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      input.focus();
    });
  });
}

/* ============================================================
   FIELD RENDER HELPERS
   ============================================================ */
function field(f) {
  const req = f.validate ? `data-validate="${f.validate}"` : '';
  const matches = f.matches ? `data-matches="${f.matches}"` : '';
  if (f.type === 'select') {
    return `<div class="field"><label>${f.label}</label>
      <select name="${f.name}" ${req} ${matches}>
        <option value="">Select ${f.label}</option>
        ${f.options.map((o) => `<option value="${o}">${o}</option>`).join('')}
      </select>
      <span class="err"></span></div>`;
  }
  if (f.type === 'file') {
    return `<div class="field"><label>${f.label}${f.optional ? ' <span class="hint">(optional)</span>' : ''}</label>
      <input type="file" name="${f.name}" ${f.multiple ? 'multiple' : ''}></div>`;
  }
  if (f.type === 'textarea') {
    return `<div class="field"><label>${f.label}${f.optional ? ' <span class="hint">(optional)</span>' : ''}</label>
      <textarea name="${f.name}" rows="2" placeholder="${f.placeholder || ''}" ${req}></textarea>
      <span class="err"></span></div>`;
  }
  if (f.type === 'password') {
    return `<div class="field"><label>${f.label}${f.optional ? ' <span class="hint">(optional)</span>' : ''}</label>
      <div class="password-wrap">
        <input class="password-input" type="password" name="${f.name}" placeholder="${f.placeholder || ''}" ${req} ${matches}>
        <button type="button" class="password-toggle" aria-label="Show password">Show</button>
      </div>
      <span class="err"></span></div>`;
  }

  return `<div class="field"><label>${f.label}${f.optional ? ' <span class="hint">(optional)</span>' : ''}</label>
    <input type="${f.type}" name="${f.name}" placeholder="${f.placeholder || ''}" ${req} ${matches}>
    <span class="err"></span></div>`;
}
function grid(fields, two = true) {
  return `<div class="form-grid ${two ? 'two' : ''}">${fields.map(field).join('')}</div>`;
}

/* ============================================================
   LOGIN RENDER
   ============================================================ */
function renderLogin(role) {
  const cfg = RoleConfig[role];
  return `
   <form id="loginForm" onsubmit="return submitLogin(event)">
    <h2>${cfg.loginTitle}</h2>
    <div class="mt-5">${grid(cfg.loginFields, false)}</div>
    <div class="flex items-center justify-between mt-1">
      <span></span>
      <a href="#" class="text-xs font-semibold text-teal1" onclick="return notify(event,'Password reset is not available in this demo.')">Forgot Password?</a>
    </div>
    <button type="submit" class="btn mt-5 w-full rounded-full bg-teal1 text-white py-3.5 font-semibold">Login <i data-lucide="arrow-right" aria-hidden="true"></i></button>
    ${
      cfg.canRegister
        ? `<p class="mt-4 text-center text-sm text-ink2">Don't have an account?
      <a href="#" class="text-teal1 font-bold" onclick="event.preventDefault();showAuthMode('register')">Create Account</a></p>`
        : ''
    }
    <p class="demo-note">${role === 'admin' ? 'Administrator sign-in is restricted to provisioned accounts.' : 'Use your registered JanSeva credentials.'}</p>
   </form>`;
}

async function submitLogin(e) {
  e.preventDefault();

  if (!validateForm(e.target)) return false;

  const credentials = Object.fromEntries(new FormData(e.target).entries());

  const role = currentRole || 'patient';

  let endpoint = '/janseva/patient-auth/login';
  let payload = { password: credentials.password };

  if (role === 'doctor') {
    endpoint = '/janseva/doctor/auth/login';
    payload.identifiers = credentials.idOrEmail;
  } else if (role === 'hospital') {
    endpoint = '/janseva/hospital/auth/login-hospital';
    payload.hospitalId = credentials.idOrEmail || credentials.hospitalId || credentials.email;
  } else {
    // Patient form uses name="mobile"
    // Send mobile number using the identifier property
    payload.identifier =
      credentials.mobile || credentials.emailormobile || credentials.email || credentials.identifier;
  }

  if (role === 'patient' && !payload.identifier) {
    notify(e, 'Please enter your mobile number or email.');
    return false;
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed.');
    }

    if (role === 'hospital') {
      if (data.accessToken) {
        sessionStorage.setItem('janseva_hospital_token', data.accessToken);
      }

      window.location.href = '/janseva/hospital/auth/dashboard';
      return false;
    }

    if (role === 'doctor') {
      window.location.href = '/janseva/doctor/auth/doctorDash';
      return false;
    }

    window.location.href = '/janseva/patient/dashboard';
  } catch (error) {
    notify(e, error.message || 'Could not reach the server. Please try again.');
  }

  return false;
}

/* ============================================================
   ADMIN RESTRICTED
   ============================================================ */
function renderAdminRestricted() {
  return `<div class="text-center py-6">
    <div class="mx-auto w-14 h-14 rounded-2xl bg-mint grid place-items-center text-teal1"><i data-lucide="shield-alert"></i></div>
    <h2 class="mt-4">Administrator access is restricted.</h2>
    <p class="text-ink2 mt-2 text-sm max-w-sm mx-auto">Administrator accounts are provisioned internally by JanSeva. Please use your assigned Admin ID and password to log in.</p>
    <button class="btn mt-5 rounded-full bg-teal1 text-white px-6 py-3 font-semibold text-sm" onclick="showAuthMode('login')">Back to Admin Login</button>
   </div>`;
}

/* ============================================================
   REGISTER RENDER — routed by role
   ============================================================ */
function renderRegister(role) {
  if (role === 'patient') return renderPatientStep(1);
  if (role === 'doctor') return renderDoctorRegister();
  if (role === 'hospital') return renderHospitalRegister();
  return '';
}

/* ============================================================
   PATIENT REGISTRATION — 3-STEP WIZARD
   (Personal, Emergency & Medical, Account Security)
   ============================================================ */
const PatientSteps = ['Personal Information', 'Emergency & Medical Information', 'Account Security'];

function progressBar(step, total) {
  let segs = '';
  for (let i = 1; i <= total; i++) {
    segs += `<div class="seg ${i < step ? 'done' : i === step ? 'current' : ''}"></div>`;
  }
  return `<div class="progress">${segs}</div><p class="progress-label">Step ${step} of ${total} — ${PatientSteps[step - 1]}</p>`;
}

function renderPatientStep(step) {
  regStep = step;

  const nav = (isLast) => `
    <div class="flex gap-3 mt-6">
      ${step > 1 ? `<button type="button" class="btn flex-1 rounded-full border border-line py-3 font-semibold" onclick="patientNav(${step - 1})">Back</button>` : ''}
      <button type="submit" class="btn flex-1 rounded-full bg-teal1 text-white py-3 font-semibold">${isLast ? 'Create Account <i data-lucide="arrow-right" aria-hidden="true"></i>' : 'Continue'}</button>
    </div>`;

  let body = '';

  /* ---------- STEP 1 — Personal Information ---------- */
  if (step === 1) {
    body = grid([
      {
        name: 'fullName',
        label: 'Full Name',
        type: 'text',
        placeholder: 'e.g. Rahul Sharma',
        validate: 'required',
      },
      { name: 'dob', label: 'Date of Birth', type: 'date', validate: 'dob' },
      {
        name: 'gender',
        label: 'Gender',
        type: 'select',
        options: ['Male', 'Female', 'Other', 'Prefer not to say'],
        validate: 'required',
      },
      {
        name: 'mobile',
        label: 'Mobile Number',
        type: 'tel',
        placeholder: '10-digit mobile number',
        validate: 'mobile',
      },
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'you@example.com',
        validate: 'email',
      },
      {
        name: 'district',
        label: 'District',
        type: 'text',
        placeholder: 'district',
        validate: 'required',
      },
      { name: 'city', label: 'City', type: 'text', placeholder: 'City', validate: 'required' },
      { name: 'state', label: 'State', type: 'text', placeholder: 'State', validate: 'required' },
      { name: 'pin', label: 'PIN Code', type: 'text', placeholder: '6-digit PIN', validate: 'required' },
    ]);
  } else if (step === 2) {

  /* ---------- STEP 2 — Emergency + Medical Information ---------- */
    body = `
      <div class="section-title">Emergency Information</div>
      ${grid([
        {
          name: 'bloodGroup',
          label: 'Blood Group',
          type: 'select',
          options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'None'],
          validate: 'required',
        },
        {
          name: 'ecName',
          label: 'Emergency Contact Name',
          type: 'text',
          placeholder: 'Full name',
          validate: 'required',
        },
        {
          name: 'ecNumber',
          label: 'Emergency Contact Number',
          type: 'tel',
          placeholder: '10-digit mobile number',
          validate: 'mobile',
        },
        {
          name: 'ecRelation',
          label: 'Relationship',
          type: 'select',
          options: ['Father', 'Mother', 'Brother', 'Sister', 'Spouse', 'Guardian', 'Other'],
          validate: 'required',
        },
      ])}
      <div class="section-title">Medical Information</div>
      <p class="text-sm text-ink2 -mt-2 mb-3">Only baseline information is collected here — you don't need to list every medical detail.</p>
      ${grid(
        [
          {
            name: 'allergies',
            label: 'Known Allergies',
            type: 'text',
            placeholder: 'e.g. Penicillin (or "None")',
            optional: true,
          },
          {
            name: 'medicalHistory',
            label: 'Existing Medical Conditions',
            type: 'text',
            placeholder: 'e.g. Hypertension (or "None")',
            optional: true,
          },
          {
            name: 'medications',
            label: 'Current Medications',
            type: 'text',
            placeholder: 'e.g. Amlodipine 5mg (or "None")',
            optional: true,
          },
          {
            name: 'additionalInfo',
            label: 'Previous Surgeries / Other Notes',
            type: 'text',
            placeholder: 'Optional',
            optional: true,
          },
        ],
        false,
      )}
    `;
  } else if (step === 3) {

  /* ---------- STEP 3 — Account Security ---------- */
    body = `
      ${grid(
        [
          {
            name: 'password',
            label: 'Create Password',
            type: 'password',
            placeholder: 'At least 8 characters',
            validate: 'password',
          },
          {
            name: 'confirmPassword',
            label: 'Confirm Password',
            type: 'password',
            placeholder: 'Re-enter password',
            validate: 'confirm',
            matches: 'password',
          },
        ],
        false,
      )}
      <div class="field mt-4">
        <label class="chip-check">
          <input type="checkbox" name="terms" data-validate="required">
          I agree to the JanSeva Terms &amp; Privacy Policy.
        </label>
        <span class="err"></span>
      </div>
      <div class="privacy-note">
        Your health information is sensitive. JanSeva uses role-based access so relevant information
        can be accessed only by authorized users according to the system's permissions.
      </div>
    `;
  }

  return `
    <button class="back-link" onclick="event.preventDefault();showAuthMode('login')"><i data-lucide="arrow-left" aria-hidden="true"></i> Back to Login</button>
    <h2>Create Your JanSeva Account</h2>
    <p class="sub">Create your profile so your relevant health information can be available when it matters.</p>
    ${progressBar(step, 3)}
    <form id="patientForm" class="mt-5" onsubmit="return patientSubmit(event, ${step})">
      <div class="section-title">${PatientSteps[step - 1]}</div>
      ${body}
      ${nav(step === 3)}
    </form>
    <p class="demo-note">Only submit information you are authorized to share.</p>
  `;
}

function patientNav(step) {
  saveCurrentStepDraft();
  document.getElementById('modeArea').innerHTML = renderPatientStep(step);
  const saved = step === 1 ? PatientDraft.personal : step === 2 ? PatientDraft.emergency : {};
  for (const [name, value] of Object.entries(saved)) {
    const input = byId('patientForm').elements.namedItem(name);
    if (input) input.value = value;
  }
  authDialog.querySelector('.auth-right').scrollTop = 0;
  icons();
  wireForm();
}

/* Saves the current step's form fields into PatientDraft.
   Step 2 covers BOTH emergency and medical fields visually,
   so its data is merged into both draft buckets. */
function saveCurrentStepDraft() {
  const form = document.getElementById('patientForm');
  if (!form) return;
  const data = Object.fromEntries(new FormData(form).entries());
  if (regStep === 1) {
    Object.assign(PatientDraft.personal, data);
  } else if (regStep === 2) {
    Object.assign(PatientDraft.emergency, data);
    Object.assign(PatientDraft.medical, data);
  } else if (regStep === 3) {
    Object.assign(PatientDraft.security, data);
  }
}

async function patientSubmit(e, step) {
  e.preventDefault();
  if (!validateForm(e.target)) return false;
  saveCurrentStepDraft();

  if (step < 3) {
    patientNav(step + 1);
    return false;
  }

  /* Step 3 complete — create account */
  const draft = PatientDraft;
  try {
    const response = await fetch('/janseva/patient-auth/register-patient', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        fullName: draft.personal.fullName,
        gender: draft.personal.gender,
        dateOfBirth: draft.personal.dob,
        mobNo: draft.personal.mobile,
        email: draft.personal.email,
        password: draft.security.password,
        address: {
          district: draft.personal.district,
          city: draft.personal.city,
          state: draft.personal.state,
          pincode: draft.personal.pin,
        },
        emergencyContact: {
          fullName: draft.emergency.ecName,
          mobNo: draft.emergency.ecNumber,
          relationship: draft.emergency.ecRelation,
        },
        bloodGroup: draft.emergency.bloodGroup,
        medicalHistory: draft.medical.medicalHistory || '',
        allergies: draft.medical.allergies || '',
        medications: draft.medical.medications || '',
        additionalInfo: draft.medical.additionalInfo || '',
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      notify(e, data.message || 'Registration failed.');
      return false;
    }
    window.location.href = '/janseva/patient-auth/login';
  } catch (err) {
    notify(e, 'Could not reach the server. Please try again.');
  }
  return false;
}

/* ---------- Doctor registration ---------- */
function renderDoctorRegister() {
  const specs = [
    'General Medicine',
    'Cardiology',
    'Neurology',
    'Pulmonology',
    'Trauma & Surgery',
    'Critical Care',
    'Pediatrics',
    'Orthopedics',
    'Other',
  ];
  return `
   <button class="back-link" onclick="event.preventDefault();showAuthMode('login')"><i data-lucide="arrow-left" aria-hidden="true"></i> Back to Login</button>
   <h2>Create Doctor Account</h2>
   <p class="sub">Review incoming cases and coordinate care once your credentials are verified.</p>
   <form id="doctorForm" class="mt-5" onsubmit="return doctorSubmit(event)">
     <div class="section-title">Personal Information</div>
     ${grid([
       {
         name: 'fullName',
         label: 'Full Name',
         type: 'text',
         placeholder: 'Dr. full name',
         validate: 'required',
       },
       {
         name: 'mobile',
         label: 'Mobile Number',
         type: 'tel',
         placeholder: '10-digit mobile number',
         validate: 'mobile',
       },
       {
         name: 'email',
         label: 'Email',
         type: 'email',
         placeholder: 'you@hospital.in',
         validate: 'email',
       },
       { name: 'dob', label: 'Date of Birth', type: 'date', validate: 'dob' },
       {
         name: 'gender',
         label: 'Gender',
         type: 'select',
         options: ['Male', 'Female', 'Other'],
         validate: 'required',
       },
     ])}
     <div class="section-title">Professional Information</div>
     ${grid([
       {
         name: 'regNumber',
         label: 'Medical Registration Number',
         type: 'text',
         placeholder: 'e.g. MCI-XXXXXX',
         validate: 'required',
       },
       {
         name: 'qualification',
         label: 'Qualifications',
         type: 'text',
         placeholder: 'e.g. MBBS, MD (Medicine)',
         validate: 'required',
       },
       {
         name: 'specialization',
         label: 'Specialization',
         type: 'select',
         options: specs,
         validate: 'required',
       },
       {
         name: 'experience',
         label: 'Years of Experience',
         type: 'number',
         placeholder: 'e.g. 6',
         validate: 'required',
       },
       {
         name: 'department',
         label: 'Department',
         type: 'text',
         placeholder: 'e.g. Cardiology',
         validate: 'required',
       },
       {
         name: 'hospitalId',
         label: 'Registered Hospital ID',
         type: 'text',
         placeholder: 'e.g. HOS20260001',
         validate: 'required',
       },
     ])}
     <div class="section-title">Account</div>
     ${grid([
       {
         name: 'password',
         label: 'Password',
         type: 'password',
         placeholder: 'At least 8 characters',
         validate: 'password',
       },
       {
         name: 'confirmPassword',
         label: 'Confirm Password',
         type: 'password',
         placeholder: 'Re-enter password',
         validate: 'confirm',
         matches: 'password',
       },
     ])}
     <div class="privacy-note">Your professional details are verified by the JanSeva team before your account is activated. Newly submitted accounts are marked <b>Verification Pending</b>.</div>
     <button type="submit" class="btn mt-6 w-full rounded-full bg-teal1 text-white py-3.5 font-semibold">Submit for Verification <i data-lucide="arrow-right" aria-hidden="true"></i></button>
   </form>
   <p class="demo-note">Your professional details are sent to JanSeva for account registration.</p>`;
}
async function doctorSubmit(e) {
  e.preventDefault();
  if (!validateForm(e.target)) return false;

  const form = new FormData(e.target);
  const qualifications = String(form.get('qualification') || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const payload = {
    fullName: form.get('fullName'),
    phone: form.get('mobile'),
    email: form.get('email'),
    dateOfBirth: form.get('dob'),
    gender: form.get('gender'),
    registrationNumber: form.get('regNumber'),
    qualification: qualifications,
    specialization: form.get('specialization'),
    department: form.get('department'),
    experienceYears: Number(form.get('experience')),
    hospitalId: form.get('hospitalId'),
    password: form.get('password'),
  };

  try {
    const response = await fetch('/janseva/doctor/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Doctor registration failed.');

    showSuccess('doctor', payload.fullName);
  } catch (error) {
    notify(e, error.message || 'Could not reach the server. Please try again.');
  }
  return false;
}

/* ---------- Hospital registration ---------- */
function renderHospitalRegister() {
  return `
   <button class="back-link" onclick="event.preventDefault();showAuthMode('login')"><i data-lucide="arrow-left" aria-hidden="true"></i> Back to Login</button>
   <h2>Register Your Hospital</h2>
   <p class="sub">Manage beds, doctors and incoming emergency cases once verified.</p>
   <form id="hospitalForm" class="mt-5" onsubmit="return hospitalSubmit(event)">
     <div class="section-title">Hospital Information</div>
     ${grid([
       {
         name: 'name',
         label: 'Hospital Name',
         type: 'text',
         placeholder: 'Hospital name',
         validate: 'required',
       },
       {
         name: 'regNumber',
         label: 'Hospital Registration Number',
         type: 'text',
         placeholder: 'Registration number',
         validate: 'required',
       },
       {
         name: 'type',
         label: 'Hospital Type',
         type: 'select',
         options: ['Government', 'Private', 'Other'],
         validate: 'required',
       },
     ])}
     <div class="section-title">Contact</div>
     ${grid([
       {
         name: 'email',
         label: 'Official Email',
         type: 'email',
         placeholder: 'admin@hospital.in',
         validate: 'email',
       },
       {
         name: 'phone',
         label: 'Phone Number',
         type: 'tel',
         placeholder: '10-digit number',
         validate: 'mobile',
       },
       {
         name: 'emgPhone',
         label: 'Emergency Contact Number',
         type: 'tel',
         placeholder: '10-digit number',
         validate: 'mobile',
       },
     ])}
     <div class="section-title">Location</div>
     ${grid([
       {
         name: 'address',
         label: 'Address',
         type: 'text',
         placeholder: 'Street address',
         validate: 'required',
       },
       { name: 'city', label: 'City', type: 'text', placeholder: 'City', validate: 'required' },
       {
         name: 'district',
         label: 'District',
         type: 'text',
         placeholder: 'District',
         validate: 'required',
       },
       { name: 'state', label: 'State', type: 'text', placeholder: 'State', validate: 'required' },
       {
         name: 'pin',
         label: 'PIN Code',
         type: 'text',
         placeholder: '6-digit PIN',
         validate: 'required',
       },
     ])}
     <div class="section-title">Hospital Capacity</div>
     ${grid([
       {
         name: 'totalBeds',
         label: 'Total Beds',
         type: 'number',
         placeholder: 'e.g. 120',
         validate: 'required',
       },
       {
         name: 'emgBeds',
         label: 'Emergency Beds',
         type: 'number',
         placeholder: 'e.g. 20',
         validate: 'required',
       },
       {
         name: 'icuBeds',
         label: 'ICU Beds',
         type: 'number',
         placeholder: 'e.g. 15',
         validate: 'required',
       },
       {
         name: 'ot',
         label: 'OT Availability',
         type: 'select',
         options: ['Available', 'Not Available'],
         validate: 'required',
       },
     ])}
     <div class="section-title">Medical Services</div>
     <div class="flex flex-wrap gap-2">
      ${[
        'Emergency Department',
        'Cardiology',
        'Neurology',
        'Pulmonology',
        'Trauma',
        'Critical Care',
        'Other',
      ]
        .map(
          (s) => `
       <label class="chip-check"><input type="checkbox" name="services"> ${s}</label>`,
        )
        .join('')}
     </div>
     <div class="section-title">Hospital Administrator</div>
     ${grid([
       {
         name: 'adminName',
         label: 'Name',
         type: 'text',
         placeholder: 'Administrator name',
         validate: 'required',
       },
       {
         name: 'adminEmail',
         label: 'Email',
         type: 'email',
         placeholder: 'admin@hospital.in',
         validate: 'email',
       },
       {
         name: 'adminPhone',
         label: 'Phone',
         type: 'tel',
         placeholder: '10-digit number',
         validate: 'mobile',
       },
     ])}
     <div class="section-title">Documents</div>
     <div class="form-grid two">
       ${field({ name: 'hospCert', label: 'Hospital Registration Certificate', type: 'file' })}
       ${field({ name: 'verifyDocs', label: 'Required Verification Documents', type: 'file', multiple: true })}
     </div>
     <div class="section-title">Account</div>
     ${grid([
       {
         name: 'password',
         label: 'Password',
         type: 'password',
         placeholder: 'At least 8 characters',
         validate: 'password',
       },
       {
         name: 'confirmPassword',
         label: 'Confirm Password',
         type: 'password',
         placeholder: 'Re-enter password',
         validate: 'confirm',
         matches: 'password',
       },
     ])}
     <div class="privacy-note">Contact the JanSeva team about document verification. Selecting a file here does not send it to the server.</div>
     <button type="submit" class="btn mt-6 w-full rounded-full bg-teal1 text-white py-3.5 font-semibold">Submit Hospital for Verification <i data-lucide="arrow-right" aria-hidden="true"></i></button>
   </form>
   <p class="demo-note">The current form submits hospital identity, address, phone and account details. Supporting documents and capacity details are not uploaded.</p>`;
}
async function hospitalSubmit(e) {
  e.preventDefault();
  if (!validateForm(e.target)) return false;

  const form = new FormData(e.target);
  const payload = {
    hospitalName: form.get('name'),
    registrationNo: form.get('regNumber'),
    password: form.get('password'),
    ownership: form.get('type').toLowerCase() === 'government' ? 'government' : 'private',
    address: {
      street: form.get('address'),
      city: form.get('city'),
      district: form.get('district'),
      state: form.get('state'),
      pincode: form.get('pin'),
    },
    contacts: {
      email: form.get('email'),
      phone: form.get('phone'),
    },
    emergencyServices: ['General Emergency'],
    departments: ['Emergency Medicine'],
    ambulanceService: false,
  };

  try {
    const response = await fetch('/janseva/hospital/auth/register-hospital', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Hospital registration failed.');

    sessionStorage.setItem('janseva_hospital_token', data.accessToken);
    window.location.href = '/janseva/hospital/auth/dashboard';
  } catch (error) {
    notify(e, error.message);
  }
  return false;
}

/* ============================================================
   SUCCESS SCREEN
   ============================================================ */
function showSuccess(role, name) {
  const pendingRoles = ['doctor', 'hospital'];
  const statusHtml = pendingRoles.includes(role)
    ? `<span class="status-pill status-pending"><i data-lucide="clock" style="width:13px;height:13px"></i>Verification Pending</span>`
    : '';
  document.getElementById('stepSuccess').innerHTML = `
   <div class="success-box">
     <div class="tick"><i data-lucide="check"></i></div>
     <h2>Account Created Successfully</h2>
     <p class="text-ink2 mt-2 text-sm">${role === 'patient' ? 'Complete your health profile to make your relevant information available when it matters.' : 'Your submission is being reviewed by the JanSeva team.'}</p>
     ${statusHtml ? `<div class="mt-3">${statusHtml}</div>` : ''}
     <button class="btn mt-6 rounded-full bg-teal1 text-white px-7 py-3 font-semibold" onclick="openAuth('${role}')">
       Go to Login <i data-lucide="arrow-right" aria-hidden="true"></i>
     </button>
   </div>`;
  goStep('stepSuccess');
  icons();
}

function notify(e, msg) {
  e.preventDefault();
  document.querySelector('.toast')?.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'alert');
  toast.textContent = msg;
  authDialog.append(toast);
  setTimeout(() => toast.remove(), 4500);
  return false;
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!menu.inert) {
      setMenu(false);
      menuToggle.focus();
    } else closeAuth();
  }
  if (e.key !== 'Tab' || authDialog.classList.contains('hidden')) return;
  const focusable = [
    ...authDialog.querySelectorAll('button:not([disabled]),a[href],input,textarea,select'),
  ].filter((el) => el.getClientRects().length);
  const first = focusable[0],
    last = focusable.at(-1);
  if (e.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});
document.addEventListener('click', (e) => {
  if (e.target === authDialog) closeAuth();
});
