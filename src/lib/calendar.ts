import type { ActivityKey, Month, Plant } from '../types'

export const MONTHS = [
  'januari',
  'februari',
  'mars',
  'april',
  'maj',
  'juni',
  'juli',
  'augusti',
  'september',
  'oktober',
  'november',
  'december',
] as const

export const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'] as const

export const monthName = (m: Month) => MONTHS[m - 1]
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface ActivityInfo {
  key: ActivityKey
  /** Används i listor: "Så inne" */
  label: string
  /** Används i meningar: "så inne" */
  verb: string
  /** CSS-färg (variabel från index.css) */
  color: string
}

/** Ordningen här är ordningen i hela appen. */
export const ACTIVITIES: ActivityInfo[] = [
  { key: 'sowIndoors', label: 'Så inne', verb: 'så inne', color: 'var(--color-act-indoor)' },
  { key: 'sowOutdoors', label: 'Så ute', verb: 'så ute', color: 'var(--color-act-outdoor)' },
  { key: 'sow', label: 'Så', verb: 'så', color: 'var(--color-act-sow)' },
  { key: 'plantOut', label: 'Plantera ut', verb: 'plantera ut', color: 'var(--color-act-plantout)' },
  { key: 'harvest', label: 'Skörda', verb: 'skörda', color: 'var(--color-act-harvest)' },
  { key: 'bloom', label: 'Blommar', verb: 'njuta av blommorna', color: 'var(--color-act-bloom)' },
]

export const activityInfo = (key: ActivityKey) => ACTIVITIES.find((a) => a.key === key)!

/** Sammanhängande perioder i en månadslista, t.ex. [3,4,7] → [{3,4},{7,7}]. */
export function monthRuns(months: Month[] = []): { start: Month; end: Month }[] {
  const sorted = [...new Set(months)].sort((a, b) => a - b)
  const runs: { start: Month; end: Month }[] = []
  for (const m of sorted) {
    const last = runs[runs.length - 1]
    if (last && m === last.end + 1) last.end = m
    else runs.push({ start: m, end: m })
  }
  return runs
}

const nextMonth = (m: Month): Month => (m % 12) + 1

/**
 * Är det sista månaden i perioden? Räknar med perioder som går över nyår,
 * t.ex. [11, 12, 1]. Växter som går att så året runt har ingen sista chans.
 */
export function isLastChance(months: Month[] = [], m: Month): boolean {
  const set = new Set(months)
  return set.has(m) && !set.has(nextMonth(m)) && set.size < 12
}

const SOW_KEYS: ActivityKey[] = ['sowIndoors', 'sowOutdoors', 'sow']

/**
 * Momenten som startar odlingen: sådd, eller plantering för lök, knölar och
 * plantor som inte sås. Tom lista om växten saknar båda (t.ex. en perenn som redan står i jorden).
 */
export function startKeys(plant: Plant): ActivityKey[] {
  const sow = SOW_KEYS.filter((k) => plant.calendar[k]?.length)
  if (sow.length) return sow
  return plant.calendar.plantOut?.length ? ['plantOut'] : []
}

export interface Task {
  activity: ActivityKey
  plant: Plant
  lastChance: boolean
  /** Sådd eller plantering som startar odlingen. Kan bockas av. */
  isStart: boolean
  /** Startmomentet är redan gjort i år. */
  done: boolean
}

/**
 * Allt som passar en viss månad, i ACTIVITIES-ordning.
 * `started` är växterna vi har sått eller planterat i år: bara de får
 * uppgifter som plantera ut, skörda och blomma, så att det aldrig står
 * "skörda" om något vi inte har sått.
 */
export function tasksForMonth(plants: Plant[], m: Month, started: Set<string>): Task[] {
  const tasks: Task[] = []
  for (const a of ACTIVITIES) {
    for (const plant of plants) {
      const months = plant.calendar[a.key]
      if (!months?.includes(m)) continue
      const starts = startKeys(plant)
      const isStart = starts.includes(a.key)
      const begun = started.has(plant.id) || starts.length === 0
      if (!isStart && !begun) continue
      tasks.push({ activity: a.key, plant, lastChance: isLastChance(months, m), isStart, done: isStart && started.has(plant.id) })
    }
  }
  return tasks
}

/** Grupperar uppgifter per moment, utan tomma grupper. */
export function groupTasks(tasks: Task[]) {
  return ACTIVITIES.map((a) => ({ activity: a, tasks: tasks.filter((t) => t.activity === a.key) })).filter(
    (g) => g.tasks.length > 0,
  )
}

/**
 * Nästa månad efter `from` där något händer, men bara sådant som inte
 * redan pågår i `from` (annars blir "härnäst" en upprepning av "nu").
 * Sådant som redan är gjort följer med, så att en rad inte försvinner
 * när man bockar av att man sådde lite tidigare än det står.
 */
export function nextNewTasks(plants: Plant[], from: Month, started: Set<string>): { month: Month; tasks: Task[] } | null {
  const current = new Set(tasksForMonth(plants, from, started).map((t) => `${t.activity}:${t.plant.id}`))
  let m = from
  for (let i = 0; i < 11; i++) {
    m = nextMonth(m)
    const fresh = tasksForMonth(plants, m, started).filter((t) => !current.has(`${t.activity}:${t.plant.id}`))
    if (fresh.length > 0) return { month: m, tasks: fresh }
  }
  return null
}

/** Kort text om när något kan göras, t.ex. "mars–april" eller "hela året". */
export function describeMonths(months: Month[] = []): string {
  if (new Set(months).size === 12) return 'hela året'
  return monthRuns(months)
    .map((r) => (r.start === r.end ? monthName(r.start) : `${monthName(r.start)}–${monthName(r.end)}`))
    .join(', ')
}
