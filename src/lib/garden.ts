import type { Bed, Plant } from '../types'

/** Allt på kartan hamnar på jämna 10 cm. */
export const SNAP_CM = 10
export const MIN_BED_CM = 20
/** En vanlig pallkrage. */
export const DEFAULT_BED = { w: 120, h: 80 }
export const DEFAULT_GARDEN = { w: 800, h: 500 }

export const snap = (v: number) => Math.round(v / SNAP_CM) * SNAP_CM
export const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

type Rect = Pick<Bed, 'x' | 'y' | 'w' | 'h'>

/** Håll en bädd inom trädgården; krymp den om den är större än trädgården. */
export function fitInGarden(r: Rect, garden: { w: number; h: number }): Rect {
  const w = clamp(snap(r.w), MIN_BED_CM, garden.w)
  const h = clamp(snap(r.h), MIN_BED_CM, garden.h)
  return { w, h, x: clamp(snap(r.x), 0, garden.w - w), y: clamp(snap(r.y), 0, garden.h - h) }
}

const overlaps = (a: Rect, b: Rect, gap: number) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap

/** Första lediga platsen (uppifrån, vänster till höger) med lite gångväg runt. */
export function findFreeSpot(beds: Rect[], garden: { w: number; h: number }, w: number, h: number) {
  const gap = 40
  for (let y = 0; y + h <= garden.h; y += SNAP_CM * 2) {
    for (let x = 0; x + w <= garden.w; x += SNAP_CM * 2) {
      const r = { x, y, w, h }
      if (!beds.some((b) => overlaps(r, b, gap))) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}

/**
 * Ungefär hur många plantor som får plats om bädden delas lika mellan
 * växterna i den. Ingen exakt vetenskap – bara en hjälp på traven.
 */
export function estimateCount(bed: Pick<Bed, 'w' | 'h'>, plant: Plant, plantsInBed: number): number | null {
  const spacing = plant.spacingCm
  if (!spacing) return null
  const row = plant.rowSpacingCm ?? spacing
  const share = (bed.w * bed.h) / Math.max(plantsInBed, 1)
  return Math.max(1, Math.floor(share / (spacing * row)))
}

export const formatMeters = (cm: number) => `${(cm / 100).toLocaleString('sv-SE', { maximumFractionDigits: 2 })} m`
