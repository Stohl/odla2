import { useState } from 'react'
import { Icon } from '../components/Icon'
import { MonthStrip } from '../components/MonthStrip'
import { Sheet } from '../components/Sheet'
import { startWord } from '../components/SowToggle'
import { Badge, Button, PlantIcon, inputClass } from '../components/ui'
import { ACTIVITIES, capitalize, describeMonths } from '../lib/calendar'
import { usePlantMap, useSeasonSowings } from '../lib/catalog'
import { PRODUCT_TYPE_LABEL, SUN_LABEL, plantTitle } from '../lib/plants'
import { useActivePlan, useStore } from '../lib/store'
import { currentMonth, useUi } from '../lib/ui'
import { formatDate, todayIso } from '../lib/userData'
import type { Plant } from '../types'

export function PlantSheet() {
  const plantId = useUi((s) => s.plantId)
  const closeAll = useUi((s) => s.closeAll)
  const plant = usePlantMap().get(plantId ?? '')

  return (
    <Sheet
      open={!!plant}
      onClose={closeAll}
      title={
        plant && (
          <div className="flex items-center gap-3">
            <PlantIcon plant={plant} size="lg" />
            <div className="min-w-0">
              <h2 className="font-display text-2xl leading-tight font-semibold">{plantTitle(plant)}</h2>
              {plant.latinName && <p className="text-muted italic">{plant.latinName}</p>}
            </div>
          </div>
        )
      }
      footer={plant && <Footer plant={plant} />}
    >
      {plant && <Details plant={plant} />}
    </Sheet>
  )
}

function Details({ plant }: { plant: Plant }) {
  const facts = [
    plant.spacingCm && [
      'Avstånd',
      `${plant.spacingCm} cm mellan plantorna${plant.rowSpacingCm ? `, ${plant.rowSpacingCm} cm mellan raderna` : ''}`,
    ],
    plant.heightCm && ['Höjd', `ca ${plant.heightCm} cm`],
    plant.sowingDepthCm && ['Sådjup', `${plant.sowingDepthCm.toLocaleString('sv-SE')} cm`],
    plant.germinationDays && ['Gror på', `${plant.germinationDays.min}–${plant.germinationDays.max} dagar`],
    plant.daysToHarvest && ['Skörd', `ca ${plant.daysToHarvest} dagar efter sådd`],
  ].filter((f): f is [string, string] => !!f)

  const type = plant.productType && plant.productType !== 'frö' ? PRODUCT_TYPE_LABEL[plant.productType] : null

  return (
    <div className="space-y-6">
      {(type || plant.sun || plant.custom) && (
        <div className="flex flex-wrap items-center gap-2">
          {type && <Badge>{type}</Badge>}
          {plant.sun && <Badge>{SUN_LABEL[plant.sun]}</Badge>}
          {plant.custom && <Badge>Egen växt</Badge>}
          {plant.custom && <EditButton id={plant.id} />}
        </div>
      )}

      {plant.retailer && (
        <a
          href={plant.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-line hover:bg-sunken"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Från {plant.retailer}</span>
            {plant.productName && <span className="block text-sm text-muted">{plant.productName}</span>}
          </span>
          {plant.url && <Icon name="external" className="size-4 shrink-0 text-muted" />}
        </a>
      )}

      {plant.description && <p className="leading-relaxed">{plant.description}</p>}

      <SowingLog plant={plant} />

      <section>
        <h3 className="mb-3 font-display text-lg font-semibold">När</h3>
        <MonthStrip plant={plant} size="lg" showLabels currentMonth={currentMonth()} />
        <dl className="mt-3 space-y-0.5 text-sm text-muted">
          {ACTIVITIES.filter((a) => plant.calendar[a.key]?.length).map((a) => (
            <div key={a.key}>
              <dt className="inline">{a.label}: </dt>
              <dd className="inline">{describeMonths(plant.calendar[a.key])}</dd>
            </div>
          ))}
        </dl>
      </section>

      {facts.length > 0 && (
        <section>
          <h3 className="mb-2 font-display text-lg font-semibold">Bra att veta</h3>
          <dl className="divide-y divide-line rounded-2xl bg-sunken px-4">
            {facts.map(([k, v]) => (
              <div key={k} className="flex gap-4 py-2.5">
                <dt className="w-20 shrink-0 text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  )
}

function Footer({ plant }: { plant: Plant }) {
  const inPantry = useStore((s) => s.pantry.includes(plant.id))
  const togglePantry = useStore((s) => s.togglePantry)
  const logSowing = useStore((s) => s.logSowing)
  const sowings = useSeasonSowings().get(plant.id) ?? []
  const word = startWord(plant)
  const today = sowings.some((s) => s.date === todayIso())
  return (
    <>
      <Button variant="primary" className="flex-1" disabled={today} onClick={() => logSowing(plant.id)}>
        <Icon name="check" className="size-4" />
        {today ? `${word} idag` : word === 'Sått' ? 'Vi sådde idag' : 'Vi planterade idag'}
      </Button>
      <Button aria-pressed={inPantry} onClick={() => togglePantry(plant.id)}>
        <Icon name={inPantry ? 'check' : 'plus'} className="size-4" />
        {inPantry ? 'I förrådet' : 'Lägg i förrådet'}
      </Button>
    </>
  )
}

/** När vi har sått eller planterat växten i år, och möjlighet att ange ett annat datum. */
function SowingLog({ plant }: { plant: Plant }) {
  const season = useActivePlan().year
  const sowings = useSeasonSowings().get(plant.id) ?? []
  const logSowing = useStore((s) => s.logSowing)
  const removeSowing = useStore((s) => s.removeSowing)
  const [date, setDate] = useState<string | null>(null)
  const word = startWord(plant)

  return (
    <section>
      <h3 className="mb-2 font-display text-lg font-semibold">
        {word} {season}
      </h3>
      {sowings.length === 0 ? (
        <p className="text-muted">Inte än. Tryck på knappen längst ner när ni har {word.toLowerCase()}.</p>
      ) : (
        <ul className="space-y-1">
          {sowings.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <Icon name="check" className="size-5 text-leaf" />
              <span className="flex-1">{capitalize(formatDate(s.date, season))}</span>
              <button
                type="button"
                onClick={() => removeSowing(s.id)}
                className="rounded-full px-3 py-1 text-sm text-muted hover:bg-sunken hover:text-ink"
              >
                Ta bort
              </button>
            </li>
          ))}
        </ul>
      )}
      {date === null ? (
        <button
          type="button"
          onClick={() => setDate(todayIso())}
          className="mt-2 text-sm font-bold text-leaf underline underline-offset-4"
        >
          {sowings.length ? 'Lägg till ett datum till' : 'Det var en annan dag'}
        </button>
      ) : (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (/^\d{4}-\d{2}-\d{2}$/.test(date)) logSowing(plant.id, date)
            setDate(null)
          }}
        >
          <label className="block">
            <span className="mb-1 block text-sm font-bold">Datum</span>
            <input
              type="date"
              className={inputClass}
              value={date}
              max={todayIso()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>
          <Button type="submit" variant="primary">
            Spara
          </Button>
          <Button variant="ghost" onClick={() => setDate(null)}>
            Avbryt
          </Button>
        </form>
      )}
    </section>
  )
}

function EditButton({ id }: { id: string }) {
  const openEditor = useUi((s) => s.openEditor)
  return (
    <button
      type="button"
      onClick={() => openEditor(id)}
      className="px-1 text-sm font-bold text-leaf underline underline-offset-4"
    >
      Ändra växten
    </button>
  )
}
