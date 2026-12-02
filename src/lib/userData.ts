import type { Bed, Plan, Plant, Sowing, UserData } from '../types'
import { DEFAULT_GARDEN, fitInGarden } from './garden'
import { normalizePlant } from './plants'

export const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)

/** Dagens datum som "2027-03-12", i lokal tid. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** "12 mars", eller "12 mars 2026" om året inte är `season`. */
export function formatDate(iso: string, season?: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('sv-SE', {
    day: 'numeric',
    month: 'long',
    ...(season && y !== season ? { year: 'numeric' } : {}),
  })
}

/** Från oktober planerar man oftast nästa säsong. */
export const defaultYear = (now = new Date()) => (now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear())

/** Plan A, Plan B, … – första lediga bokstaven för året. */
export function nextPlanName(plans: Plan[], year: number): string {
  const taken = new Set(plans.filter((p) => p.year === year).map((p) => p.name))
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const name = `Plan ${letter}`
    if (!taken.has(name)) return name
  }
  return `Plan ${taken.size + 1}`
}

export function newPlan(year: number, name: string, copyFrom?: Plan): Plan {
  return {
    id: makeId(),
    year,
    name,
    beds: copyFrom ? copyFrom.beds.map((b) => ({ ...b, id: makeId(), plantIds: [...b.plantIds] })) : [],
    garden: copyFrom ? { ...copyFrom.garden } : { ...DEFAULT_GARDEN },
    createdAt: new Date().toISOString(),
  }
}

export function initialUserData(now = new Date()): UserData {
  const plan = newPlan(defaultYear(now), 'Plan A')
  return { plans: [plan], activePlanId: plan.id, customPlants: [], pantry: [], sowings: [] }
}

/** "2027" om det bara finns en plan det året, annars "2027, Plan B". */
export function planLabel(plan: Plan, plans: Plan[]): string {
  const sameYear = plans.filter((p) => p.year === plan.year).length
  return sameYear > 1 ? `${plan.year}, ${plan.name}` : String(plan.year)
}

export function sortPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name, 'sv'))
}

/* ---------- Validering av sparad eller importerad data ---------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const strList = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string'))] : [])

function sanitizeBed(raw: unknown, garden: Plan['garden'], i: number): Bed | null {
  if (!isObj(raw)) return null
  const rect = fitInGarden({ x: num(raw.x, 0), y: num(raw.y, 0), w: num(raw.w, 120), h: num(raw.h, 80) }, garden)
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId(),
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `Bädd ${i + 1}`,
    ...rect,
    plantIds: strList(raw.plantIds),
  }
}

function sanitizePlan(raw: unknown): Plan | null {
  if (!isObj(raw) || typeof raw.id !== 'string') return null
  const year = num(raw.year, NaN)
  if (!Number.isInteger(year) || year < 1900 || year > 3000) return null
  const g = isObj(raw.garden) ? raw.garden : {}
  const garden = { w: Math.max(100, num(g.w, DEFAULT_GARDEN.w)), h: Math.max(100, num(g.h, DEFAULT_GARDEN.h)) }
  const beds = Array.isArray(raw.beds) ? raw.beds.map((b, i) => sanitizeBed(b, garden, i)).filter((b): b is Bed => !!b) : []
  return {
    id: raw.id,
    year,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Plan A',
    beds,
    garden,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function sanitizeSowing(raw: unknown): Sowing | null {
  if (!isObj(raw) || typeof raw.plantId !== 'string' || typeof raw.date !== 'string') return null
  const m = DATE_RE.exec(raw.date)
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[3]) < 1 || Number(m[3]) > 31) return null
  const season = num(raw.season, Number(m[1]))
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId(),
    plantId: raw.plantId,
    date: raw.date,
    season: Number.isInteger(season) ? season : Number(m[1]),
  }
}

/**
 * Gör om okänd data (från localStorage eller en importerad fil) till giltig UserData.
 * Kastar ett fel med en begriplig text om det inte går.
 */
export function sanitizeUserData(raw: unknown): UserData {
  if (!isObj(raw)) throw new Error('Det finns ingen Knopp-data i säkerhetskopian.')
  const plans = Array.isArray(raw.plans) ? raw.plans.map(sanitizePlan).filter((p): p is Plan => !!p) : []
  if (plans.length === 0) throw new Error('Hittade inga planer i säkerhetskopian.')
  const customPlants = Array.isArray(raw.customPlants)
    ? raw.customPlants
        .map(normalizePlant)
        .filter((p): p is Plant => !!p)
        .map((p) => ({ ...p, custom: true }))
    : []
  const activePlanId = plans.some((p) => p.id === raw.activePlanId) ? (raw.activePlanId as string) : plans[0].id

  // Version 1 hade "årets växter" i varje plan (plantIds). De flyttas till förrådet.
  const legacy = (Array.isArray(raw.plans) ? raw.plans : []).flatMap((p) =>
    isObj(p)
      ? [...strList(p.plantIds), ...(Array.isArray(p.beds) ? p.beds.flatMap((b) => (isObj(b) ? strList(b.plantIds) : [])) : [])]
      : [],
  )
  const pantry = [...new Set([...strList(raw.pantry), ...(Array.isArray(raw.pantry) ? [] : legacy)])]
  const sowings = Array.isArray(raw.sowings) ? raw.sowings.map(sanitizeSowing).filter((s): s is Sowing => !!s) : []

  return { plans, activePlanId, customPlants, pantry, sowings }
}

/* ---------- Säkerhetskopia ---------- */

export interface Backup {
  app: 'knopp'
  version: 2
  exportedAt: string
  data: UserData
}

export function makeBackup(data: UserData): Backup {
  return { app: 'knopp', version: 2, exportedAt: new Date().toISOString(), data }
}

/** Säkerhetskopian som text på en rad, för att kopiera och klistra in. */
export const backupText = (data: UserData) => JSON.stringify(makeBackup(data))

/**
 * Läser JSON förlåtande: text före { och efter } tas bort, och radbrytningar som ett mejl eller
 * en anteckningsapp har lagt in i den långa raden tas bort.
 */
function parseLenient(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  const candidates = [text, start >= 0 && end > start ? text.slice(start, end + 1) : '']
  for (const c of candidates.filter(Boolean)) {
    for (const t of [c, c.replace(/[\r\n]+/g, '')]) {
      try {
        return JSON.parse(t)
      } catch {
        // prova nästa
      }
    }
  }
  return undefined
}

/** Läser en säkerhetskopia, från en fil eller inklistrad text. */
export function parseBackup(text: string): UserData {
  const raw = parseLenient(text)
  if (raw === undefined) {
    throw new Error('Säkerhetskopian går inte att läsa. Använd en fil eller text som ni har sparat från Knopp.')
  }
  if (!isObj(raw) || raw.app !== 'knopp') throw new Error('Det här ser inte ut som en säkerhetskopia från Knopp.')
  return sanitizeUserData(raw.data)
}
