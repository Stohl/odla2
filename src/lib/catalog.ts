import { useMemo } from 'react'
import { create } from 'zustand'
import type { Catalog, Plan, Plant } from '../types'
import { parseCatalog, sortPlants } from './plants'
import { useStore } from './store'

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

/** Växterna i en plan. Id:n som inte längre finns i katalogen hoppas över. */
export function usePlanPlants(plan: Plan): Plant[] {
  const map = usePlantMap()
  return useMemo(() => sortPlants(plan.plantIds.map((id) => map.get(id)).filter((p): p is Plant => !!p)), [plan.plantIds, map])
}
