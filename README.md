# Študovňa

[Otvoriť verejnú ukážku Študovne](https://lucia-danielova.github.io/sophie-skola/).
Ukážka obsahuje vymyslený rozvrh a vzorové školské údaje. Tematické celky a učebné pomôcky
fungujú v prehliadači. GitHub Pages nespúšťa server: AI učiteľ, automatické spracovanie príloh
a textu z EduPage ani prepojenie s Google Diskom nie sú vo verejnej ukážke dostupné.

## Nasadenie na GitHub Pages

V nastavení repozitára **Settings > Pages > Source** vyber **GitHub Actions**.
Po odoslaní zmien do vetvy `main` workflow nainštaluje závislosti podľa `bun.lock` a spustí
`bun run build:pages`. Zverejní iba výstupný priečinok `dist` pod cestou `/sophie-skola/`,
nie zdrojové súbory aplikácie. Na zostavenie ukážky netreba žiadne API kľúče.

## Súkromný profil na mobile a počítači

Verejná ukážka nepoužíva osobné školské údaje. Voliteľný **Súkromný profil** má samostatné
prihlásenie. Heslo školského účtu aplikácie overí Firebase Authentication; **iná, vlastná
fráza** odomkne obsah. Fráza sa neposiela na server. Študovňa zašifruje záznam ešte
v prehliadači a uloží ho do Cloud Firestore pod identifikátor účtu. Po odhlásení alebo
obnovení stránky treba profil znovu odomknúť. Obnovenie hesla k účtu neobnoví frázu.

### Príprava správcom

1. V existujúcom projekte [Firebase Console](https://console.firebase.google.com/) v **Authentication
   > Sign-in method** povoľ **Email/Password**. V **Users** vytvor účet pre majiteľa profilu
   a skopíruj jeho **User UID**. Nepoužívaj heslo k svojmu správcovskému účtu Google.
2. V **Firestore Database** použi predvolenú databázu `(default)` v produkčnom režime.
   Ak neexistuje, pred jej vytvorením vyber vhodný región. Nepoužívaj otvorené testovacie pravidlá.
3. V **Rules** začleň pravidlá zo súboru `firestore-profile.rules` pre `studovnaProfiles`
   a `studovnaProfileOwners`. **Neprepisuj pravidlá nesúvisiacich aplikácií.** Vo Firestore
   stačí na povolenie požiadavky jedno vyhovujúce `allow` z ktoréhokoľvek prekrývajúceho sa pravidla.
   Ak napríklad všeobecné pravidlo už dáva prístup všetkým prihláseným, najskôr ho zúž.
4. V **Data** vytvor dokument `studovnaProfileOwners/<User UID>` s poľom `enabled` typu
   boolean a hodnotou `true`. Nastavenie na `false` zablokuje ďalšie čítanie zo servera.
   Oprávnenie sa udeľuje iba správcom v konzole, nie návštevníkom webu.
   V simulátore pravidiel over, že dokument `studovnaProfiles/<User UID>` môže čítať
   iba povolený vlastník prihlásený heslom, nie neprihlásený návštevník ani druhý účet.
5. Až potom nastav premennú repozitára `STUDOVNA_PRIVATE_PROFILE_ENABLED` na `true` v
   **Settings > Secrets and variables > Actions > Variables**. Spusti workflow
   **Deploy Študovňa to Pages** na vetve `main`. Táto premenná sprístupní rozhranie;
   nenahrádza pravidlá databázy. Nepotrebuje heslo ani administrátorský kľúč v Gite.

### Prvý import a otvorenie na druhom zariadení

Na dôveryhodnom osobnom počítači môže majiteľ previesť vlastný starší záznam príkazom
`bun run profile:export <ID dátového objektu Git> <súkromný priečinok mimo Gitu>`.
Použi existujúci nesynchronizovaný priečinok. Nástroj iba lokálne prečíta dátové
literály a odmietne prepísať existujúci súbor. Vytvorený `studovna-private-profile.json`
**nie je šifrovaný**. Nepridávaj ho do repozitára ani ho neposielaj cez chat.

Po prihlásení otvor **Súkromný profil**, zvoľ vlastnú frázu, vyber súbor a potvrď import.
Ulož si frázu v správcovi hesiel; po overení na druhom zariadení odstráň nešifrovanú
pracovnú kópiu alebo ju ulož do zabezpečenej zálohy. Na druhom zariadení stačí rovnaký
účet a fráza, nie súbor. Import vytvára jeden záznam a existujúci profil neprepíše.
Obsahuje školský profil, predmety, hodnotenia, rozvrh a učivo z pôvodného dátového súboru.
Súkromné fotografie, rozhovory a zošity uložené len v prehliadači alebo na Disku
sa z histórie Gitu obnoviť nedajú. Sprístupnenie profilu nezapne AI server ani neodstráni
údaje, ktoré už boli v minulosti zverejnené.

### Skúška pravidiel bez účtu Firebase

S Java 21 a nainštalovanými závislosťami spusti lokálne emulátory a test so syntetickými údajmi:

```sh
npx firebase-tools@15.38.1 emulators:exec --config firebase.profile-emulator.json --project demo-studovna --only auth,firestore "node scripts/test-profile-rules.mjs"
```

`firebase.profile-emulator.json` je určený len pre emulátor, **nie na nasadenie** do existujúcej databázy.

## Spustenie so serverom na vlastnom počítači

1. Nainštaluj Bun 1.4.5 a podporovanú verziu Node.js (napríklad 24 LTS).
2. V priečinku projektu spusti `bun install --frozen-lockfile`.
3. Ak chceš používať AI, nastav `GEMINI_API_KEY` v prostredí servera. Nepoužívaj názov
   s predponou `VITE_`: takú premennú by si sprístupnil prehliadaču.
4. Spusti `bun run dev` a otvor adresu vypísanú v termináli.

Lokálna verzia používa na Google Disku súbor `Studovna-zaloha.json`. Ak chceš obnoviť
staršiu zálohu s pôvodným názvom, najprv ju na svojom Disku premenuj na tento názov.
