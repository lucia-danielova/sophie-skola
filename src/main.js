import './styles/base.css';
import { supabaseConfig } from './config/env.js';
import { checkSupabaseConnection, getSupabase } from './lib/supabaseClient.js';
import {
  decryptPrivateProfile,
  encryptPrivateProfile,
  MAX_PRIVATE_PROFILE_BYTES,
  PrivateProfileError,
} from './lib/privateProfileVault.js';
import { registerServiceWorker } from './pwa/registerServiceWorker.js';

const STATE_LABELS = {
  queued: 'Čaká na overenie',
  pending: 'Overujem…',
  ok: 'V poriadku',
  info: 'Informácia',
  warning: 'Upozornenie',
  error: 'Chyba',
  skipped: 'Preskočené',
};

const STATE_ICONS = {
  queued: '',
  pending: '',
  ok: '✓',
  info: 'i',
  warning: '!',
  error: '✕',
  skipped: '–',
};

// Minimálny čas medzi hláškou „Prebieha kontrola…“ a výsledkom, aby čítačka obrazovky
// zachytila obe zmeny aj vtedy, keď kontrola skončí okamžite.
const MIN_ANNOUNCE_GAP_MS = 500;
// Pri prvom spustení počkáme na načítanie stránky, aby výsledok nezanikol v čítaní stránky.
const FIRST_RUN_SETTLE_MS = 1000;

const CONFIG_HINT = [
  'Skopíruj súbor .env.example do .env.local, doplň adresu projektu a verejný kľúč zo Supabase (',
  { text: 'Project Settings › API Keys', lang: 'en' },
  ') a reštartuj npm run dev. Pre GitHub Pages ich ulož ako GitHub Secrets.',
];

const statusRegion = document.getElementById('boot-status');
const retryButton = document.getElementById('retry-checks');
const accountSection = document.getElementById('account-section');
const accountStatus = document.getElementById('account-status');
const accountBlocked = document.getElementById('account-blocked');
const loginPanel = document.getElementById('login-panel');
const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const signedInPanel = document.getElementById('signed-in-panel');
const accountIdentity = document.getElementById('account-identity');
const signOutButton = document.getElementById('sign-out');
const studentPicker = document.getElementById('student-picker');
const studentSelect = document.getElementById('student-select');
const studentEmpty = document.getElementById('student-empty');
const privateProfilePanel = document.getElementById('private-profile-panel');
const privateProfileTitle = document.getElementById('private-profile-title');
const privateProfileHelp = document.getElementById('private-profile-help');
const unlockForm = document.getElementById('unlock-form');
const unlockPassword = document.getElementById('unlock-password');
const unlockError = document.getElementById('unlock-error');
const studentProfileMissing = document.getElementById('student-profile-missing');
const createProfileForm = document.getElementById('create-profile-form');
const profileFile = document.getElementById('profile-file');
const createPassword = document.getElementById('create-password');
const confirmPassword = document.getElementById('confirm-password');
const createError = document.getElementById('create-error');
const replaceControls = document.getElementById('replace-controls');
const startReplaceButton = document.getElementById('start-replace');
const replaceProfileForm = document.getElementById('replace-profile-form');
const replacementFile = document.getElementById('replacement-file');
const replacementPassword = document.getElementById('replacement-password');
const replacementConfirmPassword = document.getElementById('replacement-confirm-password');
const replacementConfirm = document.getElementById('replacement-confirm');
const replacementError = document.getElementById('replacement-error');
const cancelReplaceButton = document.getElementById('cancel-replace');
const profileContent = document.getElementById('profile-content');
const profileData = document.getElementById('profile-data');
const profileDataTitle = document.getElementById('profile-data-title');
const lockProfileButton = document.getElementById('lock-profile');

let supabase;
let authInitialized = false;
let authSubscription;
let authGeneration = 0;
let profileGeneration = 0;
let currentUser = null;
let isAdmin = false;
let selectedStudentId = null;
let selectedStudentName = '';
let savedEnvelope = null;

function setHidden(element, hidden) {
  element.hidden = hidden;
}

function setAccountMessage(message) {
  accountStatus.textContent = message;
}

function concealPassword(inputId) {
  const input = document.getElementById(inputId);
  input.type = 'password';
  document.querySelector(`[data-reveal="${inputId}"]`)?.setAttribute('aria-pressed', 'false');
}

function setAlert(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function setFormBusy(form, busy) {
  if (!form) return;
  form.dataset.busy = String(busy);
  const submitButton = form.querySelector('button[type="submit"]');
  if (!submitButton) return;
  if (busy) {
    submitButton.setAttribute('aria-disabled', 'true');
  } else {
    submitButton.removeAttribute('aria-disabled');
  }
}

function clearPrivateProfileView() {
  profileData.replaceChildren();
  profileContent.hidden = true;
  profileContent.setAttribute('aria-busy', 'false');
  unlockPassword.value = '';
  concealPassword('unlock-password');
  setAlert(unlockError, '');
}

function clearAccountData() {
  authGeneration += 1;
  profileGeneration += 1;
  currentUser = null;
  isAdmin = false;
  selectedStudentId = null;
  selectedStudentName = '';
  savedEnvelope = null;
  accountIdentity.textContent = '';
  studentSelect.replaceChildren();
  clearPrivateProfileView();
  setHidden(signedInPanel, true);
  setHidden(studentPicker, true);
  setHidden(studentEmpty, true);
  setHidden(privateProfilePanel, true);
  setHidden(unlockForm, true);
  setHidden(studentProfileMissing, true);
  setHidden(createProfileForm, true);
  setHidden(replaceControls, true);
  setHidden(replaceProfileForm, true);
  loginPassword.value = '';
  createPassword.value = '';
  confirmPassword.value = '';
  replacementPassword.value = '';
  replacementConfirmPassword.value = '';
  concealPassword('login-password');
  concealPassword('create-password');
  concealPassword('replacement-password');
  replacementConfirm.checked = false;
  setAlert(loginError, '');
  setAlert(createError, '');
  setAlert(replacementError, '');
}

function displayProfileValue(value) {
  if (Array.isArray(value)) {
    const list = document.createElement('ol');
    for (const item of value) {
      const entry = document.createElement('li');
      entry.append(displayProfileValue(item));
      list.append(entry);
    }
    return list;
  }

  if (value !== null && typeof value === 'object') {
    const list = document.createElement('dl');
    for (const [key, nestedValue] of Object.entries(value)) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = key;
      description.append(displayProfileValue(nestedValue));
      row.append(term, description);
      list.append(row);
    }
    return list.childElementCount > 0 ? list : document.createTextNode('Bez údajov');
  }

  const text = document.createElement('span');
  text.textContent = value === null ? 'Neuvedené' : String(value);
  return text;
}

function showPrivateProfile(profile) {
  clearPrivateProfileView();
  unlockForm.hidden = true;
  createProfileForm.hidden = true;
  replaceProfileForm.hidden = true;
  studentProfileMissing.hidden = true;
  replaceControls.hidden = !isAdmin;
  profileData.append(displayProfileValue(profile));
  profileContent.hidden = false;
  setAccountMessage('Profil je odomknutý. Údaje sú zobrazené iba v tomto okne.');
  profileDataTitle.focus();
}

function profileQueryError(error) {
  if (error?.code === 'PGRST205' || error?.code === '42P01') {
    return 'Tabuľka súkromného profilu chýba. V Supabase spusti aktuálny supabase_schema.sql.';
  }
  return 'Profil sa nepodarilo načítať. Skontroluj pripojenie a oprávnenia účtu.';
}

function setAccountUnavailable(message) {
  clearAccountData();
  accountSection.hidden = false;
  loginPanel.hidden = true;
  signedInPanel.hidden = true;
  accountBlocked.textContent = message;
  accountBlocked.hidden = false;
  setAccountMessage(message);
}

function focusProfileNextStep() {
  if (isAdmin && !studentPicker.hidden) {
    studentSelect.focus();
  } else if (!privateProfilePanel.hidden && !unlockForm.hidden) {
    unlockPassword.focus();
  } else if (!privateProfilePanel.hidden && !createProfileForm.hidden) {
    profileFile.focus();
  } else if (!privateProfilePanel.hidden) {
    privateProfileTitle.focus();
  } else {
    signOutButton.focus();
  }
}

async function loadSelectedPrivateProfile(requestId) {
  const generation = requestId ?? ++profileGeneration;
  clearPrivateProfileView();
  setAlert(createError, '');
  setAlert(replacementError, '');
  setHidden(replaceProfileForm, true);
  setHidden(privateProfilePanel, !selectedStudentId);
  if (!selectedStudentId) return;

  privateProfilePanel.setAttribute('aria-busy', 'true');
  setAccountMessage('Načítavam šifrovaný profil…');
  try {
    const { data, error } = await supabase
      .from('private_profiles')
      .select('student_id, version, kdf_iterations, salt, iv, ciphertext, updated_at')
      .eq('student_id', selectedStudentId)
      .maybeSingle();
    if (generation !== profileGeneration) return;
    if (error) {
      setHidden(privateProfilePanel, true);
      setAccountMessage(profileQueryError(error));
      return;
    }

    savedEnvelope = data;
    privateProfileTitle.textContent = `Súkromný profil: ${selectedStudentName}`;
    privateProfileHelp.textContent = isAdmin
      ? 'Profil je zdieľaný so študentským účtom. Použite rovnaké heslo profilu na oboch účtoch.'
      : 'Profil vytvoril rodič. Zadaj heslo profilu, ktoré s tebou rodič zdieľal.';

    if (data) {
      setHidden(unlockForm, false);
      setHidden(createProfileForm, true);
      setHidden(studentProfileMissing, true);
      setHidden(replaceControls, isAdmin ? false : true);
      setAccountMessage('Našiel sa šifrovaný profil. Zadaj heslo profilu na jeho odomknutie.');
    } else if (isAdmin) {
      setHidden(unlockForm, true);
      setHidden(createProfileForm, false);
      setHidden(studentProfileMissing, true);
      setHidden(replaceControls, true);
      setAccountMessage('Profil zatiaľ neexistuje. Môžeš bezpečne importovať školské údaje.');
    } else {
      setHidden(unlockForm, true);
      setHidden(createProfileForm, true);
      setHidden(studentProfileMissing, false);
      setHidden(replaceControls, true);
      studentProfileMissing.textContent = 'Súkromný profil ešte nevytvoril rodičovský účet.';
      setAccountMessage('Súkromný profil zatiaľ chýba.');
    }
  } catch {
    if (generation === profileGeneration) {
      setHidden(privateProfilePanel, true);
      setAccountMessage('Profil sa nepodarilo načítať. Skontroluj pripojenie a skús to znova.');
    }
  } finally {
    if (generation === profileGeneration) privateProfilePanel.setAttribute('aria-busy', 'false');
  }
}

async function showAuthenticatedSession(session, moveFocus = false) {
  const user = session?.user ?? null;
  if (!user) {
    clearAccountData();
    loginPanel.hidden = false;
    setAccountMessage('Prihlás sa pomocou účtu vytvoreného rodičom.');
    if (moveFocus) loginEmail.focus();
    return;
  }
  if (currentUser?.id === user.id && !signedInPanel.hidden) return;

  clearAccountData();
  currentUser = user;
  const requestId = ++authGeneration;
  loginPanel.hidden = true;
  signedInPanel.hidden = false;
  setAccountMessage('Načítavam účet…');

  try {
    const { data: account, error } = await supabase
      .from('profiles')
      .select('id, role, display_name')
      .eq('id', user.id)
      .maybeSingle();
    if (requestId !== authGeneration) return;
    if (error) {
      setAccountMessage('Účet sa nepodarilo načítať. Skontroluj pripojenie a databázovú schému.');
      return;
    }
    if (!account || !['admin', 'student'].includes(account.role)) {
      setAccountMessage('Tento účet ešte nemá nastavenú rolu. Požiadaj rodiča o dokončenie nastavenia.');
      return;
    }

    isAdmin = account.role === 'admin';
    accountIdentity.textContent = isAdmin
      ? `Prihlásený rodičovský účet: ${account.display_name}`
      : `Prihlásený študentský účet: ${account.display_name}`;

    if (isAdmin) {
      const { data: students, error: studentsError } = await supabase
        .from('profiles')
        .select('id, display_name')
        .eq('role', 'student')
        .order('display_name');
      if (requestId !== authGeneration) return;
      if (studentsError) {
        setAccountMessage('Zoznam študentských profilov sa nepodarilo načítať.');
        return;
      }

      if (!students?.length) {
        studentEmpty.textContent = 'Najprv vytvor študentský účet a priraď mu rolu student podľa návodu v README.';
        studentEmpty.hidden = false;
        setAccountMessage('Zatiaľ nie je pripravený študentský účet.');
        return;
      }

      studentSelect.replaceChildren();
      for (const student of students) {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = student.display_name;
        studentSelect.append(option);
      }
      studentPicker.hidden = false;
      selectedStudentId = students[0].id;
      selectedStudentName = students[0].display_name;
    } else {
      selectedStudentId = account.id;
      selectedStudentName = account.display_name;
    }

    await loadSelectedPrivateProfile();
    if (requestId === authGeneration && moveFocus) focusProfileNextStep();
  } catch {
    if (requestId === authGeneration) setAccountMessage('Pri načítaní účtu nastala chyba. Skús to znova.');
  }
}

async function initializeAccount() {
  if (authInitialized) return;
  authInitialized = true;
  accountSection.hidden = false;
  accountBlocked.hidden = true;
  loginPanel.hidden = true;
  try {
    supabase = getSupabase();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        void showAuthenticatedSession(session);
      }, 0);
    });
    authSubscription = data.subscription;
    const { data: sessionData, error } = await supabase.auth.getSession();
    if (error) throw error;
    await showAuthenticatedSession(sessionData.session);
  } catch {
    authSubscription?.unsubscribe();
    authSubscription = undefined;
    authInitialized = false;
    setAccountUnavailable('Prihlásenie sa nepodarilo inicializovať. Obnov stránku alebo skús to znova.');
  }
}

function profileInputError(error) {
  if (error instanceof PrivateProfileError) {
    if (error.code === 'weak-passphrase') return 'Heslo profilu musí mať aspoň 12 znakov.';
    if (error.code === 'long-passphrase') return 'Heslo profilu môže mať najviac 256 znakov.';
    if (error.code === 'profile-too-large') return 'Súbor profilu je príliš veľký. Maximálna veľkosť je 2 MiB.';
    if (error.code === 'crypto-unavailable') return 'Šifrovanie nie je dostupné. Otvor aplikáciu cez zabezpečené HTTPS pripojenie.';
    if (error.code === 'invalid-envelope') return 'Uložené údaje profilu sú poškodené alebo majú nepodporovaný formát.';
    if (error.code === 'invalid-profile') return 'Súbor musí obsahovať objekt alebo zoznam vo formáte JSON.';
    if (error.code === 'unlock-failed') return 'Heslo nesedí alebo súbor profilu nie je možné odomknúť.';
  }
  if (error instanceof SyntaxError) return 'Vybraný súbor neobsahuje platný JSON.';
  return 'Operáciu sa nepodarilo dokončiť. Skontroluj súbor, pripojenie a oprávnenia účtu.';
}

async function readProfileFile(file) {
  if (!file) throw new Error('missing-file');
  if (file.size > MAX_PRIVATE_PROFILE_BYTES) throw new PrivateProfileError('profile-too-large');
  const value = JSON.parse(await file.text());
  if (value === null || typeof value !== 'object') throw new PrivateProfileError('invalid-profile');
  return value;
}

async function savePrivateProfile(form, mode) {
  if (form.dataset.busy === 'true') return;
  const isReplacement = mode === 'replace';
  const alertRegion = isReplacement ? replacementError : createError;
  const selectedFile = (isReplacement ? replacementFile : profileFile).files[0];
  const passphrase = (isReplacement ? replacementPassword : createPassword).value;
  const confirmation = (isReplacement ? replacementConfirmPassword : confirmPassword).value;
  setAlert(alertRegion, '');

  if (isReplacement && !replacementConfirm.checked) {
    setAlert(alertRegion, 'Potvrď, že chceš nahradiť aktuálny profil.');
    replacementConfirm.focus();
    return;
  }
  if (passphrase !== confirmation) {
    setAlert(alertRegion, 'Heslá profilu sa nezhodujú.');
    (isReplacement ? replacementConfirmPassword : confirmPassword).focus();
    return;
  }

  setFormBusy(form, true);
  privateProfilePanel.setAttribute('aria-busy', 'true');
  setAccountMessage('Šifrujem a ukladám profil…');
  try {
    const profile = await readProfileFile(selectedFile);
    const envelope = await encryptPrivateProfile(profile, passphrase, selectedStudentId);
    const mutation = isReplacement
      ? supabase.from('private_profiles').update(envelope).eq('student_id', selectedStudentId)
      : supabase.from('private_profiles').insert(envelope);
    const { data: saved, error } = await mutation.select('student_id').maybeSingle();
    if (error) {
      if (error.code === '23505') {
        throw new Error('Profil už existuje. Odomkni ho a použi voľbu na jeho nahradenie.');
      }
      if (error.code === '42501') {
        throw new Error('Tento účet nemá oprávnenie meniť súkromný profil.');
      }
      if (error.code === 'PGRST205' || error.code === '42P01') {
        throw new Error('Tabuľka súkromného profilu chýba. V Supabase spusti aktuálny supabase_schema.sql.');
      }
      throw new Error('Profil sa nepodarilo uložiť. Skontroluj pripojenie a oprávnenia účtu.');
    }
    if (!saved) throw new Error('Profil sa neuložil. Skontroluj oprávnenia účtu a skús to znova.');

    savedEnvelope = envelope;
    setHidden(createProfileForm, true);
    setHidden(replaceProfileForm, true);
    setHidden(replaceControls, false);
    profileFile.value = '';
    replacementFile.value = '';
    createPassword.value = '';
    confirmPassword.value = '';
    replacementPassword.value = '';
    replacementConfirmPassword.value = '';
    replacementConfirm.checked = false;
    showPrivateProfile(profile);
  } catch (error) {
    setAccountMessage('');
    setAlert(alertRegion, error instanceof Error && !(error instanceof PrivateProfileError) ? error.message : profileInputError(error));
  } finally {
    privateProfilePanel.setAttribute('aria-busy', 'false');
    setFormBusy(form, false);
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (loginForm.dataset.busy === 'true') return;
  setAlert(loginError, '');
  setFormBusy(loginForm, true);
  setAccountMessage('Overujem prihlasovacie údaje…');
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.value.trim(),
      password: loginPassword.value,
    });
    loginPassword.value = '';
    if (error || !data?.session) {
      setAccountMessage('');
      loginEmail.setAttribute('aria-invalid', 'true');
      loginPassword.setAttribute('aria-invalid', 'true');
      setAlert(loginError, 'Prihlásenie sa nepodarilo. Skontroluj e-mail a heslo a skús to znova.');
      return;
    }
    loginEmail.removeAttribute('aria-invalid');
    loginPassword.removeAttribute('aria-invalid');
    await showAuthenticatedSession(data.session, true);
  } catch {
    loginPassword.value = '';
    setAccountMessage('');
    loginEmail.setAttribute('aria-invalid', 'true');
    loginPassword.setAttribute('aria-invalid', 'true');
    setAlert(loginError, 'Prihlásenie sa nepodarilo. Skontroluj internetové pripojenie a skús to znova.');
  } finally {
    setFormBusy(loginForm, false);
  }
});

loginEmail.addEventListener('input', () => loginEmail.removeAttribute('aria-invalid'));
loginPassword.addEventListener('input', () => loginPassword.removeAttribute('aria-invalid'));

studentSelect.addEventListener('change', () => {
  const selectedOption = studentSelect.options[studentSelect.selectedIndex];
  selectedStudentId = selectedOption?.value ?? null;
  selectedStudentName = selectedOption?.textContent ?? '';
  void loadSelectedPrivateProfile();
});

unlockForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (unlockForm.dataset.busy === 'true' || !savedEnvelope) return;
  setAlert(unlockError, '');
  setFormBusy(unlockForm, true);
  privateProfilePanel.setAttribute('aria-busy', 'true');
  setAccountMessage('Odomykám profil…');
  try {
    const profile = await decryptPrivateProfile(savedEnvelope, unlockPassword.value, selectedStudentId);
    unlockPassword.value = '';
    showPrivateProfile(profile);
  } catch (error) {
    setAccountMessage('');
    unlockPassword.setAttribute('aria-invalid', 'true');
    setAlert(unlockError, profileInputError(error));
  } finally {
    privateProfilePanel.setAttribute('aria-busy', 'false');
    setFormBusy(unlockForm, false);
  }
});

unlockPassword.addEventListener('input', () => {
  unlockPassword.removeAttribute('aria-invalid');
  setAlert(unlockError, '');
});

createProfileForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void savePrivateProfile(createProfileForm, 'create');
});

replaceProfileForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void savePrivateProfile(replaceProfileForm, 'replace');
});

startReplaceButton.addEventListener('click', () => {
  replaceProfileForm.hidden = false;
  replacementFile.focus();
});

cancelReplaceButton.addEventListener('click', () => {
  replaceProfileForm.hidden = true;
  replacementFile.value = '';
  replacementPassword.value = '';
  replacementConfirmPassword.value = '';
  replacementConfirm.checked = false;
  setAlert(replacementError, '');
  startReplaceButton.focus();
});

lockProfileButton.addEventListener('click', () => {
  clearPrivateProfileView();
  unlockForm.hidden = false;
  replaceProfileForm.hidden = true;
  setAccountMessage('Profil je zamknutý. Zadaj heslo profilu na jeho odomknutie.');
  unlockPassword.focus();
});

signOutButton.addEventListener('click', async () => {
  clearPrivateProfileView();
  unlockForm.hidden = !savedEnvelope;
  setAccountMessage('Odhlasujem tento prehliadač…');
  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      setAccountMessage('Odhlásenie sa nepodarilo. Skús to znova.');
      return;
    }
    await showAuthenticatedSession(null, true);
  } catch {
    setAccountMessage('Odhlásenie sa nepodarilo. Skús to znova.');
  }
});

document.querySelectorAll('[data-reveal]').forEach((button) => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.reveal);
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
  });
});

const pageSettled = new Promise((resolve) => {
  const settle = () => setTimeout(resolve, FIRST_RUN_SETTLE_MS);
  if (document.readyState === 'complete') {
    settle();
  } else {
    window.addEventListener('load', settle, { once: true });
  }
});

let running = false;
let firstRun = true;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Text môže byť reťazec alebo zoznam častí: reťazec alebo { text, lang }.
function appendRichText(parent, rich) {
  const parts = Array.isArray(rich) ? rich : [rich];
  for (const part of parts) {
    if (typeof part === 'string') {
      parent.append(part);
    } else if (part && typeof part.text === 'string') {
      const span = document.createElement('span');
      if (part.lang) span.lang = part.lang;
      span.textContent = part.text;
      parent.append(span);
    }
  }
}

function technicalNote(raw) {
  const paragraph = document.createElement('p');
  paragraph.className = 'check__technical';
  const code = document.createElement('code');
  code.lang = 'en';
  code.textContent = raw;
  paragraph.append('Technický popis: ', code);
  return paragraph;
}

// Detail je jeden riadok alebo pole riadkov; riadok je reťazec alebo zoznam častí textu.
function renderDetail(container, detail, technical) {
  const lines = (Array.isArray(detail) && detail.some((line) => Array.isArray(line)) ? detail : [detail]).filter(
    (line) => (Array.isArray(line) ? line.length > 0 : Boolean(line)),
  );
  const nodes = [];

  if (lines.length > 1) {
    const list = document.createElement('ul');
    for (const line of lines) {
      const item = document.createElement('li');
      appendRichText(item, line);
      list.append(item);
    }
    nodes.push(list);
  } else if (lines.length === 1) {
    const paragraph = document.createElement('p');
    appendRichText(paragraph, lines[0]);
    nodes.push(paragraph);
  }

  if (technical) {
    nodes.push(technicalNote(technical));
  }
  container.replaceChildren(...nodes);
}

function setCheck(id, state, detail = '', technical = '') {
  const item = document.querySelector(`[data-check="${id}"]`);
  if (!item) return state;
  item.dataset.state = state;
  item.querySelector('.check__icon').textContent = STATE_ICONS[state];
  item.querySelector('.check__label').textContent = STATE_LABELS[state];
  renderDetail(item.querySelector('.check__detail'), detail, technical);
  return state;
}

function checkName(id) {
  return document.querySelector(`[data-check="${id}"] .check__name`)?.textContent.trim() ?? id;
}

function checkConfig() {
  if (supabaseConfig.ok) {
    return setCheck('config', 'ok', 'Adresa projektu aj verejný kľúč sú nastavené.');
  }
  return setCheck('config', 'error', [...supabaseConfig.errors.map((message) => [message]), CONFIG_HINT]);
}

async function checkConnection() {
  if (!supabaseConfig.ok) {
    return setCheck('connection', 'skipped', 'Najprv oprav konfiguráciu Supabase.');
  }
  setCheck('connection', 'pending', 'Pripájam sa na server Supabase…');
  const result = await checkSupabaseConnection();
  return setCheck('connection', result.ok ? 'ok' : 'error', result.message, result.technical);
}

function checkSecureContext() {
  if (window.isSecureContext) {
    return setCheck('secure', 'ok', 'Stránka beží cez zabezpečené pripojenie, takže bude fungovať fotoaparát aj offline režim.');
  }
  return setCheck('secure', 'error', 'Fotoaparát a offline režim fungujú iba cez https:// alebo na adrese localhost.');
}

async function checkOffline() {
  setCheck('offline', 'pending', 'Zapínam offline režim…');
  const result = await registerServiceWorker();
  return setCheck('offline', result.state, result.message, result.technical);
}

function summarize(results) {
  const errors = results.filter((result) => result.state === 'error').map((result) => checkName(result.id));
  const warnings = results.filter((result) => result.state === 'warning').map((result) => checkName(result.id));

  if (errors.length === 0 && warnings.length === 0) {
    return 'Kontrola dokončená. Všetko potrebné je pripravené.';
  }
  const sentences = ['Kontrola dokončená.'];
  if (errors.length > 0) sentences.push(`Problémy: ${errors.join(', ')}.`);
  if (warnings.length > 0) sentences.push(`Upozornenia: ${warnings.join(', ')}.`);
  return sentences.join(' ');
}

function setBusy(busy) {
  if (busy) {
    retryButton.setAttribute('aria-disabled', 'true');
  } else {
    retryButton.removeAttribute('aria-disabled');
  }
}

async function runChecks() {
  if (running) return;
  running = true;
  const isFirstRun = firstRun;
  firstRun = false;
  setBusy(true);
  statusRegion.textContent = 'Prebieha kontrola…';
  const minimumGap = wait(MIN_ANNOUNCE_GAP_MS);

  let summary;
  try {
    for (const id of ['config', 'connection', 'secure', 'offline']) {
      setCheck(id, 'queued');
    }
    const configState = checkConfig();
    const connectionState = await checkConnection();
    const results = [
      { id: 'config', state: configState },
      { id: 'connection', state: connectionState },
      { id: 'secure', state: checkSecureContext() },
      { id: 'offline', state: await checkOffline() },
    ];
    if (configState === 'ok' && connectionState === 'ok') {
      await initializeAccount();
    } else if (!supabaseConfig.ok) {
      setAccountUnavailable('Pred prihlásením nastav adresu projektu a verejný kľúč Supabase podľa README.');
    } else {
      setAccountUnavailable('Pred prihlásením musí byť Supabase dostupný a databázová schéma nainštalovaná.');
    }
    summary = summarize(results);
  } catch (error) {
    for (const item of document.querySelectorAll('.check[data-state="pending"], .check[data-state="queued"]')) {
      setCheck(
        item.dataset.check,
        'error',
        'Túto kontrolu sa nepodarilo dokončiť.',
        error instanceof Error ? error.message : String(error),
      );
    }
    summary = 'Kontrola sa nečakane prerušila. Skús to znova tlačidlom „Skontrolovať znova“.';
  }

  await minimumGap;
  if (isFirstRun) await pageSettled;
  statusRegion.textContent = summary;
  setBusy(false);
  running = false;
}

retryButton.addEventListener('click', runChecks);
retryButton.hidden = false;
runChecks();
