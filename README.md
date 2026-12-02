# 🌱 Knopp

Familjens enkla odlingskalender, för er som odlar på skoj när det finns tid över.

**Appen:** https://stohl.github.io/odla2/

## Vad den gör

- **Nu:** Startsidan visar vad ni kan så eller plantera den här månaden från det ni har i förrådet. Bocka av det ni
  sår, så visar Knopp när det är dags att plantera ut och skörda – bara för det ni faktiskt har sått. Längst ner finns
  hela årets kalender.
- **Växter och förrådet:** Sök fram fröerna, lökarna och knölarna ni har hemma, till exempel "tomat impecta", och
  lägg dem i förrådet. Förrådet följer med från år till år. Varje växt visar butikens tider och odlingsfakta, när ni
  sådde den och en länk till produkten. Finns den inte kan ni lägga till en egen.
- **Trädgård:** Rita upp trädgården med bäddar på ett rutnät. Dra bäddarna på plats, ändra storlek och välj vad som
  ska växa i varje bädd. Appen räknar ungefär hur många plantor som ryms.
- **Planer per år:** Varje år har en egen trädgårdsplan. Vill ni testa två upplägg kan ni göra en variant (Plan B).
  Planera nästa år med samma bäddar som i år.
- **Säkerhetskopia:** Allt sparas i webbläsaren. Under menyn ⋯ kan ni spara en kopia som fil och läsa in den på en
  annan telefon eller dator.

## Växtdata

Alla växter ligger i `public/data/plants.json`. Varje produkt i en butik är en egen växt, så att ni hittar just
påsen ni köpte. Just nu är det sex påhittade testprodukter. En separat scraper ska fylla filen med riktiga produkter
från fröbutikerna. Formatet och reglerna för scrapern beskrivs i [docs/dataformat.md](docs/dataformat.md).

## Utveckling

Kräver Node 22 eller senare.

```bash
npm install
npm run dev        # starta lokalt på http://localhost:5173/odla2/
npm test           # kör testerna
npm run build      # bygg till dist/
npm run format     # snygga till koden
```

## Publicering

Varje push till `main` bygger och publicerar appen på GitHub Pages via `.github/workflows/deploy.yml`.
Första gången behöver Pages slås på: **Settings → Pages → Source: GitHub Actions**.

## Teknik

React, TypeScript, Vite, Tailwind CSS och zustand (för sparad data). Ingen server behövs.
