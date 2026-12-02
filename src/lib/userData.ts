import type { Bed, Plan, Plant, UserData } from '../types'
import { DEFAULT_GARDEN, fitInGarden } from './garden'
import { normalizePlant } from './plants'

export const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)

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
    plantIds: copyFrom ? [...copyFrom.plantIds] : [],
    beds: copyFrom ? copyFrom.beds.map((b) => ({ ...b, id: makeId(), plantIds: [...b.plantIds] })) : [],
    garden: copyFrom ? { ...copyFrom.garden } : { ...DEFAULT_GARDEN },
    createdAt: new Date().toISOString(),
  }
}

export function initialUserData(now = new Date()): UserData {
  const plan = newPlan(defaultYear(now), 'Plan A')
  return { plans: [plan], activePlanId: plan.id, customPlants: [] }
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
  const plantIds = strList(raw.plantIds)
  // Växter i bäddar ska alltid finnas med bland årets växter.
  for (const b of beds) for (const id of b.plantIds) if (!plantIds.includes(id)) plantIds.push(id)
  return {
    id: raw.id,
    year,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Plan A',
    plantIds,
    beds,
    garden,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

/**
 * Gör om okänd data (från localStorage eller en importerad fil) till giltig UserData.
 * Kastar ett fel med en begriplig text om det inte går.
 */
export function sanitizeUserData(raw: unknown): UserData {
  if (!isObj(raw)) throw new Error('Filen innehåller ingen Knopp-data.')
  const plans = Array.isArray(raw.plans) ? raw.plans.map(sanitizePlan).filter((p): p is Plan => !!p) : []
  if (plans.length === 0) throw new Error('Hittade inga planer i filen.')
  const customPlants = Array.isArray(raw.customPlants)
    ? raw.customPlants
        .map(normalizePlant)
        .filter((p): p is Plant => !!p)
        .map((p) => ({ ...p, custom: true }))
    : []
  const activePlanId = plans.some((p) => p.id === raw.activePlanId) ? (raw.activePlanId as string) : plans[0].id
  return { plans, activePlanId, customPlants }
}

/* ---------- Säkerhetskopia ---------- */

export interface Backup {
  app: 'knopp'
  version: 1
  exportedAt: string
  data: UserData
}

export function makeBackup(data: UserData): Backup {
  return { app: 'knopp', version: 1, exportedAt: new Date().toISOString(), data }
}

export function parseBackup(text: string): UserData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Filen går inte att läsa. Välj en .json-fil som du har sparat från Knopp.')
  }
  if (!isObj(raw) || raw.app !== 'knopp') throw new Error('Det här ser inte ut som en säkerhetskopia från Knopp.')
  return sanitizeUserData(raw.data)
}
