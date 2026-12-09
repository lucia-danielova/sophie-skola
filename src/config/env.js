// Načítanie a kontrola verejnej konfigurácie Supabase z premenných prostredia (Vite).
// Do webovej aplikácie patrí IBA adresa projektu a verejný kľúč „publishable“.
// Tajný kľúč (sb_secret_… alebo service_role) by obišiel všetky RLS pravidlá, preto ho odmietame.

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

function decodeJwtPayload(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function validateUrl(rawUrl, errors) {
  if (!rawUrl) {
    errors.push('Chýba VITE_SUPABASE_URL (adresa Supabase projektu).');
    return '';
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    errors.push('VITE_SUPABASE_URL nie je platná webová adresa.');
    return '';
  }

  const isLocal = parsed.protocol === 'http:' && LOCAL_HOSTNAMES.has(parsed.hostname);
  if (parsed.protocol !== 'https:' && !isLocal) {
    errors.push('VITE_SUPABASE_URL musí začínať na https:// (http:// je povolené iba pre lokálny vývoj).');
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) {
    errors.push('VITE_SUPABASE_URL má obsahovať iba adresu projektu, napríklad https://abcdefgh.supabase.co, bez ďalšej cesty.');
  }
  return parsed.origin;
}

function validateKey(key, errors) {
  if (!key) {
    errors.push('Chýba VITE_SUPABASE_PUBLISHABLE_KEY (verejný kľúč, ktorý začína na sb_publishable_).');
    return;
  }
  if (key.startsWith('sb_secret_')) {
    errors.push('VITE_SUPABASE_PUBLISHABLE_KEY obsahuje TAJNÝ kľúč (sb_secret_…). Ten do webovej aplikácie nikdy nepatrí. Použi kľúč sb_publishable_… a tajný kľúč v Supabase hneď vymeň.');
    return;
  }
  if (key.startsWith('sb_publishable_')) {
    return;
  }

  const payload = decodeJwtPayload(key);
  if (!payload) {
    errors.push('VITE_SUPABASE_PUBLISHABLE_KEY nemá očakávaný tvar. Použi kľúč, ktorý začína na sb_publishable_.');
  } else if (payload.role !== 'anon') {
    errors.push(`Zadaný kľúč má rolu „${String(payload.role)}“. Do aplikácie patrí iba verejný kľúč sb_publishable_… (alebo starší kľúč anon). Ak išlo o service_role, v Supabase ho hneď vymeň.`);
  }
}

export function parseSupabaseConfig(env) {
  const errors = [];
  const url = validateUrl(String(env?.VITE_SUPABASE_URL ?? '').trim(), errors);
  const publishableKey = String(env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  validateKey(publishableKey, errors);

  return Object.freeze({
    ok: errors.length === 0,
    url,
    publishableKey: errors.length === 0 ? publishableKey : '',
    errors: Object.freeze(errors),
  });
}

export const supabaseConfig = parseSupabaseConfig(import.meta.env);
