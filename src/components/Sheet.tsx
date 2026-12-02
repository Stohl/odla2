import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

/**
 * Ett blad som glider upp nerifrån på mobilen och visas mitt på skärmen
 * på större skärmar. Bygger på <dialog>, så Esc och fokus fungerar av sig själva.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Sant när appen själv stänger bladet (t.ex. för att öppna ett annat).
  // Då ska onClose inte anropas, bara när användaren stänger.
  const closingFromProp = useRef(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // Hindra sidan bakom från att scrolla medan bladet är öppet.
      document.documentElement.style.overflow = 'hidden'
    }
    if (!open && d.open) {
      closingFromProp.current = true
      d.close()
    }
  }, [open])

  useEffect(() => () => void (document.documentElement.style.overflow = ''), [])

  return (
    <dialog
      ref={ref}
      className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-[1.75rem] bg-surface p-0 text-ink shadow-2xl sm:m-auto sm:max-w-lg sm:rounded-[1.75rem]"
      onClose={() => {
        if (!document.querySelector('dialog[open]')) document.documentElement.style.overflow = ''
        if (closingFromProp.current) closingFromProp.current = false
        else onClose()
      }}
      onClick={(e) => {
        // Klick på den mörka bakgrunden stänger bladet.
        if (e.target === ref.current) ref.current.close()
      }}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-start gap-3 px-5 pt-5 pb-3">
            <div className="min-w-0 flex-1">
              {typeof title === 'string' ? <h2 className="font-display text-2xl font-semibold">{title}</h2> : title}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken"
              aria-label="Stäng"
            >
              <Icon name="close" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
          {footer && (
            <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}
