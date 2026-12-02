import { useEffect, useState } from 'react'
import { create } from 'zustand'

/** Vilka blad (sheets) som är öppna. Delas mellan vyerna. */
interface UiState {
  plantId: string | null
  /** 'new' = ny egen växt, annars id för växten som ändras. */
  editPlant: { id: string | 'new'; name?: string } | null
  sheet: 'plans' | 'settings' | null
  openPlant: (id: string) => void
  openEditor: (id: string | 'new', name?: string) => void
  openSheet: (sheet: 'plans' | 'settings') => void
  closeAll: () => void
}

export const useUi = create<UiState>()((set) => ({
  plantId: null,
  editPlant: null,
  sheet: null,
  openPlant: (id) => set({ plantId: id, editPlant: null, sheet: null }),
  openEditor: (id, name) => set({ editPlant: { id, name }, plantId: null, sheet: null }),
  openSheet: (sheet) => set({ sheet, plantId: null, editPlant: null }),
  closeAll: () => set({ plantId: null, editPlant: null, sheet: null }),
}))

export const TABS = [
  { key: 'nu', label: 'Nu', icon: 'sprout' },
  { key: 'vaxter', label: 'Växter', icon: 'packet' },
  { key: 'tradgard', label: 'Trädgård', icon: 'beds' },
] as const

export type TabKey = (typeof TABS)[number]['key']

const readTab = (): TabKey => {
  const h = window.location.hash.replace(/^#\/?/, '')
  return TABS.some((t) => t.key === h) ? (h as TabKey) : 'nu'
}

/** Fliken lagras i adressen (#/vaxter), så att bakåtknappen fungerar. */
export function useTab(): [TabKey, (t: TabKey) => void] {
  const [tab, setTab] = useState<TabKey>(readTab)
  useEffect(() => {
    const onHash = () => setTab(readTab())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const go = (t: TabKey) => {
    if (t !== tab) window.location.hash = `/${t}`
    window.scrollTo({ top: 0 })
  }
  return [tab, go]
}

export const goToTab = (t: TabKey) => {
  window.location.hash = `/${t}`
  window.scrollTo({ top: 0 })
}

/** Aktuell månad (1–12). */
export const currentMonth = () => new Date().getMonth() + 1
