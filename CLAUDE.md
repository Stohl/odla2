# Knopp – anteckningar för AI-assistenter

Enkel odlingskalender för en familj som odlar på skoj. **Enkelhet går före funktioner.** Fråga hellre än att lägga
till inställningar, och håll texterna vardagliga (svenska, "ni", "Så inne" i stället för "förkultivera").

## Struktur

- `src/types.ts`: alla datatyper. `Plant`/`Catalog` är kontraktet mot scrapern, se `docs/dataformat.md`.
- `public/data/plants.json`: växtkatalogen. Laddas med fetch vid start och ingår inte i JS-paketet.
- `src/lib/`
  - `store.ts`: användarens data i zustand, sparas i localStorage under nyckeln `knopp`: planer och bäddar (per år),
    förrådet (`pantry`, det familjen har hemma, gäller alla år), sålogg (`sowings`, datum + odlingsår) och egna växter.
  - `userData.ts`: skapa och validera planer, säkerhetskopior (export/import).
  - `plants.ts`: validering av växtdata utifrån (`normalizePlant`, bara http(s)-länkar), sök, emojis.
  - `calendar.ts`: månadslogik (vad händer nu, sista månaden, härnäst). Sådd/plantering är "startmoment" som visas från
    förrådet; plantera ut, skörda och blomma visas bara för det som är sått i år.
  - `garden.ts`: bäddgeometri, alla mått i cm och snäppta till 10 cm.
  - `catalog.ts`: laddar katalogen och slår ihop med egna växter.
  - `ui.ts`: vilka blad (sheets) som är öppna, flikar via `#/nu`, `#/vaxter`, `#/tradgard`.
- `src/views/`: en fil per vy eller blad. `src/components/`: små delade byggstenar.

## Regler

- Användarens planer pekar på växternas `id`. Ändra aldrig hur id:n bildas utan en migrering.
- Ändras formatet på sparad data: höj `version` i `persist` (store.ts) och se till att `sanitizeUserData` klarar gammal data.
- Färger finns som CSS-variabler i `src/index.css` (ljust och mörkt läge). Använd dem via Tailwind (`bg-leaf`, `text-muted` …).
- Kör `npm test` och `npm run build` innan push. `npm run format` formaterar.
- `vite.config.ts` har `base: '/odla2/'` för GitHub Pages.
