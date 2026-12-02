import { useMemo } from 'react'
import { Icon } from '../components/Icon'
import { Legend, MonthHeader, MonthStrip } from '../components/MonthStrip'
import { SowToggle } from '../components/SowToggle'
import { Badge, Button, PlantIcon } from '../components/ui'
import { capitalize, groupTasks, monthName, nextNewTasks, tasksForMonth, type Task } from '../lib/calendar'
import { useGardenPlants, useSeasonSowings } from '../lib/catalog'
import { plantTitle } from '../lib/plants'
import { useActivePlan } from '../lib/store'
import { currentMonth, goToTab, useUi } from '../lib/ui'
import type { Sowing } from '../types'

export function NowView() {
  const plan = useActivePlan()
  const plants = useGardenPlants()
  const sown = useSeasonSowings()
  const month = currentMonth()
  const started = useMemo(() => new Set(sown.keys()), [sown])

  const now = useMemo(() => groupTasks(tasksForMonth(plants, month, started)), [plants, month, started])
  const next = useMemo(() => nextNewTasks(plants, month, started), [plants, month, started])

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-5xl font-semibold tracking-tight md:text-6xl">{capitalize(monthName(month))}</h1>

      {plants.length === 0 ? (
        <section className="mt-6 rounded-3xl bg-surface p-6 ring-1 ring-line">
          <p className="font-display text-xl font-semibold">Vilka fröer har ni hemma?</p>
          <p className="mt-1 text-muted">
            Lägg dem i förrådet, så visar Knopp vad ni kan så varje månad. Bocka av det ni sår, så påminner Knopp om resten.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => goToTab('vaxter')}>
            Lägg till fröer
          </Button>
        </section>
      ) : now.length === 0 ? (
        <p className="mt-3 text-lg text-muted">Inget att så eller skörda just nu. Njut av vilan!</p>
      ) : (
        <section className="mt-5 overflow-hidden rounded-3xl bg-surface ring-1 ring-line" aria-label="Det här kan ni göra nu">
          {now.map((g) => (
            <TaskGroup
              key={g.activity.key}
              label={g.activity.label}
              color={g.activity.color}
              tasks={g.tasks}
              sown={sown}
              season={plan.year}
            />
          ))}
        </section>
      )}

      {next && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold">Härnäst i {monthName(next.month)}</h2>
          {next.tasks.some((t) => t.isStart) && (
            <p className="text-muted">Det går bra att börja tidigare om ni vill. Bocka av när ni har gjort det.</p>
          )}
          <div className="mt-3 overflow-hidden rounded-3xl ring-1 ring-line">
            {groupTasks(next.tasks).map((g) => (
              <TaskGroup
                key={g.activity.key}
                label={g.activity.label}
                color={g.activity.color}
                tasks={g.tasks}
                sown={sown}
                season={plan.year}
                hideLastChance
              />
            ))}
          </div>
        </section>
      )}

      {plants.length > 0 && <YearOverview />}
    </div>
  )
}

function TaskGroup({
  label,
  color,
  tasks,
  sown,
  season,
  hideLastChance = false,
}: {
  label: string
  color: string
  tasks: Task[]
  sown: Map<string, Sowing[]>
  season: number
  /** "Sista månaden" gäller bara nu, inte under härnäst. */
  hideLastChance?: boolean
}) {
  const openPlant = useUi((s) => s.openPlant)
  // Det som redan är gjort hamnar sist.
  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done))
  return (
    <div className="border-b border-line last:border-b-0">
      <h2 className="flex items-center gap-2 px-5 pt-4 font-display text-lg font-semibold">
        <span className="h-3 w-6 rounded-full" style={{ background: color }} />
        {label}
      </h2>
      <ul className="pb-2">
        {sorted.map((t) => (
          <li key={t.plant.id} className="flex items-center gap-2 pr-3 hover:bg-sunken">
            <button
              type="button"
              onClick={() => openPlant(t.plant.id)}
              className="flex min-w-0 flex-1 items-center gap-3 py-2 pl-5 text-left"
            >
              <PlantIcon plant={t.plant} size="sm" />
              <span className={`min-w-0 flex-1 truncate ${t.done ? 'text-muted' : ''}`}>{plantTitle(t.plant)}</span>
              {t.lastChance && !t.done && !hideLastChance && <Badge tone="sun">Sista månaden</Badge>}
            </button>
            {t.isStart && <SowToggle plant={t.plant} sowings={sown.get(t.plant.id) ?? []} season={season} />}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Hela årets växter i en överblick, en rad per växt. */
function YearOverview() {
  const plan = useActivePlan()
  const plants = useGardenPlants()
  const sown = useSeasonSowings()
  const openPlant = useUi((s) => s.openPlant)
  const month = currentMonth()
  const used = Array.from(new Set(plants.flatMap((p) => Object.keys(p.calendar))))

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold">Hela {plan.year}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Legend only={used} />
        <span className="flex items-center gap-1 text-sm text-muted">
          <Icon name="check" className="size-4 text-leaf" /> Sått eller planterat
        </span>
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
                  {sown.has(p.id) && (
                    <>
                      <Icon name="check" className="size-4 shrink-0 text-leaf" />
                      <span className="sr-only">sått</span>
                    </>
                  )}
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
