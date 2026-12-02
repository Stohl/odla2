import { useMemo } from 'react'
import { Legend, MonthHeader, MonthStrip } from '../components/MonthStrip'
import { Badge, Button, PlantIcon } from '../components/ui'
import { capitalize, groupTasks, monthName, nextNewTasks, tasksForMonth, type Task } from '../lib/calendar'
import { usePlanPlants } from '../lib/catalog'
import { plantTitle } from '../lib/plants'
import { useActivePlan } from '../lib/store'
import { currentMonth, goToTab, useUi } from '../lib/ui'

export function NowView() {
  const plan = useActivePlan()
  const plants = usePlanPlants(plan)
  const month = currentMonth()

  const now = useMemo(() => groupTasks(tasksForMonth(plants, month)), [plants, month])
  const next = useMemo(() => nextNewTasks(plants, month), [plants, month])

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-5xl font-semibold tracking-tight md:text-6xl">{capitalize(monthName(month))}</h1>

      {plants.length === 0 ? (
        <section className="mt-6 rounded-3xl bg-surface p-6 ring-1 ring-line">
          <p className="font-display text-xl font-semibold">Vad vill ni odla {plan.year}?</p>
          <p className="mt-1 text-muted">
            Välj några växter, så visar Knopp vad ni kan göra varje månad. Det går bra att börja med en eller två.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => goToTab('vaxter')}>
            Välj växter
          </Button>
        </section>
      ) : now.length === 0 ? (
        <p className="mt-3 text-lg text-muted">Inget att så eller skörda just nu. Njut av vilan!</p>
      ) : (
        <section className="mt-5 overflow-hidden rounded-3xl bg-surface ring-1 ring-line" aria-label="Det här kan ni göra nu">
          {now.map((g) => (
            <TaskGroup key={g.activity.key} label={g.activity.label} color={g.activity.color} tasks={g.tasks} />
          ))}
        </section>
      )}

      {next && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold">Härnäst i {monthName(next.month)}</h2>
          <ul className="mt-2 space-y-1">
            {groupTasks(next.tasks).map((g) => (
              <li key={g.activity.key} className="flex gap-2">
                <span className="mt-2 h-2 w-4 shrink-0 rounded-full" style={{ background: g.activity.color }} />
                <span>
                  <span className="font-bold">{g.activity.label}:</span> {g.tasks.map((t) => t.plant.name).join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plants.length > 0 && <YearOverview />}
    </div>
  )
}

function TaskGroup({ label, color, tasks }: { label: string; color: string; tasks: Task[] }) {
  const openPlant = useUi((s) => s.openPlant)
  return (
    <div className="border-b border-line last:border-b-0">
      <h2 className="flex items-center gap-2 px-5 pt-4 font-display text-lg font-semibold">
        <span className="h-3 w-6 rounded-full" style={{ background: color }} />
        {label}
      </h2>
      <ul className="pb-2">
        {tasks.map((t) => (
          <li key={t.plant.id}>
            <button
              type="button"
              onClick={() => openPlant(t.plant.id)}
              className="flex w-full items-center gap-3 px-5 py-2 text-left hover:bg-sunken"
            >
              <PlantIcon plant={t.plant} size="sm" />
              <span className="min-w-0 flex-1 truncate">{plantTitle(t.plant)}</span>
              {t.lastChance && <Badge tone="sun">Sista månaden</Badge>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Hela årets växter i en överblick, en rad per växt. */
function YearOverview() {
  const plan = useActivePlan()
  const plants = usePlanPlants(plan)
  const openPlant = useUi((s) => s.openPlant)
  const month = currentMonth()
  const used = Array.from(new Set(plants.flatMap((p) => Object.keys(p.calendar))))

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold">Hela {plan.year}</h2>
      <div className="mt-2">
        <Legend only={used} />
      </div>
      <div className="mt-4 rounded-3xl bg-surface p-4 ring-1 ring-line">
        <div className="grid grid-cols-[minmax(6.5rem,9rem)_1fr] items-center gap-x-3">
          <span />
          <MonthHeader currentMonth={month} />
        </div>
        <ul>
          {plants.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => openPlant(p.id)}
                className="grid w-full grid-cols-[minmax(6.5rem,9rem)_1fr] items-center gap-x-3 rounded-xl py-2 text-left hover:bg-sunken"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <PlantIcon plant={p} size="sm" />
                  <span className="truncate text-sm font-bold">{p.name}</span>
                </span>
                <MonthStrip plant={p} size="md" currentMonth={month} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
