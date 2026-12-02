import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useState } from 'react'
import type { Plant } from '../types'
import { plantEmoji } from '../lib/plants'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-leaf text-leaf-ink hover:brightness-110',
  secondary: 'bg-sunken text-ink ring-1 ring-line hover:bg-leaf-soft',
  ghost: 'text-ink hover:bg-sunken',
  danger: 'text-danger hover:bg-sunken',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 font-bold transition disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** Runt märke med växtens bild, eller en emoji om bild saknas. */
export function PlantIcon({ plant, size = 'md' }: { plant: Plant; size?: 'sm' | 'md' | 'lg' }) {
  const [broken, setBroken] = useState(false)
  const box = { sm: 'size-8 text-lg', md: 'size-11 text-2xl', lg: 'size-16 text-4xl' }[size]
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-leaf-soft ${box}`} aria-hidden="true">
      {plant.imageUrl && !broken ? (
        <img
          src={plant.imageUrl}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        plantEmoji(plant)
      )}
    </span>
  )
}

export function Badge({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'sun' | 'leaf' }) {
  const tones = {
    plain: 'bg-sunken text-muted ring-1 ring-line',
    sun: 'bg-sun-soft text-ink ring-1 ring-sun',
    leaf: 'bg-leaf-soft text-ink',
  }
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm ${tones[tone]}`}>{children}</span>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'w-full min-h-11 rounded-xl bg-surface px-3 text-base text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-leaf'

/** Sifferfält som tillåter fri inmatning och sparar först när man lämnar fältet. */
export function NumberInput({
  value,
  onCommit,
  min,
  step = 1,
  ...rest
}: {
  value: number
  onCommit: (n: number) => void
  min?: number
  step?: number
  'aria-label'?: string
  id?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const n = Number(draft.replace(',', '.'))
    if (Number.isFinite(n) && (min === undefined || n >= min)) onCommit(n)
    setDraft(null)
  }
  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      className={inputClass}
      value={draft ?? String(value).replace('.', ',')}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
        if (e.key === 'Escape') setDraft(null)
      }}
      data-step={step}
    />
  )
}
