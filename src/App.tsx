import { useEffect } from 'react'
import { Icon } from './components/Icon'
import { Button } from './components/ui'
import { useCatalog } from './lib/catalog'
import { useActivePlan, useStore } from './lib/store'
import { TABS, useTab, useUi, type TabKey } from './lib/ui'
import { planLabel } from './lib/userData'
import { GardenView } from './views/GardenView'
import { NowView } from './views/NowView'
import { PlantEditor } from './views/PlantEditor'
import { PlantSheet } from './views/PlantSheet'
import { PlansSheet } from './views/PlansSheet'
import { PlantsView } from './views/PlantsView'
import { SettingsSheet } from './views/SettingsSheet'

export default function App() {
  const [tab, setTab] = useTab()
  const status = useCatalog((s) => s.status)
  const load = useCatalog((s) => s.load)

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="min-h-dvh pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-10">
      <Header tab={tab} setTab={setTab} />

      <main className="mx-auto w-full max-w-5xl px-4 pt-4 md:pt-8">
        {status === 'loading' && <p className="py-16 text-center text-muted">Hämtar växter…</p>}
        {status === 'error' && <LoadError onRetry={load} />}
        {status === 'ready' && (
          <>
            {tab === 'nu' && <NowView />}
            {tab === 'vaxter' && <PlantsView />}
            {tab === 'tradgard' && <GardenView />}
          </>
        )}
      </main>

      <TabBar tab={tab} setTab={setTab} />

      <PlantSheet />
      <PlantEditor />
      <PlansSheet />
      <SettingsSheet />
    </div>
  )
}

function Header({ tab, setTab }: { tab: TabKey; setTab: (t: TabKey) => void }) {
  const plan = useActivePlan()
  const plans = useStore((s) => s.plans)
  const openSheet = useUi((s) => s.openSheet)

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-page/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
        <a href="#/nu" className="flex items-center gap-2 font-display text-2xl font-semibold text-leaf">
          <img src={`${import.meta.env.BASE_URL}knopp.svg`} alt="" className="size-8" />
          Knopp
        </a>

        <nav className="ml-6 hidden gap-1 md:flex" aria-label="Huvudmeny">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={tab === t.key ? 'page' : undefined}
              className={`flex items-center gap-2 rounded-full px-4 py-2 font-bold ${
                tab === t.key ? 'bg-leaf-soft text-ink' : 'text-muted hover:bg-sunken hover:text-ink'
              }`}
            >
              <Icon name={t.icon} />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => openSheet('plans')}
            className="flex min-h-11 items-center gap-1 rounded-full bg-surface px-4 font-display text-lg font-semibold ring-1 ring-line hover:bg-sunken"
            aria-label={`Odlingsår ${planLabel(plan, plans)}. Byt plan`}
          >
            {planLabel(plan, plans)}
            <Icon name="chevron" className="size-4 text-muted" />
          </button>
          <button
            type="button"
            onClick={() => openSheet('settings')}
            className="grid size-11 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
            aria-label="Säkerhetskopia och inställningar"
          >
            <Icon name="more" />
          </button>
        </div>
      </div>
    </header>
  )
}

function TabBar({ tab, setTab }: { tab: TabKey; setTab: (t: TabKey) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Huvudmeny"
    >
      <div className="mx-auto grid max-w-md grid-cols-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            aria-current={tab === t.key ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-sm font-bold ${tab === t.key ? 'text-leaf' : 'text-muted'}`}
          >
            <span className={`grid h-8 w-14 place-items-center rounded-full ${tab === t.key ? 'bg-leaf-soft' : ''}`}>
              <Icon name={t.icon} className="size-6" />
            </span>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-display text-2xl font-semibold">Växtlistan gick inte att hämta</p>
      <p className="mt-2 text-muted">Kontrollera att ni är uppkopplade och försök igen. Era egna planer finns kvar.</p>
      <Button variant="primary" className="mt-6" onClick={onRetry}>
        Försök igen
      </Button>
    </div>
  )
}
