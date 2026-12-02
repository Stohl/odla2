# Dataformat för växtkatalogen

Appen läser alla växter från en enda fil: `public/data/plants.json`.
Just nu innehåller den fem påhittade testväxter. Scrapern (som byggs separat)
ska skriva samma fil i samma format. Typerna finns också i `src/types.ts`
(`Catalog`, `Plant`, `Offer`).

## Filen

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-02",
  "source": "scraper",
  "plants": [ ... ]
}
```

## En växt

En växt är en **sort**, till exempel Tomat 'Gardener's Delight'. Om flera butiker
säljer samma sort blir det **en** växt med flera `offers`, inte flera växter.

| Fält | Krävs | Exempel | Kommentar |
|---|---|---|---|
| `id` | ja | `"tomat-gardeners-delight"` | Stabilt. Får inte ändras mellan körningar, eftersom familjens planer pekar på id:t. Bygg det av namn + sort med små bokstäver, å/ä→a, ö→o och bindestreck. |
| `name` | ja | `"Tomat"` | Vardagsnamnet på arten. |
| `variety` | | `"Gardener's Delight"` | Sortnamnet, utan citattecken. |
| `latinName` | | `"Solanum lycopersicum"` | |
| `category` | ja | `"grönsak"` | Något av `grönsak`, `krydda`, `blomma`, `bär-frukt`, `övrigt`. |
| `description` | | | Kort, 1–3 meningar. Ingen odlingsinstruktion i beskrivningen, den hamnar i fälten nedan. |
| `imageUrl` | | | Måste börja med `https://`. |
| `sun` | | `"sol"` | `sol`, `halvskugga`, `skugga`. |
| `difficulty` | | `"lätt"` | `lätt`, `medel`, `svår`. Används för att lyfta fram lättodlade växter. |
| `calendar` | ja | se nedan | |
| `spacingCm` | | `50` | Avstånd mellan plantor. Används för att räkna hur många som ryms i en bädd. |
| `rowSpacingCm` | | `70` | Avstånd mellan rader. |
| `heightCm` | | `180` | |
| `germinationDays` | | `{ "min": 6, "max": 10 }` | |
| `daysToHarvest` | | `120` | Från sådd. |
| `offers` | | se nedan | |

### `calendar`

Månader som siffror 1–12 (1 = januari). Bara de moment som gäller växten tas med.

```json
"calendar": {
  "sowIndoors":  [3, 4],
  "sowOutdoors": [5],
  "plantOut":    [5, 6],
  "harvest":     [7, 8, 9],
  "bloom":       [7, 8, 9, 10]
}
```

| Nyckel | Visas som |
|---|---|
| `sowIndoors` | Så inne (förkultivera) |
| `sowOutdoors` | Så ute (direktsådd) |
| `plantOut` | Plantera ut |
| `harvest` | Skörda |
| `bloom` | Blommar |

Månaderna gäller odlingszon 1–3 (södra och mellersta Sverige), som på de flesta fröpåsar.

### `offers`

```json
"offers": [
  { "retailer": "Impecta", "url": "https://...", "priceSek": 29.9, "seedCount": 25, "inStock": true }
]
```

Bara `retailer` och `url` krävs. Länkar som inte börjar med `http(s)://` slängs.

## Hur appen hanterar fel i datan

Appen kontrollerar filen när den laddas (`parseCatalog` i `src/lib/plants.ts`):
växter utan `id` eller `name` hoppas över, okända kategorier blir `övrigt`, ogiltiga
månader och länkar tas bort och dubbletter av samma `id` hoppas över. En trasig rad
förstör alltså inte resten.
