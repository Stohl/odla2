import { useRef, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { Button, inputClass } from '../components/ui'
import { useCatalog } from '../lib/catalog'
import { getUserData, useStore } from '../lib/store'
import { useUi } from '../lib/ui'
import type { UserData } from '../types'
import { backupText, makeBackup, parseBackup } from '../lib/userData'

export function SettingsSheet() {
  const open = useUi((s) => s.sheet === 'settings')
  const closeAll = useUi((s) => s.closeAll)
  const replaceAll = useStore((s) => s.replaceAll)
  const resetAll = useStore((s) => s.resetAll)
  const catalog = useCatalog((s) => s.catalog)
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasted, setPasted] = useState('')
  const [copyText, setCopyText] = useState<string | null>(null)

  const close = () => {
    setMessage(null)
    setPasteOpen(false)
    setPasted('')
    setCopyText(null)
    closeAll()
  }

  const download = () => {
    const blob = new Blob([JSON.stringify(makeBackup(getUserData()), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `knopp-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMessage({ tone: 'ok', text: 'Säkerhetskopian är sparad bland dina nedladdningar.' })
  }

  const copy = async () => {
    const text = backupText(getUserData())
    setCopyText(null)
    try {
      await navigator.clipboard.writeText(text)
      setMessage({
        tone: 'ok',
        text: 'Kopierat! Klistra in texten där ni vill spara den, till exempel i ett mejl eller en anteckning.',
      })
    } catch {
      // Vissa webbläsare tillåter inte kopiering härifrån. Visa texten så att man kan kopiera själv.
      setCopyText(text)
      setMessage({ tone: 'ok', text: 'Markera all text i rutan och kopiera den.' })
    }
  }

  const load = (read: () => UserData | Promise<UserData>) => async () => {
    try {
      const data = await read()
      if (!confirm('Ersätta allt i Knopp med säkerhetskopian?')) return
      replaceAll(data)
      setPasteOpen(false)
      setPasted('')
      setMessage({ tone: 'ok', text: 'Säkerhetskopian är inläst.' })
    } catch (e) {
      setMessage({ tone: 'error', text: e instanceof Error ? e.message : 'Säkerhetskopian gick inte att läsa.' })
    }
  }

  const readFile = (file: File) => load(async () => parseBackup(await file.text()))()

  const generated = catalog?.generatedAt ? new Date(catalog.generatedAt) : null

  return (
    <Sheet open={open} onClose={close} title="Säkerhetskopia">
      <div className="space-y-6">
        <section>
          <p>
            Allt ni gör i Knopp sparas bara i den här webbläsaren. Spara en kopia då och då, och läs in den om ni byter telefon
            eller dator. Kopian kan vara en fil eller en text som ni klistrar in i ett mejl eller en anteckning.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={download}>
              Spara som fil
            </Button>
            <Button onClick={() => void copy()}>Kopiera som text</Button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={() => fileRef.current?.click()}>Läs in fil</Button>
            <Button onClick={() => (setPasteOpen((o) => !o), setMessage(null))} aria-expanded={pasteOpen}>
              Klistra in text
            </Button>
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
          {copyText && (
            <textarea
              readOnly
              aria-label="Säkerhetskopian som text"
              className={`${inputClass} mt-3 min-h-28 py-2 font-mono text-xs`}
              value={copyText}
              onFocus={(e) => e.target.select()}
            />
          )}
          {pasteOpen && (
            <div className="mt-3">
              <label className="block">
                <span className="font-bold">Klistra in säkerhetskopian här</span>
                <textarea
                  autoFocus
                  className={`${inputClass} mt-1 min-h-28 py-2 font-mono text-xs`}
                  value={pasted}
                  onChange={(e) => setPasted(e.target.value)}
                  placeholder='{"app":"knopp", …}'
                />
              </label>
              <Button variant="primary" className="mt-2" disabled={!pasted.trim()} onClick={load(() => parseBackup(pasted))}>
                Läs in
              </Button>
            </div>
          )}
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
