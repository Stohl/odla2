import { useRef, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { Button } from '../components/ui'
import { useCatalog } from '../lib/catalog'
import { getUserData, useStore } from '../lib/store'
import { useUi } from '../lib/ui'
import { makeBackup, parseBackup } from '../lib/userData'

export function SettingsSheet() {
  const open = useUi((s) => s.sheet === 'settings')
  const closeAll = useUi((s) => s.closeAll)
  const replaceAll = useStore((s) => s.replaceAll)
  const resetAll = useStore((s) => s.resetAll)
  const catalog = useCatalog((s) => s.catalog)
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const download = () => {
    const blob = new Blob([JSON.stringify(makeBackup(getUserData()), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `knopp-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMessage({ tone: 'ok', text: 'Säkerhetskopian är sparad bland dina nedladdningar.' })
  }

  const readFile = async (file: File) => {
    try {
      const data = parseBackup(await file.text())
      if (!confirm('Ersätta allt i Knopp med innehållet i filen?')) return
      replaceAll(data)
      setMessage({ tone: 'ok', text: 'Säkerhetskopian är inläst.' })
    } catch (e) {
      setMessage({ tone: 'error', text: e instanceof Error ? e.message : 'Filen gick inte att läsa.' })
    }
  }

  const generated = catalog?.generatedAt ? new Date(catalog.generatedAt) : null

  return (
    <Sheet open={open} onClose={() => (setMessage(null), closeAll())} title="Säkerhetskopia">
      <div className="space-y-6">
        <section>
          <p>
            Allt ni gör i Knopp sparas bara i den här webbläsaren. Spara en kopia då och då, och läs in den om ni byter telefon
            eller dator.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={download}>
              Spara säkerhetskopia
            </Button>
            <Button onClick={() => fileRef.current?.click()}>Läs in säkerhetskopia</Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void readFile(f)
                e.target.value = ''
              }}
            />
          </div>
          {message && (
            <p role="status" className={`mt-3 font-bold ${message.tone === 'error' ? 'text-danger' : 'text-leaf'}`}>
              {message.text}
            </p>
          )}
        </section>

        <section className="border-t border-line pt-5">
          <h3 className="font-display text-lg font-semibold">Växtdata</h3>
          <p className="mt-1 text-muted">
            {catalog?.plants.length ?? 0} växter
            {catalog?.source === 'testdata' ? ' (testdata)' : ''}
            {generated && !Number.isNaN(generated.getTime())
              ? `, uppdaterad ${generated.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' })}`
              : ''}
            .
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h3 className="font-display text-lg font-semibold">Börja om</h3>
          <p className="mt-1 text-muted">Raderar alla planer, bäddar och egna växter i den här webbläsaren.</p>
          <Button
            variant="danger"
            className="mt-2 -ml-4"
            onClick={() => {
              if (confirm('Radera allt? Det går inte att ångra om ni inte har en säkerhetskopia.')) {
                resetAll()
                setMessage(null)
                closeAll()
              }
            }}
          >
            Radera allt
          </Button>
        </section>
      </div>
    </Sheet>
  )
}
