# EduCraft – herný AI doučovateľ

EduCraft je progresívna webová aplikácia (PWA) v štýle Minecraftu pre žiačku 8. ročníka ZŠ.
Spája učivo z EduPage, odfotené zošity a učebnice, AI doučovateľa (Google Gemini) a hry,
v ktorých sa ďalší level odomkne až po porazení Bossa aspoň na 80 %.

Aplikácia beží ako statická stránka na GitHub Pages. Všetky osobné dáta, fotky aj kľúče sú
v Supabase za prihlásením; v repozitári nie sú žiadne heslá, fotky ani API kľúče.

## Stav projektu

| Krok | Obsah | Stav |
|---|---|---|
| 1 | Štruktúra projektu, databáza s RLS, PWA, nasadenie | hotovo |
| 2 | Minecraft dizajn, HUD, prihlasovanie a roly | čaká |
| 3 | Gemini služba a EduPage importér | čaká |
| 4 | Mapa predmetov, levely, digitálny zošit | čaká |
| 5 | AI učiteľ (Sokratovský chat) | čaká |
| 6 | Mini-hry, Boss Fight, Villager Obchod | čaká |

Po Kroku 1 aplikácia zobrazí obrazovku **Kontrola inštalácie**, ktorá overí nastavenie
Supabase, spojenie s databázou, zabezpečené pripojenie a offline režim.

## Štruktúra projektu

```text
.
├── .github/workflows/pages.yml   Build, testy, kontrola tajných kľúčov a nasadenie na GitHub Pages
├── public/
│   ├── icons/                    Ikony aplikácie (generuje scripts/generate-icons.mjs)
│   ├── manifest.json             PWA manifest
│   └── sw.js                     Service Worker (offline obal aplikácie, nikdy necacheuje dáta)
├── scripts/
│   ├── check-build-secrets.mjs   Zastaví nasadenie, ak by sa do buildu dostal tajný kľúč
│   └── generate-icons.mjs        Vytvorí pixelové ikony bez externých nástrojov
├── src/
│   ├── config/env.js             Kontrola verejnej konfigurácie Supabase (odmietne tajné kľúče)
│   ├── lib/supabaseClient.js     Supabase klient a kontrola spojenia
│   ├── pwa/registerServiceWorker.js
│   ├── styles/base.css
│   └── main.js                   Obrazovka kontroly inštalácie
├── supabase/
│   ├── supabase_schema.sql       Tabuľky, RLS politiky, herné funkcie, Storage bucket
│   └── setup_accounts.sql        Priradenie rolí admin a student dvom účtom
├── tests/                        Automatické testy (databáza aj konfigurácia)
├── .env.example                  Vzor lokálnej konfigurácie
├── index.html
└── vite.config.js
```

## Nastavenie Supabase

1. Na [supabase.com](https://supabase.com) vytvor nový projekt. Ako región vyber napríklad
   Frankfurt (EU).
2. Otvor **SQL Editor**, vlož celý obsah súboru `supabase/supabase_schema.sql` a spusti ho.
   Skript je možné spustiť opakovane bez straty dát.
3. V časti **Authentication › Sign In / Providers** vypni voľbu **Allow new users to sign up**.
   Účty zakladá iba rodič, nikto cudzí sa nezaregistruje.
4. V časti **Authentication › Users** vytvor dva účty cez **Add user › Create new user**
   a zaškrtni **Auto Confirm User**:
   - rodič (bude mať rolu `admin`),
   - dcéra (bude mať rolu `student`).
5. Skopíruj obsah `supabase/setup_accounts.sql` do SQL Editora, nahraď v ňom dva vzorové
   e-maily skutočnými adresami a spusti ho. Na konci sa musia zobraziť dva riadky s rolami
   `admin` a `student`. Upravený súbor do repozitára neukladaj.
6. V **Project Settings › Data API** skopíruj adresu projektu a v **Project Settings › API Keys**
   verejný kľúč, ktorý začína na `sb_publishable_`.

Tajný kľúč (`sb_secret_…`, kedysi `service_role`) do aplikácie nikdy nevkladaj. Aplikácia ho
odmietne a nasadenie sa zastaví, ak by sa v builde objavil.

### Čo chráni databáza

- Každá tabuľka má zapnuté Row Level Security. Neprihlásený návštevník nevidí nič.
- Dáta vidí iba prihlásený účet, ktorý má profil v tabuľke `profiles`.
- Školské dáta (predmety, rozvrh, levely, známky, odmeny) mení iba rodič.
- XP, Emeraldy, srdiečka a odomykanie levelov sa menia iba cez databázové funkcie, ktoré
  kontrolujú pravidlá hry (napríklad Boss na aspoň 80 % a denný limit Emeraldov).
- Fotky sú v súkromnom buckete `educraft-private`. Skeny zošitov vidia obaja, fotky z chatu
  autor a rodič, screenshoty z EduPage iba rodič.
- Kľúč Gemini API bude uložený v Supabase Secrets pre Edge Function (Krok 3). Záložne ho môže
  rodič uložiť cez Admin panel do neverejnej schémy, odkiaľ ho prečíta iba server.

## Spustenie na vlastnom počítači

Potrebuješ [Node.js](https://nodejs.org) verzie 20.19 alebo novšej.

```bash
npm install
cp .env.example .env.local   # vo Windows: copy .env.example .env.local
```

Do `.env.local` doplň adresu projektu a verejný kľúč zo Supabase. Potom spusti:

```bash
npm run dev
```

Na zobrazenej adrese sa otvorí Kontrola inštalácie. Pri správnom nastavení sú všetky
štyri kontroly zelené (offline režim je v režime vývoja zámerne vypnutý).

## Testy

```bash
npm test
```

Testy spustia celú databázovú schému v PostgreSQL priamo v Node.js (PGlite) a overia RLS
politiky, zámok levelov, Boss Fight, denný limit Emeraldov, obchod, ochranu kľúča Gemini
a pravidlá Storage. Ďalšie testy overia kontrolu konfigurácie a hľadanie tajných kľúčov.

Produkčný build a kontrola, či v ňom nie je tajný kľúč:

```bash
npm run build:pages
npm run check:secrets
npm run preview -- --base=/sophie-skola/
```

## Nasadenie na GitHub Pages

1. V repozitári otvor **Settings › Secrets and variables › Actions** a pridaj dva
   **Repository secrets**:
   - `VITE_SUPABASE_URL` – adresa projektu,
   - `VITE_SUPABASE_PUBLISHABLE_KEY` – verejný kľúč `sb_publishable_…`.
2. V **Settings › Pages** nastav **Source** na **GitHub Actions**.
3. Po každom pushi do vetvy `main` workflow spustí testy, zostaví aplikáciu, skontroluje,
   že v nej nie je tajný kľúč, a nasadí ju.
4. V Supabase v **Authentication › URL Configuration** nastav **Site URL** na adresu
   aplikácie na GitHub Pages.

Verejný kľúč je v prehliadači viditeľný zámerne. Je bezpečný, pretože všetky dáta chráni
prihlásenie a RLS politiky v databáze.

## Ikony

Ikony sú pôvodná pixelová grafika. Po úprave skriptu ich znova vytvoríš príkazom:

```bash
npm run icons
```

## Pôvodná aplikácia

Predchádzajúca aplikácia „Študovňa“ (React a Firebase) bola z repozitára odstránená
a zostáva dostupná v histórii Gitu.
