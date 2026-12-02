import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { Button, Field, inputClass } from '../components/ui'
import { ACTIVITIES, MONTH_INITIALS, monthName } from '../lib/calendar'
import { useStore, useActivePlan } from '../lib/store'
import { CATEGORIES, normalizePlant, slugify } from '../lib/plants'
import { useUi } from '../lib/ui'
import { makeId } from '../lib/userData'
import type { ActivityKey, Category, Plant } from '../types'

/** Formulär för att lägga till eller ändra en egen växt. */
export function PlantEditor() {
  const edit = useUi((s) => s.editPlant)
  const closeAll = useUi((s) => s.closeAll)
  const existing = useStore((s) => s.customPlants.find((p) => p.id === edit?.id))
  const key = edit ? `${edit.id}-${edit.name ?? ''}` : 'closed'

  return (
    <Sheet open={!!edit} onClose={closeAll} title={existing ? 'Ändra växt' : 'Egen växt'}>
      {edit && <Form key={key} existing={existing} initialName={edit.name} onDone={closeAll} />}
    </Sheet>
  )
}

function Form({ existing, initialName, onDone }: { existing?: Plant; initialName?: string; onDone: () => void }) {
  const save = useStore((s) => s.saveCustomPlant)
  const remove = useStore((s) => s.deleteCustomPlant)
  const togglePlant = useStore((s) => s.togglePlant)
  const plan = useActivePlan()
  const openPlant = useUi((s) => s.openPlant)

  const [name, setName] = useState(existing?.name ?? initialName ?? '')
  const [variety, setVariety] = useState(existing?.variety ?? '')
  const [category, setCategory] = useState<Category>(existing?.category ?? 'grönsak')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [spacing, setSpacing] = useState(existing?.spacingCm ? String(existing.spacingCm) : '')
  const [calendar, setCalendar] = useState<Plant['calendar']>(existing?.calendar ?? {})
  const [error, setError] = useState('')

  const toggleMonth = (key: ActivityKey, m: number) =>
    setCalendar((c) => {
      const cur = c[key] ?? []
      const next = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]
      return { ...c, [key]: next }
    })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Skriv vad växten heter.')
    const id = existing?.id ?? `egen-${slugify(`${name} ${variety}`) || 'vaxt'}-${makeId().slice(0, 4)}`
    const plant = normalizePlant({
      id,
      name,
      variety,
      category,
      description,
      spacingCm: Number(spacing.replace(',', '.')) || undefined,
      calendar,
      custom: true,
    })
    if (!plant) return
    save(plant)
    if (!existing && !plan.plantIds.includes(plant.id)) togglePlant(plant.id)
    openPlant(plant.id)
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Namn">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => (setName(e.target.value), setError(''))}
            placeholder="t.ex. Solros"
            autoFocus={!existing}
            aria-invalid={!!error}
          />
          {error && <span className="mt-1 block text-sm font-bold text-danger">{error}</span>}
        </Field>
        <Field label="Sort (om ni vet)">
          <input
            className={inputClass}
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            placeholder="t.ex. Russian Giant"
          />
        </Field>
        <Field label="Typ">
          <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Avstånd mellan plantor (cm)">
          <input className={inputClass} inputMode="numeric" value={spacing} onChange={(e) => setSpacing(e.target.value)} />
        </Field>
      </div>

      <Field label="Anteckning">
        <textarea
          className={`${inputClass} min-h-20 py-2`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="t.ex. Fröer från mormor"
        />
      </Field>

      <fieldset>
        <legend className="font-bold">När?</legend>
        <p className="text-sm text-muted">Tryck på månaderna. Det står oftast på fröpåsen.</p>
        <div className="mt-3 space-y-3">
          {ACTIVITIES.filter((a) => a.key !== 'sow' || calendar.sow?.length).map((a) => (
            <div key={a.key}>
              <p className="mb-1 flex items-center gap-2 text-sm">
                <span className="h-2 w-4 rounded-full" style={{ background: a.color }} />
                {a.label}
              </p>
              <div className="grid grid-cols-12 gap-1">
                {MONTH_INITIALS.map((m, i) => {
                  const on = calendar[a.key]?.includes(i + 1)
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleMonth(a.key, i + 1)}
                      aria-pressed={!!on}
                      aria-label={`${a.label} i ${monthName(i + 1)}`}
                      className={`h-9 rounded-lg text-xs font-bold ring-1 ${on ? 'text-white ring-transparent' : 'bg-sunken text-muted ring-line'}`}
                      style={on ? { background: a.color } : undefined}
                    >
                      {m}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" variant="primary" className="flex-1">
          {existing ? 'Spara ändringar' : `Spara och lägg till i ${plan.year}`}
        </Button>
        {existing ? (
          <Button
            variant="danger"
            onClick={() => {
              if (confirm(`Ta bort ${existing.name}? Den försvinner också från alla planer och bäddar.`)) {
                remove(existing.id)
                onDone()
              }
            }}
          >
            Ta bort växten
          </Button>
        ) : (
          <Button variant="ghost" onClick={onDone}>
            Avbryt
          </Button>
        )}
      </div>
    </form>
  )
}
