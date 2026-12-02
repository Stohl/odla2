import { startKeys } from '../lib/calendar'
import { useStore } from '../lib/store'
import { formatDate, todayIso } from '../lib/userData'
import type { Plant, Sowing } from '../types'
import { Icon } from './Icon'

/** "Sått" för det som sås, "Planterat" för lök, knölar och plantor. */
export const startWord = (plant: Plant) => (isSown(plant) ? 'Sått' : 'Planterat')
const isSown = (plant: Plant) => ['sowIndoors', 'sowOutdoors', 'sow'].includes(startKeys(plant)[0])

/** "15/3" – kort, så att växtens namn får plats bredvid. */
const shortDate = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number)
  return `${d}/${m}`
}

/**
 * Bocka av att vi har sått (eller planterat) något i år.
 * Bockar man ur samma dag tas sådden bort direkt, annars frågar appen först.
 */
export function SowToggle({ plant, sowings, season }: { plant: Plant; sowings: Sowing[]; season: number }) {
  const logSowing = useStore((s) => s.logSowing)
  const removeSowing = useStore((s) => s.removeSowing)
  const last = sowings[sowings.length - 1]
  const word = startWord(plant)

  const toggle = () => {
    if (!last) return logSowing(plant.id)
    if (
      last.date === todayIso() ||
      confirm(`Ta bort att ni har ${word.toLowerCase()} ${plant.name} ${formatDate(last.date, season)}?`)
    ) {
      removeSowing(last.id)
    }
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={!!last}
      onClick={toggle}
      className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition ${
        last ? 'bg-leaf text-leaf-ink' : 'bg-sunken text-ink ring-1 ring-line hover:bg-leaf-soft'
      }`}
    >
      {last ? (
        <Icon name="check" className="size-4" />
      ) : (
        <span className="size-4 rounded-full border-2 border-current opacity-60" />
      )}
      {last ? `${word} ${shortDate(last.date)}` : word}
      {last && <span className="sr-only">, {formatDate(last.date, season)}</span>}
    </button>
  )
}
