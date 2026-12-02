import { useMemo } from 'react'
import { create } from 'zustand'
import type { Catalog, Plant, Sowing } from '../types'
import { parseCatalog, sortPlants } from './plants'
import { useActivePlan, useStore } from './store'

interface CatalogState {
  status: 'loading' | 'ready' | 'error'
  catalog: Catalog | null
  load: () => Promise<void>
}

/** Växtkatalogen laddas från public/data/plants.json – den fil som scrapern skriver. */
export const useCatalog = create<CatalogState>()((set) => ({
  status: 'loading',
  catalog: null,
  load: async () => {
    set({ status: 'loading' })
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}data/plants.json`)
      if (!res.ok) throw new Error(String(res.status))
      set({ status: 'ready', catalog: parseCatalog(await res.json()) })
    } catch (e) {
      console.error('Kunde inte ladda växtdata', e)
      set({ status: 'error' })
    }
  },
}))

const EMPTY: Plant[] = []

/** Katalogens växter plus familjens egna växter, sorterade på namn. */
export function useAllPlants(): Plant[] {
  const catalogPlants = useCatalog((s) => s.catalog?.plants ?? EMPTY)
  const custom = useStore((s) => s.customPlants)
  return useMemo(() => sortPlants([...catalogPlants, ...custom]), [catalogPlants, custom])
}

export function usePlantMap(): Map<string, Plant> {
  const all = useAllPlants()
  return useMemo(() => new Map(all.map((p) => [p.id, p])), [all])
}

/** Odlingsårets sådder per växt, äldst först. Året är den valda planens år. */
export function useSeasonSowings(): Map<string, Sowing[]> {
  const sowings = useStore((s) => s.sowings)
  const season = useActivePlan().year
  return useMemo(() => {
    const map = new Map<string, Sowing[]>()
    for (const s of [...sowings].sort((a, b) => a.date.localeCompare(b.date))) {
      if (s.season !== season) continue
      map.set(s.plantId, [...(map.get(s.plantId) ?? []), s])
    }
    return map
  }, [sowings, season])
}

/** Det vi har att jobba med i år: förrådet plus allt vi har sått i år, även om påsen är slut. */
export function useGardenPlants(): Plant[] {
  const map = usePlantMap()
  const pantry = useStore((s) => s.pantry)
  const sown = useSeasonSowings()
  return useMemo(() => {
    const ids = new Set([...pantry, ...sown.keys()])
    return sortPlants([...ids].map((id) => map.get(id)).filter((p): p is Plant => !!p))
  }, [map, pantry, sown])
}
