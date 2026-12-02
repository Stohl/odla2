import { Fragment, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { Button, Field, NumberInput, PlantIcon, inputClass } from '../components/ui'
import { usePlanPlants, usePlantMap } from '../lib/catalog'
import { MIN_BED_CM, SNAP_CM, clamp, estimateCount, fitInGarden, formatMeters, snap } from '../lib/garden'
import { plantEmoji, plantTitle } from '../lib/plants'
import { useActivePlan, useStore } from '../lib/store'
import { goToTab } from '../lib/ui'
import type { Bed, Plan } from '../types'

type Rect = Pick<Bed, 'x' | 'y' | 'w' | 'h'>

export function GardenView() {
  const plan = useActivePlan()
  const addBed = useStore((s) => s.addBed)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = plan.beds.find((b) => b.id === selectedId) ?? null

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Trädgård</h1>
        <Button variant="primary" onClick={() => setSelectedId(addBed())}>
          <Icon name="plus" className="size-4" />
          Ny bädd
        </Button>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div>
          <GardenMap plan={plan} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
          <p className="mt-2 text-sm text-muted">
            {formatMeters(plan.garden.w)} × {formatMeters(plan.garden.h)}. Varje ruta är en halv meter. Dra bäddarna dit ni vill
            ha dem.
          </p>
        </div>

        <aside className="rounded-3xl bg-surface p-5 ring-1 ring-line">
          {selected ? (
            <BedEditor key={selected.id} bed={selected} plan={plan} onDone={() => setSelectedId(null)} />
          ) : (
            <GardenSettings plan={plan} onSelect={setSelectedId} />
          )}
        </aside>
      </div>
    </div>
  )
}

/* ---------------------------------- Kartan ---------------------------------- */

interface Drag {
  id: string
  mode: 'move' | 'resize'
  startX: number
  startY: number
  orig: Rect
  moved: boolean
  rect?: Rect
}

function GardenMap({
  plan,
  selectedId,
  onSelect,
}: {
  plan: Plan
  selectedId: string | null
  onSelect: (id: string | null) => void
}) {
  const updateBed = useStore((s) => s.updateBed)
  const plantMap = usePlantMap()
  const mapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [preview, setPreview] = useState<{ id: string; rect: Rect } | null>(null)
  const { w: GW, h: GH } = plan.garden

  /** Hur många cm en skärmpixel motsvarar just nu. */
  const cmPerPx = () => GW / (mapRef.current?.getBoundingClientRect().width || GW)

  const start = (e: React.PointerEvent, bed: Bed, mode: Drag['mode']) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      id: bed.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { x: bed.x, y: bed.y, w: bed.w, h: bed.h },
      moved: false,
    }
  }

  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const px = { x: e.clientX - d.startX, y: e.clientY - d.startY }
    if (!d.moved && Math.hypot(px.x, px.y) < 4) return
    d.moved = true
    const dx = px.x * cmPerPx()
    const dy = px.y * cmPerPx()
    const o = d.orig
    const rect =
      d.mode === 'move'
        ? fitInGarden({ ...o, x: o.x + dx, y: o.y + dy }, plan.garden)
        : { ...o, w: clamp(snap(o.w + dx), MIN_BED_CM, GW - o.x), h: clamp(snap(o.h + dy), MIN_BED_CM, GH - o.y) }
    d.rect = rect
    setPreview({ id: d.id, rect })
  }

  const end = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.moved && d.rect) updateBed(d.id, d.rect)
    else if (!d.moved && d.mode === 'move') onSelect(d.id === selectedId ? null : d.id)
    setPreview(null)
  }

  /** Piltangenter flyttar vald bädd, med Skift ändras storleken. */
  const onKey = (e: React.KeyboardEvent, bed: Bed) => {
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const dir = dirs[e.key]
    if (!dir) return
    e.preventDefault()
    const [dx, dy] = dir.map((v) => v * SNAP_CM)
    updateBed(bed.id, e.shiftKey ? { w: bed.w + dx, h: bed.h + dy } : { x: bed.x + dx, y: bed.y + dy })
  }

  const pct = (v: number, total: number) => `${(v / total) * 100}%`

  return (
    <div
      ref={mapRef}
      className="relative w-full overflow-hidden rounded-2xl bg-leaf-soft ring-1 ring-line"
      style={{
        aspectRatio: `${GW} / ${GH}`,
        backgroundImage:
          'linear-gradient(to right, color-mix(in srgb, var(--color-leaf) 14%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--color-leaf) 14%, transparent) 1px, transparent 1px)',
        backgroundSize: `${(50 / GW) * 100}% ${(50 / GH) * 100}%`,
      }}
      onPointerDown={() => onSelect(null)}
      role="group"
      aria-label="Trädgårdskarta"
    >
      {plan.beds.map((bed) => {
        const r = preview?.id === bed.id ? preview.rect : bed
        const sel = bed.id === selectedId
        const plants = bed.plantIds.map((id) => plantMap.get(id)).filter((p) => !!p)
        return (
          <Fragment key={bed.id}>
            <div
              role="button"
              tabIndex={0}
              aria-pressed={sel}
              aria-label={`${bed.name}, ${r.w} × ${r.h} cm${plants.length ? `, ${plants.map((p) => p.name).join(', ')}` : ''}`}
              onPointerDown={(e) => start(e, bed, 'move')}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), onSelect(sel ? null : bed.id))
                else onKey(e, bed)
              }}
              className={`absolute cursor-grab touch-none overflow-hidden rounded-lg border-2 bg-soil-soft p-1 select-none active:cursor-grabbing ${
                sel ? 'z-10 border-leaf shadow-lg' : 'border-soil'
              }`}
              style={{ left: pct(r.x, GW), top: pct(r.y, GH), width: pct(r.w, GW), height: pct(r.h, GH) }}
            >
              <span className="block truncate text-xs leading-tight font-bold">{bed.name}</span>
              <span className="block text-sm leading-tight break-all">{plants.map((p) => plantEmoji(p)).join('')}</span>
            </div>
            {sel && (
              // Handtaget sitter utanför bäddens hörn så att det inte täcker innehållet.
              <span
                className="absolute z-20 grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize touch-none place-items-center"
                style={{ left: pct(r.x + r.w, GW), top: pct(r.y + r.h, GH) }}
                onPointerDown={(e) => start(e, bed, 'resize')}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                aria-hidden="true"
                title="Dra för att ändra storlek"
              >
                <span className="size-4 rounded-full border-2 border-surface bg-leaf shadow" />
              </span>
            )}
          </Fragment>
        )
      })}

      {plan.beds.length === 0 && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted">Lägg till en bädd för att börja.</p>
      )}
    </div>
  )
}

/* -------------------------------- Sidopanelen ------------------------------- */

function BedEditor({ bed, plan, onDone }: { bed: Bed; plan: Plan; onDone: () => void }) {
  const updateBed = useStore((s) => s.updateBed)
  const deleteBed = useStore((s) => s.deleteBed)
  const toggleBedPlant = useStore((s) => s.toggleBedPlant)
  const planPlants = usePlanPlants(plan)
  const [name, setName] = useState(bed.name)

  return (
    <div className="space-y-5">
      <Field label="Namn">
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && updateBed(bed.id, { name: name.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </Field>

      <div>
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <Field label="Bredd (cm)">
            <NumberInput value={bed.w} min={MIN_BED_CM} onCommit={(w) => updateBed(bed.id, { w })} />
          </Field>
          <Field label="Längd (cm)">
            <NumberInput value={bed.h} min={MIN_BED_CM} onCommit={(h) => updateBed(bed.id, { h })} />
          </Field>
          <button
            type="button"
            onClick={() => updateBed(bed.id, { w: bed.h, h: bed.w })}
            className="grid size-11 place-items-center rounded-full ring-1 ring-line hover:bg-sunken"
            aria-label="Vrid bädden"
            title="Vrid"
          >
            <Icon name="rotate" />
          </button>
        </div>
      </div>

      <div>
        <p className="font-bold">Växer här</p>
        {planPlants.length === 0 ? (
          <div className="mt-2 text-muted">
            <p>Välj först vilka växter ni ska odla {plan.year}.</p>
            <Button className="mt-3" onClick={() => goToTab('vaxter')}>
              Välj växter
            </Button>
          </div>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {planPlants.map((p) => {
              const on = bed.plantIds.includes(p.id)
              const n = on ? estimateCount(bed, p, bed.plantIds.length) : null
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => toggleBedPlant(bed.id, p.id)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 transition ${
                      on ? 'bg-leaf-soft ring-leaf' : 'ring-line hover:bg-sunken'
                    }`}
                  >
                    <PlantIcon plant={p} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{plantTitle(p)}</span>
                      {n !== null && <span className="block text-sm text-muted">Plats för ungefär {n} st</span>}
                    </span>
                    {on && <Icon name="check" className="size-5 text-leaf" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button variant="primary" className="flex-1" onClick={onDone}>
          Klar
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            if (confirm(`Ta bort ${bed.name}?`)) {
              deleteBed(bed.id)
              onDone()
            }
          }}
        >
          <Icon name="trash" className="size-4" />
          Ta bort
        </Button>
      </div>
    </div>
  )
}

function GardenSettings({ plan, onSelect }: { plan: Plan; onSelect: (id: string) => void }) {
  const setGardenSize = useStore((s) => s.setGardenSize)
  const plantMap = usePlantMap()

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-lg font-semibold">Trädgårdens storlek</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Field label="Bredd (m)">
            <NumberInput value={plan.garden.w / 100} min={1} onCommit={(m) => setGardenSize(m * 100, plan.garden.h)} />
          </Field>
          <Field label="Längd (m)">
            <NumberInput value={plan.garden.h / 100} min={1} onCommit={(m) => setGardenSize(plan.garden.w, m * 100)} />
          </Field>
        </div>
      </div>

      <div>
        <p className="font-display text-lg font-semibold">Bäddar</p>
        {plan.beds.length === 0 ? (
          <p className="mt-1 text-muted">Inga bäddar än. En pallkrage är 120 × 80 cm.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {plan.beds.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => onSelect(b.id)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 ring-line hover:bg-sunken"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{b.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {b.plantIds.length
                        ? b.plantIds
                            .map((id) => plantMap.get(id)?.name)
                            .filter(Boolean)
                            .join(', ')
                        : 'Tom'}
                    </span>
                  </span>
                  <span className="text-sm text-muted">
                    {b.w} × {b.h}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
