import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Bed, Plan, Plant, UserData } from '../types'
import { DEFAULT_BED, findFreeSpot, fitInGarden } from './garden'
import { initialUserData, makeId, newPlan, nextPlanName, sanitizeUserData } from './userData'

interface Actions {
  setActivePlan: (id: string) => void
  /** Skapar en ny plan och gör den aktiv. Returnerar id:t. */
  /**
   * Skapar en ny plan och gör den aktiv. `copy` styr vad som följer med från
   * planen `copyFromId`: allt, bara bäddarna (för ett nytt år) eller inget.
   */
  createPlan: (opts: { year: number; name?: string; copyFromId?: string; copy?: 'all' | 'beds' }) => string
  updatePlan: (id: string, patch: { name?: string; year?: number }) => void
  deletePlan: (id: string) => void

  togglePlant: (plantId: string) => void

  addBed: () => string
  updateBed: (id: string, patch: Partial<Omit<Bed, 'id'>>) => void
  deleteBed: (id: string) => void
  toggleBedPlant: (bedId: string, plantId: string) => void
  setGardenSize: (w: number, h: number) => void

  saveCustomPlant: (plant: Plant) => void
  deleteCustomPlant: (id: string) => void

  replaceAll: (data: UserData) => void
  resetAll: () => void
}

export type Store = UserData & Actions

/** Kör en ändring på den aktiva planen. */
const onActive = (s: UserData, fn: (p: Plan) => Plan): Partial<UserData> => ({
  plans: s.plans.map((p) => (p.id === s.activePlanId ? fn(p) : p)),
})

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialUserData(),

      setActivePlan: (id) => set({ activePlanId: id }),

      createPlan: ({ year, name, copyFromId, copy = 'all' }) => {
        const s = get()
        const from = s.plans.find((p) => p.id === copyFromId)
        const plan = newPlan(year, name?.trim() || nextPlanName(s.plans, year), from)
        if (from && copy === 'beds') {
          plan.plantIds = []
          plan.beds = plan.beds.map((b) => ({ ...b, plantIds: [] }))
        }
        set({ plans: [...s.plans, plan], activePlanId: plan.id })
        return plan.id
      },

      updatePlan: (id, patch) =>
        set((s) => ({
          plans: s.plans.map((p) => {
            if (p.id !== id) return p
            const name = patch.name?.trim() || p.name
            const year =
              patch.year && Number.isInteger(patch.year) && patch.year > 1900 && patch.year < 3000 ? patch.year : p.year
            return { ...p, name, year }
          }),
        })),

      deletePlan: (id) =>
        set((s) => {
          if (s.plans.length <= 1) return s
          const plans = s.plans.filter((p) => p.id !== id)
          const activePlanId = s.activePlanId === id ? plans[0].id : s.activePlanId
          return { plans, activePlanId }
        }),

      togglePlant: (plantId) =>
        set((s) =>
          onActive(s, (p) =>
            p.plantIds.includes(plantId)
              ? {
                  ...p,
                  plantIds: p.plantIds.filter((id) => id !== plantId),
                  // Tar man bort en växt från året försvinner den också ur bäddarna.
                  beds: p.beds.map((b) => ({ ...b, plantIds: b.plantIds.filter((id) => id !== plantId) })),
                }
              : { ...p, plantIds: [...p.plantIds, plantId] },
          ),
        ),

      addBed: () => {
        const id = makeId()
        set((s) =>
          onActive(s, (p) => {
            const size = {
              w: Math.min(DEFAULT_BED.w, p.garden.w),
              h: Math.min(DEFAULT_BED.h, p.garden.h),
            }
            const spot = findFreeSpot(p.beds, p.garden, size.w, size.h)
            const bed: Bed = { id, name: `Bädd ${p.beds.length + 1}`, ...spot, ...size, plantIds: [] }
            return { ...p, beds: [...p.beds, bed] }
          }),
        )
        return id
      },

      updateBed: (id, patch) =>
        set((s) =>
          onActive(s, (p) => ({
            ...p,
            beds: p.beds.map((b) => {
              if (b.id !== id) return b
              const next = { ...b, ...patch }
              return { ...next, ...fitInGarden(next, p.garden) }
            }),
          })),
        ),

      deleteBed: (id) => set((s) => onActive(s, (p) => ({ ...p, beds: p.beds.filter((b) => b.id !== id) }))),

      toggleBedPlant: (bedId, plantId) =>
        set((s) =>
          onActive(s, (p) => ({
            ...p,
            plantIds: p.plantIds.includes(plantId) ? p.plantIds : [...p.plantIds, plantId],
            beds: p.beds.map((b) =>
              b.id !== bedId
                ? b
                : {
                    ...b,
                    plantIds: b.plantIds.includes(plantId) ? b.plantIds.filter((id) => id !== plantId) : [...b.plantIds, plantId],
                  },
            ),
          })),
        ),

      setGardenSize: (w, h) =>
        set((s) =>
          onActive(s, (p) => {
            const garden = { w: Math.max(100, Math.round(w)), h: Math.max(100, Math.round(h)) }
            return { ...p, garden, beds: p.beds.map((b) => ({ ...b, ...fitInGarden(b, garden) })) }
          }),
        ),

      saveCustomPlant: (plant) =>
        set((s) => {
          const p = { ...plant, custom: true }
          const exists = s.customPlants.some((c) => c.id === p.id)
          return { customPlants: exists ? s.customPlants.map((c) => (c.id === p.id ? p : c)) : [...s.customPlants, p] }
        }),

      deleteCustomPlant: (id) =>
        set((s) => ({
          customPlants: s.customPlants.filter((c) => c.id !== id),
          plans: s.plans.map((p) => ({
            ...p,
            plantIds: p.plantIds.filter((x) => x !== id),
            beds: p.beds.map((b) => ({ ...b, plantIds: b.plantIds.filter((x) => x !== id) })),
          })),
        })),

      replaceAll: (data) => set(sanitizeUserData(data)),
      resetAll: () => set(initialUserData()),
    }),
    {
      name: 'knopp',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): UserData => ({ plans: s.plans, activePlanId: s.activePlanId, customPlants: s.customPlants }),
      // Om sparad data är trasig: behåll det som går att rädda, annars börja om.
      merge: (persisted, current) => {
        try {
          return { ...current, ...sanitizeUserData(persisted) }
        } catch {
          return current
        }
      },
    },
  ),
)

/** Den plan som är vald just nu. */
export const useActivePlan = () => useStore((s) => s.plans.find((p) => p.id === s.activePlanId) ?? s.plans[0])

export const getUserData = (): UserData => {
  const { plans, activePlanId, customPlants } = useStore.getState()
  return { plans, activePlanId, customPlants }
}
