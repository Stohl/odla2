import { useDeferredValue, useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { MonthStrip } from '../components/MonthStrip'
import { Button, PlantIcon, inputClass } from '../components/ui'
import { useAllPlants, usePlanPlants } from '../lib/catalog'
import { PRODUCT_TYPE_LABEL, matchesSearch, plantTitle } from '../lib/plants'
import { useActivePlan, useStore } from '../lib/store'
import { currentMonth, useUi } from '../lib/ui'
import type { Plant } from '../types'

const MAX_RESULTS = 50

/**
 * Sök fram fröerna ni har köpt och lägg till dem i årets plan.
 * Utan sökord visas bara årets växter – katalogen kan ha tusentals produkter.
 */
export function PlantsView() {
  const all = useAllPlants()
  const plan = useActivePlan()
  const planPlants = usePlanPlants(plan)
  const openEditor = useUi((s) => s.openEditor)
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim())

  const inPlan = useMemo(() => new Set(plan.plantIds), [plan.plantIds])
  const hits = useMemo(() => (q ? all.filter((p) => matchesSearch(p, q)) : []), [all, q])
  const retailers = useMemo(() => new Set(all.map((p) => p.retailer).filter(Boolean)).size, [all])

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
          placeholder="Sök, t.ex. tomat impecta"
          aria-label="Sök på namn, sort eller butik"
          className={`${inputClass} pl-10`}
        />
      </div>
      <p className="mt-2 text-sm text-muted">
        {all.length} växter{retailers > 1 ? ` från ${retailers} butiker` : ''}. Sök på namn, sort eller butik.
      </p>

      {q ? (
        hits.length === 0 ? (
          <EmptyResult query={q} onClear={() => setQuery('')} />
        ) : (
          <>
            <PlantList plants={hits.slice(0, MAX_RESULTS)} inPlan={inPlan} year={plan.year} />
            {hits.length > MAX_RESULTS && (
              <p className="mt-3 text-center text-sm text-muted">
                Visar {MAX_RESULTS} av {hits.length}. Skriv fler ord, till exempel sorten eller butiken, för att hitta rätt.
              </p>
            )}
          </>
        )
      ) : (
        <section className="mt-6">
          <h2 className="font-display text-2xl font-semibold">Våra växter {plan.year}</h2>
          {planPlants.length === 0 ? (
            <p className="mt-2 text-muted">
              Inga än. Sök fram fröerna ni har köpt och tryck på Lägg till, så hamnar de här och i kalendern.
            </p>
          ) : (
            <PlantList plants={planPlants} inPlan={inPlan} year={plan.year} />
          )}
        </section>
      )}
    </div>
  )
}

function PlantList({ plants, inPlan, year }: { plants: Plant[]; inPlan: Set<string>; year: number }) {
  return (
    <ul className="mt-3 overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
      {plants.map((p) => (
        <PlantRow key={p.id} plant={p} added={inPlan.has(p.id)} year={year} />
      ))}
    </ul>
  )
}

function PlantRow({ plant, added, year }: { plant: Plant; added: boolean; year: number }) {
  const togglePlant = useStore((s) => s.togglePlant)
  const openPlant = useUi((s) => s.openPlant)
  const source = plant.custom ? 'Egen växt' : plant.retailer
  const type = plant.productType && plant.productType !== 'frö' ? PRODUCT_TYPE_LABEL[plant.productType] : null
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <button type="button" onClick={() => openPlant(plant.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <PlantIcon plant={plant} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">{plant.name}</span>
            {plant.variety && <span>'{plant.variety}'</span>}
          </span>
          {(source || type) && <span className="block text-sm text-muted">{[source, type].filter(Boolean).join(', ')}</span>}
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

function EmptyResult({ query, onClear }: { query: string; onClear: () => void }) {
  const openEditor = useUi((s) => s.openEditor)
  return (
    <div className="mt-8 text-center">
      <p className="text-muted">Ingen växt matchar "{query}".</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={() => openEditor('new', query)}>
          Lägg till "{query}" som egen växt
        </Button>
        <Button variant="ghost" onClick={onClear}>
          Rensa sökningen
        </Button>
      </div>
    </div>
  )
}
