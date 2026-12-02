/**
 * Datatyper för Knopp.
 *
 * Växtkatalogen (Plant, Catalog) är kontraktet mot scrapern:
 * scrapern skriver public/data/plants.json i det här formatet.
 * Se docs/dataformat.md för en beskrivning på svenska.
 */

/** Månad 1–12 (1 = januari). */
export type Month = number

/** Saker man gör med en växt under året. */
/** `sow` används när butiken inte säger om man ska så inne eller ute. */
export type ActivityKey = 'sowIndoors' | 'sowOutdoors' | 'sow' | 'plantOut' | 'harvest' | 'bloom'

export type Category = 'grönsak' | 'krydda' | 'blomma' | 'bär-frukt' | 'övrigt'

/** Vad man köper: fröpåse, något som sätts i jorden (sättlök, potatis, knölar, lökar) eller en planta. */
export type ProductType = 'frö' | 'lök-knöl' | 'planta'

export type Sun = 'sol' | 'sol-halvskugga' | 'halvskugga' | 'skugga'

/**
 * En produkt från en butik, t.ex. Impectas påse med Tomat 'Gardener's Delight'.
 * Samma sort från två butiker är två olika växter, så att man alltid får
 * informationen från påsen man faktiskt köpte.
 */
export interface Plant {
  /**
   * Stabilt id: butik + sista delen av produktens adress, t.ex. "impecta-tomat-gardeners-delight".
   * Får inte ändras mellan körningar – familjens planer pekar på id:t.
   */
  id: string
  /** Vardagsnamn på arten, t.ex. "Tomat". */
  name: string
  /** Sortnamn utan citattecken, t.ex. "Gardener's Delight". */
  variety?: string
  latinName?: string
  category: Category
  /** Saknas = frö. */
  productType?: ProductType
  /** Butikens namn, t.ex. "Impecta". Saknas för egna växter. */
  retailer?: string
  /** Produktnamnet precis som det står i butiken, så att man känner igen påsen. */
  productName?: string
  /** Länk till produktsidan. */
  url?: string
  /** Länk till butikens bild (bilden kopieras inte). */
  imageUrl?: string
  sun?: Sun
  /** Vilka månader varje moment passar (för odlingszon 1–3, södra/mellersta Sverige). */
  calendar: Partial<Record<ActivityKey, Month[]>>
  /** Avstånd mellan plantor i cm. */
  spacingCm?: number
  /** Avstånd mellan rader i cm. */
  rowSpacingCm?: number
  heightCm?: number
  sowingDepthCm?: number
  germinationDays?: { min: number; max: number }
  /** Ungefär antal dagar från sådd till skörd. */
  daysToHarvest?: number
  /** Egen anteckning. Används bara för egna växter. */
  description?: string
  /** Sätts av appen för växter som användaren själv har lagt till. */
  custom?: boolean
}

/** Hela filen public/data/plants.json. */
export interface Catalog {
  schemaVersion: 1
  /** ISO-datum då filen skapades. */
  generatedAt: string
  /** Var datan kommer ifrån, t.ex. "testdata" eller "scraper". */
  source: string
  plants: Plant[]
}

/* ---------- Användarens egna data (sparas i webbläsaren) ---------- */

/** En odlingsbädd på trädgårdskartan. Alla mått i cm. */
export interface Bed {
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
  plantIds: string[]
}

/**
 * En plan för ett odlingsår: hur trädgården och bäddarna ser ut.
 * Ett år kan ha flera planer (varianter) för att testa olika upplägg.
 */
export interface Plan {
  id: string
  year: number
  name: string
  beds: Bed[]
  /** Trädgårdens storlek i cm. */
  garden: { w: number; h: number }
  createdAt: string
}

/** Något vi har sått eller planterat. */
export interface Sowing {
  id: string
  plantId: string
  /** Datum, "2027-03-12". */
  date: string
  /** Odlingsåret det hör till. Chili som sås i december räknas till nästa år. */
  season: number
}

export interface UserData {
  plans: Plan[]
  activePlanId: string
  customPlants: Plant[]
  /** Förrådet: det vi har hemma. Följer med från år till år. */
  pantry: string[]
  /** Allt vi har sått eller planterat, alla år. */
  sowings: Sowing[]
}
