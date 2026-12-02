import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { Button, Field, NumberInput, inputClass } from '../components/ui'
import { useActivePlan, useStore } from '../lib/store'
import { useUi } from '../lib/ui'
import { nextPlanName, planLabel, sortPlans } from '../lib/userData'
import type { Plan } from '../types'

const countText = (p: Plan) => {
  const plants = p.plantIds.length === 1 ? '1 växt' : `${p.plantIds.length} växter`
  const beds = p.beds.length === 1 ? '1 bädd' : `${p.beds.length} bäddar`
  return `${plants}, ${beds}`
}

/** Byt mellan år och varianter, eller skapa en ny plan. */
export function PlansSheet() {
  const open = useUi((s) => s.sheet === 'plans')
  const closeAll = useUi((s) => s.closeAll)
  const plans = useStore((s) => s.plans)
  const active = useActivePlan()
  const setActivePlan = useStore((s) => s.setActivePlan)
  const createPlan = useStore((s) => s.createPlan)

  const nextYear = Math.max(...plans.map((p) => p.year)) + 1

  return (
    <Sheet open={open} onClose={closeAll} title="Planer">
      <ul className="space-y-1.5" role="radiogroup" aria-label="Välj plan">
        {sortPlans(plans).map((p) => {
          const on = p.id === active.id
          return (
            <li key={p.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => (setActivePlan(p.id), closeAll())}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 ${
                  on ? 'bg-leaf-soft ring-leaf' : 'ring-line hover:bg-sunken'
                }`}
              >
                <span className="font-display text-2xl font-semibold">{p.year}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{p.name}</span>
                  <span className="block text-sm text-muted">{countText(p)}</span>
                </span>
                {on && <Icon name="check" className="size-5 text-leaf" />}
              </button>
            </li>
          )
        })}
      </ul>

      <section className="mt-6 space-y-2">
        <h3 className="font-display text-lg font-semibold">Ny plan</h3>
        <NewPlanButton
          title={`Testa en variant av ${planLabel(active, plans)}`}
          text={`Kopierar växter och bäddar till ${nextPlanName(plans, active.year)}, så kan ni jämföra.`}
          onClick={() => (createPlan({ year: active.year, copyFromId: active.id }), closeAll())}
        />
        <NewPlanButton
          title={`Planera ${nextYear}`}
          text="Samma bäddar som nu, men inga växter valda än."
          onClick={() => (createPlan({ year: nextYear, name: 'Plan A', copyFromId: active.id, copy: 'beds' }), closeAll())}
        />
      </section>

      {/* key: formuläret börjar om när man byter plan */}
      <EditPlan key={active.id} plan={active} canDelete={plans.length > 1} />
    </Sheet>
  )
}

function NewPlanButton({ title, text, onClick }: { title: string; text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 ring-line hover:bg-sunken"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken ring-1 ring-line">
        <Icon name="plus" className="size-4" />
      </span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </button>
  )
}

function EditPlan({ plan, canDelete }: { plan: Plan; canDelete: boolean }) {
  const updatePlan = useStore((s) => s.updatePlan)
  const deletePlan = useStore((s) => s.deletePlan)
  const [name, setName] = useState(plan.name)

  return (
    <section className="mt-6 space-y-3 border-t border-line pt-5">
      <h3 className="font-display text-lg font-semibold">Ändra vald plan</h3>
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <Field label="Namn">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => updatePlan(plan.id, { name })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
        </Field>
        <Field label="År">
          <NumberInput value={plan.year} min={1900} onCommit={(year) => updatePlan(plan.id, { year })} />
        </Field>
      </div>
      {canDelete && (
        <Button
          variant="danger"
          className="-ml-4"
          onClick={() =>
            confirm(`Ta bort ${plan.year}, ${plan.name}? Växtvalen och bäddarna i planen försvinner.`) && deletePlan(plan.id)
          }
        >
          <Icon name="trash" className="size-4" />
          Ta bort planen
        </Button>
      )}
    </section>
  )
}
