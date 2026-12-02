# 🌱 Knopp

Familjens enkla odlingskalender, för er som odlar på skoj när det finns tid över.

**Appen:** https://stohl.github.io/odla2/

## Vad den gör

- **Nu:** Startsidan visar vad ni kan så, plantera eller skörda den här månaden och vad som kommer härnäst. Om det är
  sista månaden för något står det, men utan tjat. Längst ner finns hela årets kalender för era växter.
- **Växter:** Sök bland växterna, lägg till dem ni vill odla i år och se när man sår, var man köper fröer och vad de
  kostar. Finns inte växten kan ni lägga till en egen.
- **Trädgård:** Rita upp trädgården med bäddar på ett rutnät. Dra bäddarna på plats, ändra storlek och välj vad som
  ska växa i varje bädd. Appen räknar ungefär hur många plantor som ryms.
- **Planer per år:** Varje år har en egen plan. Vill ni testa två upplägg kan ni göra en variant (Plan B). Planera
  nästa år med samma bäddar som i år.
- **Säkerhetskopia:** Allt sparas i webbläsaren. Under menyn ⋯ kan ni spara en kopia som fil och läsa in den på en
  annan telefon eller dator.

## Växtdata

Alla växter ligger i `public/data/plants.json`. Just nu är det fem påhittade testväxter. En separat scraper ska
senare fylla filen med riktiga växter från fröbutikerna. Formatet beskrivs i [docs/dataformat.md](docs/dataformat.md).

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
