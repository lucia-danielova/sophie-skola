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

## Spustenie so serverom na vlastnom počítači

1. Nainštaluj Bun 1.4.5 a podporovanú verziu Node.js (napríklad 24 LTS).
2. V priečinku projektu spusti `bun install --frozen-lockfile`.
3. Ak chceš používať AI, nastav `GEMINI_API_KEY` v prostredí servera. Nepoužívaj názov
   s predponou `VITE_`: takú premennú by si sprístupnil prehliadaču.
4. Spusti `bun run dev` a otvor adresu vypísanú v termináli.

Lokálna verzia používa na Google Disku súbor `Studovna-zaloha.json`. Ak chceš obnoviť
staršiu zálohu s pôvodným názvom, najprv ju na svojom Disku premenuj na tento názov.
