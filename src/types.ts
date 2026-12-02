/**
 * Datatyper för Knopp.
 *
 * Växtkatalogen (Plant, Offer, Catalog) är kontraktet mot scrapern:
 * scrapern skriver public/data/plants.json i det här formatet.
 * Se docs/dataformat.md för en beskrivning på svenska.
 */

/** Månad 1–12 (1 = januari). */
export type Month = number

/** Saker man gör med en växt under året. */
export type ActivityKey = 'sowIndoors' | 'sowOutdoors' | 'plantOut' | 'harvest' | 'bloom'

export type Category = 'grönsak' | 'krydda' | 'blomma' | 'bär-frukt' | 'övrigt'

export type Sun = 'sol' | 'halvskugga' | 'skugga'

export type Difficulty = 'lätt' | 'medel' | 'svår'

/** Ett ställe där man kan köpa fröer till växten. */
export interface Offer {
  /** Butikens namn, t.ex. "Impecta". */
  retailer: string
  /** Länk till produktsidan. */
  url: string
  /** Pris i kronor, t.ex. 29.9. */
  priceSek?: number
  /** Ungefärligt antal frön i påsen. */
  seedCount?: number
  inStock?: boolean
}

/** En växt (art + sort) i katalogen. */
export interface Plant {
  /**
   * Stabilt id, t.ex. "tomat-gardeners-delight".
   * Får inte ändras mellan scrapes – användarens planer pekar på id:t.
   */
  id: string
  /** Vardagsnamn på arten, t.ex. "Tomat". */
  name: string
  /** Sortnamn utan citattecken, t.ex. "Gardener's Delight". */
  variety?: string
  latinName?: string
  category: Category
  /** Kort beskrivning, 1–3 meningar. */
  description?: string
  imageUrl?: string
  sun?: Sun
  difficulty?: Difficulty
  /** Vilka månader varje moment passar (för odlingszon 1–3, södra/mellersta Sverige). */
  calendar: Partial<Record<ActivityKey, Month[]>>
  /** Avstånd mellan plantor i cm. */
  spacingCm?: number
  /** Avstånd mellan rader i cm. */
  rowSpacingCm?: number
  heightCm?: number
  germinationDays?: { min: number; max: number }
  /** Ungefär antal dagar från sådd till skörd. */
  daysToHarvest?: number
  offers?: Offer[]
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

/** En plan för ett odlingsår. Ett år kan ha flera planer (varianter). */
export interface Plan {
  id: string
  year: number
  name: string
  /** Växterna vi tänker odla det här året. */
  plantIds: string[]
  beds: Bed[]
  /** Trädgårdens storlek i cm. */
  garden: { w: number; h: number }
  createdAt: string
}

export interface UserData {
  plans: Plan[]
  activePlanId: string
  customPlants: Plant[]
}
