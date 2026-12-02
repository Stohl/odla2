# Växtdata: format och scraper

## Syfte

Familjen köper fröer, sättlök, potatis och knölar i olika butiker och vill hitta just den produkten i appen, med
rätt information. Därför är **varje produkt i en butik en egen växt**. Samma sort från två butiker blir två växter,
och ingenting slås ihop.

## Vad som ska med

- **Butiker:** Impecta, Nelson Garden, Klostra, Weibulls och Ecogrow.
  - Fröbanken är inte med. Deras produktsidor byggs med JavaScript från ett API som `robots.txt` stänger för
    robotar.
  - Wexthuset finns inte längre som egen butik, adressen leder till Impecta.
- **Produkter:** allt som går att så eller plantera, alltså fröer, sättlök, sättpotatis, knölar, lökar och plantor.
- **Inte med:** verktyg, jord, krukor, gödsel, presentkort, böcker och liknande. Inte heller priser eller
  beskrivningar. Bilder länkas, de kopieras inte.

## Två steg

1. **Scrapern** hämtar varje produktsida och sparar det som står där, som text, i en rå fil per butik. Den ska inte
   försöka tolka något.
2. **Städsteget** gör om de råa filerna till `public/data/plants.json` enligt reglerna längre ner.

Scrapern ligger inte i det här repot. Den körs lokalt på familjens dator (`python3 knopp.py scrapa alla` och
`python3 knopp.py stada`), och `ut/plants.json` kopieras hit.

Då kan tolkningen förbättras utan att alla sajter behöver scrapas om.

### Vad scrapern sparar per produkt

| Fält | Exempel | Kommentar |
|---|---|---|
| `url` | `https://www.impecta.se/froer/tomater/tomat-gardeners-delight` | |
| `productName` | `Tomat 'Gardener's Delight'` | Exakt som i butiken. |
| `imageUrl` | `https://…/tomat.jpg` | Produktens huvudbild. |
| `breadcrumb` | `["Fröer", "Grönsaker", "Tomat"]` | Butikens menyväg. Används för kategori och produkttyp. |
| `latinName` | `Solanum lycopersicum` | Om sidan visar det. |
| `facts` | `{ "Sådd": "mars–april", "Plantavstånd": "50 cm" }` | Alla rader i butikens faktaruta, nyckel och värde som text. |
| `sowingText` | `Så inomhus 7–8 veckor före utplantering …` | All text om sådd och plantering, även om den står i beskrivningen. Behövs för att avgöra inne eller ute. |
| `calendar` | `{ "Förkultivering": [3, 4], "Direktsådd": [5] }` | Bara om sidan har en månadsgrafik. Använd butikens egna rubriker. |

## Formatet i `plants.json`

Typerna finns i `src/types.ts` (`Catalog`, `Plant`).

```json
{
  "schemaVersion": 1,
  "generatedAt": "2027-01-15",
  "source": "scraper",
  "plants": [ { … }, { … } ]
}
```

| Fält | Krävs | Exempel | Kommentar |
|---|---|---|---|
| `id` | ja | `"impecta-tomat-gardeners-delight"` | Butik + sista delen av adressen, utan `.html`, `?…` och `#…`. Ändras aldrig, eftersom familjens planer pekar på id:t. |
| `name` | ja | `"Tomat"` | Arten. |
| `variety` | | `"Gardener's Delight"` | Sorten, utan citattecken. |
| `retailer` | ja | `"Impecta"` | |
| `productName` | ja | `"Tomat 'Gardener's Delight'"` | Oförändrat, så att man känner igen påsen. |
| `url` | ja | | Måste börja med `https://`. |
| `imageUrl` | | | Måste börja med `https://`. |
| `latinName` | | `"Solanum lycopersicum"` | |
| `category` | ja | `"grönsak"` | `grönsak`, `krydda`, `blomma`, `bär-frukt` eller `övrigt`. |
| `productType` | | `"frö"` | `frö`, `lök-knöl` eller `planta`. Saknas fältet räknas det som frö. |
| `calendar` | ja | se nedan | Får vara tomt, `{}`, om butiken inte anger några tider. |
| `sun` | | `"sol"` | `sol`, `sol-halvskugga`, `halvskugga` eller `skugga`. |
| `spacingCm` | | `50` | Avstånd mellan plantor, i cm. |
| `rowSpacingCm` | | `70` | Avstånd mellan rader, i cm. |
| `heightCm` | | `180` | |
| `sowingDepthCm` | | `0.5` | |
| `germinationDays` | | `{ "min": 6, "max": 10 }` | |
| `daysToHarvest` | | `120` | |

### `calendar`

Månader som siffror 1–12. Ta bara med de moment som gäller produkten.

| Nyckel | Visas som | När |
|---|---|---|
| `sowIndoors` | Så inne | Butiken säger inomhus eller förkultivering. |
| `sowOutdoors` | Så ute | Butiken säger direktsådd, på friland eller ute. |
| `sow` | Så | Butiken anger såmånader men inte om det är inne eller ute. |
| `plantOut` | Plantera ut | Utplantering av plantor och sättning av lök, potatis och knölar. |
| `harvest` | Skörda | |
| `bloom` | Blommar | |

## Regler i städsteget

**Namn:** Dela upp `productName` i art (`name`) och sort (`variety`). Sorten står oftast inom `'…'` eller efter
` - `. Ta bort sådant som inte är namn: butikens eget namn (`Weibulls …`), `Ekologisk`, `KRAV`, `F1`, `fröer`,
`NYHET 2026`, vikter och antal (`250 g`) samt text som `barrotade perenner`. Skriv om VERSALER till vanlig stil
(`SPETSPAPRIKA - CORNO DI TORO ROSSO` blir `Spetspaprika` och `Corno di Toro Rosso`).

**Produkttyp:** Använd menyvägen och namnet. Sättlök, sättpotatis, knöl och lök blir `lök-knöl`. Perenner som
säljs som rötter eller plantor blir `planta`. Allt annat blir `frö`. Hoppa över tillbehör.

**Kategori:** Använd menyvägen och adressen, till exempel `…/grönsaksfröer/…` = grönsak och `…/perenner/…` =
blomma. Går det inte att avgöra blir det `övrigt`.

**Inne eller ute:**
1. Har butiken egna fält eller en månadsgrafik som skiljer på dem, som Nelson Garden med förkultivering och
   direktsådd, använd dem.
2. Annars söker du i `sowingText`: "inomhus", "förkultivera" och "inne" ger `sowIndoors`. "Direkt",
   "friland" och "ute" ger `sowOutdoors`.
3. Går det fortfarande inte att avgöra blir det `sow`. Gissa aldrig.

**Plantera ut:** Ingen butik angav månader för det förra gången. Står det i `sowingText` att plantorna ska
planteras ut, till exempel "efter frostrisken", och produkten sås inne, så sätt `plantOut` till `[5, 6]`. Lök,
potatis och knölar: sättmånaderna blir `plantOut`.

**Skörd eller blomning:** Flera butiker kallar blomningstiden för "skörd". För kategorin `blomma` blir butikens
skörd därför `bloom`.

**Siffror:** Gör om text till tal i cm. `1.5 m` blir 150 och `0,5–1,5 cm` blir 1. Är det ett spann, som
`25–40 cm`, används medelvärdet avrundat.

**Läge:** `sol` blir `sol`, varianter av "sol till halvskugga" blir `sol-halvskugga`, `halvskugga` blir
`halvskugga` och `skugga` blir `skugga`.

## Tolkningar i städsteget

Utöver reglerna ovan:

- **Inne eller ute läses mening för mening.** I meningar om utplantering räknas "friland" och "ute" inte som sådd
  ute. "Utplanteras på varmt frilandsläge" betyder alltså inte att man sår ute.
- **Både inne och ute utan uppdelade månader** blir `sow`. Anger texten månader för det ena, till exempel
  "förkultiveras inomhus feb–mars, kan även sås direkt", och såtiden är feb–juni, blir månaderna efter (april–juni)
  `sowOutdoors`.
- **Lök, knöl och planta utan sättmånader i faktarutan** får `plantOut` från meningar som "Plantera knölarna i maj".
- **Kategori när menyvägen inte säger något**, till exempel "Frönyheter": samma artnamn eller släkte (första ordet i
  det latinska namnet) från andra produkter, i alla butiker.
- **Bär och frukt:** jordgubbar, smultron och meloner blir `bär-frukt` även när butiken har dem under grönsaker.
- **Namn utan citattecken**, som Klostras "Aubergine Black Beauty KRAV, fröer", delas där en känd art slutar.
  Klostras tillägg efter kommatecken och kampanjtexter ("- NYHET 2026") tas bort först.
- **Ecogrow** säljer bara fröer, så deras "Planteringsmånad" räknas som såtid.
- **Paket med flera sorter** (gåvoboxar, fröpaket) är inga växter och tas inte med.

## Erfarenheter från den gamla datan

Den gamla appen (Stohl/odla) hade 6 770 produkter från samma sju butiker:

- Såmånader fanns för 63 %, men bara 8 % skilde på inne och ute. Cirka 45 % nämnde inomhus eller förkultivering
  i texten, och därför ska `sowingText` sparas.
- Klostra hade ingen kalender alls (838 produkter), bara namn och latin. Kolla om informationen finns längre ner på
  sidan eller i en flik.
- Cirka 500 produkter var verktyg, perenner eller knölar utan odlingsinfo.
- Text hamnade ibland i fel fält, till exempel såinstruktioner i det engelska namnet och ett "läge" som började mitt
  i en mening. Spara hellre för mycket text i rådatan än att klippa fel.
- Nelson Garden har ibland samma produktnamn för flera sorter, till exempel `Dekorativdahlia` tre gånger. Sorten
  finns då i adressen eller i faktarutan.

## Hur appen hanterar fel i datan

`parseCatalog` i `src/lib/plants.ts` hoppar över växter utan `id` eller `name` och dubbletter av samma `id`. Den tar
också bort månader utanför 1–12 och länkar som inte är `http(s)`, och gör okända kategorier till `övrigt`. En trasig
rad förstör alltså inte resten.
