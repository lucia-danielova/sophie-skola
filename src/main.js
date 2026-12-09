import './styles/base.css';
import { supabaseConfig } from './config/env.js';
import { checkSupabaseConnection } from './lib/supabaseClient.js';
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
    const results = [
      { id: 'config', state: checkConfig() },
      { id: 'connection', state: await checkConnection() },
      { id: 'secure', state: checkSecureContext() },
      { id: 'offline', state: await checkOffline() },
    ];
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
