import { useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { MonthStrip } from '../components/MonthStrip'
import { Badge, Button, PlantIcon, inputClass } from '../components/ui'
import { useAllPlants } from '../lib/catalog'
import { CATEGORIES, matchesSearch, plantTitle } from '../lib/plants'
import { useActivePlan, useStore } from '../lib/store'
import { currentMonth, useUi } from '../lib/ui'
import type { Plant } from '../types'

type Filter = 'alla' | 'vara' | 'latta' | Plant['category']

export function PlantsView() {
  const all = useAllPlants()
  const plan = useActivePlan()
  const openEditor = useUi((s) => s.openEditor)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('alla')

  const inPlan = useMemo(() => new Set(plan.plantIds), [plan.plantIds])

  const filters = useMemo(() => {
    const cats = CATEGORIES.filter((c) => all.some((p) => p.category === c.key))
    return [
      { key: 'alla' as Filter, label: 'Alla' },
      { key: 'vara' as Filter, label: `Våra växter (${plan.plantIds.length})` },
      { key: 'latta' as Filter, label: 'Lättodlade' },
      ...cats.map((c) => ({ key: c.key as Filter, label: c.plural })),
    ]
  }, [all, plan.plantIds.length])

  const shown = all.filter((p) => {
    if (!matchesSearch(p, query)) return false
    if (filter === 'vara') return inPlan.has(p.id)
    if (filter === 'latta') return p.difficulty === 'lätt'
    if (filter === 'alla') return true
    return p.category === filter
  })

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Växter</h1>
        <Button onClick={() => openEditor('new')}>
          <Icon name="plus" className="size-4" />
          Egen växt
        </Button>
      </div>

      <div className="relative mt-4">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Sök, t.ex. tomat"
          aria-label="Sök växt"
          className={`${inputClass} pl-10`}
        />
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Visa">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm font-bold whitespace-nowrap ring-1 ${
              filter === f.key ? 'bg-ink text-page ring-ink' : 'bg-surface text-ink ring-line hover:bg-sunken'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyResult query={query} filter={filter} onClear={() => (setQuery(''), setFilter('alla'))} />
      ) : (
        <ul className="mt-4 overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
          {shown.map((p) => (
            <PlantRow key={p.id} plant={p} added={inPlan.has(p.id)} year={plan.year} />
          ))}
        </ul>
      )}
    </div>
  )
}

function PlantRow({ plant, added, year }: { plant: Plant; added: boolean; year: number }) {
  const togglePlant = useStore((s) => s.togglePlant)
  const openPlant = useUi((s) => s.openPlant)
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <button type="button" onClick={() => openPlant(plant.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <PlantIcon plant={plant} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">{plant.name}</span>
            {plant.variety && <span className="text-muted">'{plant.variety}'</span>}
            {plant.custom && <Badge>Egen</Badge>}
          </span>
          <span className="mt-1.5 block max-w-64">
            <MonthStrip plant={plant} currentMonth={currentMonth()} />
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => togglePlant(plant.id)}
        aria-pressed={added}
        aria-label={added ? `Ta bort ${plantTitle(plant)} från ${year}` : `Lägg till ${plantTitle(plant)} i ${year}`}
        className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition ${
          added ? 'bg-leaf text-leaf-ink' : 'bg-sunken text-ink ring-1 ring-line hover:bg-leaf-soft'
        }`}
      >
        <Icon name={added ? 'check' : 'plus'} className="size-4" />
        {added ? 'Med' : 'Lägg till'}
      </button>
    </li>
  )
}

function EmptyResult({ query, filter, onClear }: { query: string; filter: Filter; onClear: () => void }) {
  const openEditor = useUi((s) => s.openEditor)
  if (filter === 'vara' && !query) {
    return <p className="mt-8 text-center text-muted">Inga växter valda än. Tryck på Lägg till vid de växter ni vill odla.</p>
  }
  return (
    <div className="mt-8 text-center">
      <p className="text-muted">{query ? `Ingen växt matchar "${query}".` : 'Inga växter här.'}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {query && (
          <Button variant="primary" onClick={() => openEditor('new', query.trim())}>
            Lägg till "{query.trim()}" som egen växt
          </Button>
        )}
        <Button variant="ghost" onClick={onClear}>
          Visa alla växter
        </Button>
      </div>
    </div>
  )
}
