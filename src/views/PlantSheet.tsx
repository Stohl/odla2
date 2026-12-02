import { MonthStrip } from '../components/MonthStrip'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { Badge, Button, PlantIcon } from '../components/ui'
import { ACTIVITIES, describeMonths } from '../lib/calendar'
import { usePlantMap } from '../lib/catalog'
import { DIFFICULTY_LABEL, SUN_LABEL, plantTitle } from '../lib/plants'
import { useActivePlan, useStore } from '../lib/store'
import { currentMonth, useUi } from '../lib/ui'
import type { Plant } from '../types'

const kr = (n: number) => n.toLocaleString('sv-SE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' kr'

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
    plant.germinationDays && ['Gror på', `${plant.germinationDays.min}–${plant.germinationDays.max} dagar`],
    plant.daysToHarvest && ['Skörd', `ca ${plant.daysToHarvest} dagar efter sådd`],
  ].filter((f): f is [string, string] => !!f)

  return (
    <div className="space-y-6">
      {(plant.difficulty || plant.sun || plant.custom) && (
        <div className="flex flex-wrap gap-2">
          {plant.difficulty && (
            <Badge tone={plant.difficulty === 'lätt' ? 'leaf' : 'plain'}>{DIFFICULTY_LABEL[plant.difficulty]}</Badge>
          )}
          {plant.sun && <Badge>{SUN_LABEL[plant.sun]}</Badge>}
          {plant.custom && <Badge>Egen växt</Badge>}
          {plant.custom && <EditButton id={plant.id} />}
        </div>
      )}

      {plant.description && <p className="leading-relaxed">{plant.description}</p>}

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

      {plant.offers && plant.offers.length > 0 && (
        <section>
          <h3 className="mb-2 font-display text-lg font-semibold">Köp fröer</h3>
          <ul className="space-y-2">
            {plant.offers.map((o) => (
              <li key={o.url}>
                <a
                  href={o.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-line hover:bg-sunken"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{o.retailer}</span>
                    <span className="block text-sm text-muted">
                      {[o.seedCount && `ca ${o.seedCount} frön`, o.inStock === false && 'slut i lager']
                        .filter(Boolean)
                        .join(', ') || 'Till butiken'}
                    </span>
                  </span>
                  {o.priceSek && <span className="font-bold">{kr(o.priceSek)}</span>}
                  <Icon name="external" className="size-4 text-muted" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Footer({ plant }: { plant: Plant }) {
  const plan = useActivePlan()
  const togglePlant = useStore((s) => s.togglePlant)
  const added = plan.plantIds.includes(plant.id)
  return (
    <>
      {added ? (
        <>
          <p className="flex flex-1 items-center gap-2 font-bold whitespace-nowrap text-leaf">
            <Icon name="check" className="size-5" />
            Med i {plan.year}
          </p>
          <Button variant="ghost" onClick={() => togglePlant(plant.id)}>
            Ta bort från {plan.year}
          </Button>
        </>
      ) : (
        <Button variant="primary" className="flex-1" onClick={() => togglePlant(plant.id)}>
          <Icon name="plus" className="size-4" />
          Lägg till i {plan.year}
        </Button>
      )}
    </>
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
