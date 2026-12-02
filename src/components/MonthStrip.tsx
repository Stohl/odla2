import { Fragment } from 'react'
import type { Plant } from '../types'
import { ACTIVITIES, MONTH_INITIALS, describeMonths, monthRuns } from '../lib/calendar'

/**
 * Remsan med årets tolv månader, som på baksidan av en fröpåse.
 * En rad per moment som växten har (så inne, så ute, …).
 * Innevarande månad markeras med ett tunt streck.
 */
export function MonthStrip({
  plant,
  size = 'sm',
  currentMonth,
  showLabels = false,
}: {
  plant: Plant
  size?: 'sm' | 'md' | 'lg'
  currentMonth?: number
  showLabels?: boolean
}) {
  const lanes = ACTIVITIES.filter((a) => plant.calendar[a.key]?.length)
  const laneH = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }[size]
  const laneGap = { sm: 'mt-0.5', md: 'mt-1', lg: 'mt-2' }[size]

  if (lanes.length === 0) return <p className="text-sm text-muted">Ingen kalender</p>

  const bars = (a: (typeof lanes)[number]) => (
    <div className={`relative ${laneH}`}>
      {size === 'sm' ? (
        <div className="absolute inset-0 rounded-full bg-sunken" />
      ) : (
        <div className="absolute inset-0 grid grid-cols-12">
          {MONTH_INITIALS.map((_, i) => (
            <span key={i} className="mx-px rounded-full bg-sunken" />
          ))}
        </div>
      )}
      {monthRuns(plant.calendar[a.key]).map((r) => (
        <span
          key={r.start}
          className="absolute inset-y-0 rounded-full"
          style={{
            left: `calc(${((r.start - 1) / 12) * 100}% + 1px)`,
            width: `calc(${((r.end - r.start + 1) / 12) * 100}% - 2px)`,
            background: a.color,
          }}
        />
      ))}
    </div>
  )

  if (!showLabels) {
    return (
      <div
        className="relative"
        role="img"
        aria-label={lanes.map((a) => `${a.label} ${describeMonths(plant.calendar[a.key])}`).join('. ')}
      >
        {lanes.map((a, i) => (
          <div key={a.key} className={i > 0 ? laneGap : ''}>
            {bars(a)}
          </div>
        ))}
        {currentMonth && <NowLine month={currentMonth} />}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
      <span />
      <MonthHeader currentMonth={currentMonth} />
      {lanes.map((a) => (
        <Fragment key={a.key}>
          <span className="text-sm whitespace-nowrap">{a.label}</span>
          <div className="relative" role="img" aria-label={`${a.label} ${describeMonths(plant.calendar[a.key])}`}>
            {bars(a)}
            {currentMonth && <NowLine month={currentMonth} extend />}
          </div>
        </Fragment>
      ))}
    </div>
  )
}

/** Tunt streck mitt i innevarande månad. */
function NowLine({ month, extend = false }: { month: number; extend?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute w-0.5 -translate-x-1/2 rounded-full bg-ink/70 ${extend ? '-inset-y-1' : '-inset-y-0.5'}`}
      style={{ left: `${((month - 0.5) / 12) * 100}%` }}
    />
  )
}

export function MonthHeader({ currentMonth }: { currentMonth?: number }) {
  return (
    <div className="grid grid-cols-12 text-center text-xs text-muted" aria-hidden="true">
      {MONTH_INITIALS.map((m, i) => (
        <span key={i} className={i + 1 === currentMonth ? 'font-bold text-ink' : ''}>
          {m}
        </span>
      ))}
    </div>
  )
}

/** Teckenförklaring för färgerna. */
export function Legend({ only }: { only?: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {ACTIVITIES.filter((a) => !only || only.includes(a.key)).map((a) => (
        <li key={a.key} className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full" style={{ background: a.color }} />
          {a.label}
        </li>
      ))}
    </ul>
  )
}
