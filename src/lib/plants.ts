import type { ActivityKey, Catalog, Category, Difficulty, Offer, Plant, Sun } from '../types'

export const CATEGORIES: { key: Category; label: string; plural: string; emoji: string }[] = [
  { key: 'grönsak', label: 'Grönsak', plural: 'Grönsaker', emoji: '🥕' },
  { key: 'krydda', label: 'Krydda', plural: 'Kryddor', emoji: '🌿' },
  { key: 'blomma', label: 'Blomma', plural: 'Blommor', emoji: '🌸' },
  { key: 'bär-frukt', label: 'Bär & frukt', plural: 'Bär & frukt', emoji: '🍓' },
  { key: 'övrigt', label: 'Övrigt', plural: 'Övrigt', emoji: '🌱' },
]

/** Emojis för vanliga växter, annars kategorins emoji. Mer specifika ord först. */
const PLANT_EMOJI: [string, string][] = [
  ['vitlök', '🧄'],
  ['lök', '🧅'],
  ['tomat', '🍅'],
  ['morot', '🥕'],
  ['potatis', '🥔'],
  ['majs', '🌽'],
  ['gurka', '🥒'],
  ['squash', '🥒'],
  ['pumpa', '🎃'],
  ['paprika', '🫑'],
  ['chili', '🌶️'],
  ['sallat', '🥬'],
  ['broccoli', '🥦'],
  ['kål', '🥬'],
  ['ärt', '🫛'],
  ['bön', '🫘'],
  ['jordgubb', '🍓'],
  ['solros', '🌻'],
  ['tulpan', '🌷'],
  ['krasse', '🌱'],
]

export function plantEmoji(p: Pick<Plant, 'name' | 'category'>): string {
  const n = p.name.toLowerCase()
  for (const [key, emoji] of PLANT_EMOJI) if (n.includes(key)) return emoji
  return CATEGORIES.find((c) => c.key === p.category)?.emoji ?? '🌱'
}

export const plantTitle = (p: Pick<Plant, 'name' | 'variety'>) => (p.variety ? `${p.name} '${p.variety}'` : p.name)

export const SUN_LABEL: Record<Sun, string> = { sol: 'Sol', halvskugga: 'Halvskugga', skugga: 'Skugga' }
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { lätt: 'Lättodlad', medel: 'Lagom svår', svår: 'Kräver lite mer' }

/* ---------- Validering av data som kommer utifrån (scraper, import) ---------- */

const ACTIVITY_KEYS: ActivityKey[] = ['sowIndoors', 'sowOutdoors', 'plantOut', 'harvest', 'bloom']
const CATEGORY_KEYS = CATEGORIES.map((c) => c.key)

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const posNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined)
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]) => (allowed.includes(v as T) ? (v as T) : undefined)

/** Bara http(s)-länkar, så att data utifrån inte kan smyga in t.ex. javascript:-länkar. */
export function safeUrl(v: unknown): string | undefined {
  const s = str(v)
  if (!s) return undefined
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined
  } catch {
    return undefined
  }
}

function months(v: unknown): number[] | undefined {
  if (!Array.isArray(v)) return undefined
  const ms = [...new Set(v.filter((m): m is number => Number.isInteger(m) && m >= 1 && m <= 12))].sort((a, b) => a - b)
  return ms.length ? ms : undefined
}

function offer(v: unknown): Offer | undefined {
  if (!isObj(v)) return undefined
  const retailer = str(v.retailer)
  const url = safeUrl(v.url)
  if (!retailer || !url) return undefined
  return {
    retailer,
    url,
    priceSek: posNum(v.priceSek),
    seedCount: posNum(v.seedCount),
    inStock: typeof v.inStock === 'boolean' ? v.inStock : undefined,
  }
}

/** Gör om ett okänt objekt till en giltig växt, eller null om det saknar id/namn. */
export function normalizePlant(raw: unknown): Plant | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  const name = str(raw.name)
  if (!id || !name) return null

  const calendar: Plant['calendar'] = {}
  if (isObj(raw.calendar)) {
    for (const key of ACTIVITY_KEYS) {
      const ms = months(raw.calendar[key])
      if (ms) calendar[key] = ms
    }
  }

  const germ = isObj(raw.germinationDays) ? raw.germinationDays : undefined
  const gMin = posNum(germ?.min)
  const gMax = posNum(germ?.max)

  const plant: Plant = {
    id,
    name,
    variety: str(raw.variety),
    latinName: str(raw.latinName),
    category: oneOf(raw.category, CATEGORY_KEYS) ?? 'övrigt',
    description: str(raw.description),
    imageUrl: safeUrl(raw.imageUrl),
    sun: oneOf(raw.sun, ['sol', 'halvskugga', 'skugga'] as const),
    difficulty: oneOf(raw.difficulty, ['lätt', 'medel', 'svår'] as const),
    calendar,
    spacingCm: posNum(raw.spacingCm),
    rowSpacingCm: posNum(raw.rowSpacingCm),
    heightCm: posNum(raw.heightCm),
    germinationDays: gMin && gMax ? { min: Math.min(gMin, gMax), max: Math.max(gMin, gMax) } : undefined,
    daysToHarvest: posNum(raw.daysToHarvest),
    offers: Array.isArray(raw.offers) ? raw.offers.map(offer).filter((o): o is Offer => !!o) : undefined,
    custom: raw.custom === true ? true : undefined,
  }
  // Ta bort tomma fält så att objekten blir lätta att läsa i exporter.
  for (const k of Object.keys(plant) as (keyof Plant)[]) if (plant[k] === undefined) delete plant[k]
  return plant
}

export function parseCatalog(raw: unknown): Catalog {
  if (!isObj(raw) || !Array.isArray(raw.plants)) throw new Error('Växtfilen har fel format.')
  const seen = new Set<string>()
  const plants: Plant[] = []
  for (const p of raw.plants.map(normalizePlant)) {
    if (p && !seen.has(p.id)) {
      seen.add(p.id)
      plants.push(p)
    }
  }
  return {
    schemaVersion: 1,
    generatedAt: str(raw.generatedAt) ?? '',
    source: str(raw.source) ?? 'okänd',
    plants,
  }
}

/** Sök på namn, sort och latinskt namn. Tål små/stora bokstäver. */
export function matchesSearch(p: Plant, query: string): boolean {
  const q = query.trim().toLocaleLowerCase('sv')
  if (!q) return true
  return [p.name, p.variety, p.latinName].some((s) => s?.toLocaleLowerCase('sv').includes(q))
}

export function sortPlants(plants: Plant[]): Plant[] {
  return [...plants].sort((a, b) => a.name.localeCompare(b.name, 'sv') || (a.variety ?? '').localeCompare(b.variety ?? '', 'sv'))
}

export function slugify(s: string): string {
  return s
    .toLocaleLowerCase('sv')
    .replace(/[åä]/g, 'a')
    .replace(/ö/g, 'o')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
