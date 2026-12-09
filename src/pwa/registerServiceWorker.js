// Registrácia Service Workera. V režime vývoja (npm run dev) je vypnutá, aby cache
// neskrývala čerstvé zmeny v kóde. Výsledok vráti ako stav pre obrazovku kontroly:
// message je slovenská veta, technical je pôvodná (zvyčajne anglická) hláška prehliadača.
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return { state: 'warning', message: 'Tento prehliadač nepodporuje offline režim. Aplikácia bude fungovať iba online.' };
  }
  if (!window.isSecureContext) {
    return { state: 'warning', message: 'Offline režim vyžaduje zabezpečené pripojenie (https://).' };
  }
  if (!import.meta.env.PROD) {
    return { state: 'info', message: 'V režime vývoja je offline režim vypnutý. Zapne sa v produkčnom builde.' };
  }

  try {
    const baseUrl = import.meta.env.BASE_URL;
    const registration = await navigator.serviceWorker.register(`${baseUrl}sw.js`, { scope: baseUrl });
    return {
      state: 'ok',
      message: registration.active
        ? 'Offline režim je aktívny.'
        : 'Offline režim sa práve inštaluje a bude dostupný po ďalšom otvorení.',
    };
  } catch (error) {
    return {
      state: 'error',
      message: 'Offline režim sa nepodarilo zapnúť. Obnov stránku a skús to znova.',
      technical: error instanceof Error ? error.message : String(error),
    };
  }
}
