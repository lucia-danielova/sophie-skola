import { createClient } from '@supabase/supabase-js';
import { supabaseConfig } from '../config/env.js';

export const STORAGE_BUCKET = 'educraft-private';

const CONNECTION_TIMEOUT_MS = 10000;

let client = null;

export function getSupabase() {
  if (!supabaseConfig.ok) {
    throw new Error(`Supabase nie je nastavený. ${supabaseConfig.errors.join(' ')}`);
  }
  if (!client) {
    client = createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'educraft-auth',
      },
    });
  }
  return client;
}

// Overí, že server odpovedá, verejný kľúč platí a databázová schéma je nainštalovaná.
// Neprihlásený používateľ dostane od databázy „permission denied“ (kód 42501): to je
// správny stav, lebo dokazuje, že tabuľka existuje a dáta sú schované za prihlásením.
//
// Vracia { ok, message, technical? }. message je zoznam častí textu: reťazec alebo
// { text, lang } pre anglické názvy z ovládacieho panela Supabase, aby ich čítačka obrazovky
// vyslovila správne. technical je pôvodná technická hláška (zvyčajne v angličtine).
export async function checkSupabaseConnection() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONNECTION_TIMEOUT_MS);

  try {
    const { error, status } = await getSupabase()
      .from('app_settings')
      .select('id')
      .limit(1)
      .abortSignal(controller.signal);

    if (!error) {
      return { ok: true, message: 'Server odpovedá, schéma je nainštalovaná a si prihlásený.' };
    }
    if (error.code === '42501') {
      return { ok: true, message: 'Server odpovedá, schéma je nainštalovaná a dáta sú chránené prihlásením.' };
    }
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return {
        ok: false,
        message: [
          'Databázová schéma chýba. V Supabase otvor ',
          { text: 'SQL Editor', lang: 'en' },
          ' a spusti súbor supabase/supabase_schema.sql.',
        ],
      };
    }
    if (controller.signal.aborted) {
      return { ok: false, message: 'Server Supabase neodpovedal do 10 sekúnd. Skús to znova o chvíľu.' };
    }
    if (status === 0) {
      return {
        ok: false,
        message: 'Server Supabase je nedostupný. Skontroluj internetové pripojenie a hodnotu VITE_SUPABASE_URL.',
      };
    }
    if (status === 401 || status === 403) {
      return {
        ok: false,
        message: 'Supabase odmietol verejný kľúč. Skontroluj hodnotu VITE_SUPABASE_PUBLISHABLE_KEY.',
      };
    }
    return {
      ok: false,
      message: `Supabase vrátil neočakávanú odpoveď (kód ${status}). Skús to znova neskôr.`,
      technical: error.message,
    };
  } catch (error) {
    if (controller.signal.aborted) {
      return { ok: false, message: 'Server Supabase neodpovedal do 10 sekúnd. Skús to znova o chvíľu.' };
    }
    return {
      ok: false,
      message:
        error instanceof TypeError
          ? 'Sieť nie je dostupná. Skontroluj internetové pripojenie a hodnotu VITE_SUPABASE_URL.'
          : 'Spojenie so Supabase zlyhalo. Skús to znova o chvíľu.',
      technical: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}
