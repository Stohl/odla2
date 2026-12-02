const PATHS = {
  sprout: 'M12 21v-9 M12 12c0-4.5 3-7 8-7 0 4.5-3 7-8 7z M12 14c0-3.5-2.4-6-6.5-6 0 3.5 2.4 6 6.5 6z',
  packet: 'M6 3h12l-1 18H7z M6.3 8h11.4 M12 17.5v-5 M12 12.5c0-1.6 1.1-2.6 2.8-2.6 0 1.6-1.1 2.6-2.8 2.6z',
  beds: 'M3.5 4h7.5v9H3.5z M13 4h7.5v5H13z M13 11h7.5v9H13z M3.5 15h7.5v5H3.5z',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  plus: 'M12 5v14 M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12 M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
  rotate: 'M4 12a8 8 0 0 1 14-5.3 M18 3v4h-4 M20 12a8 8 0 0 1-14 5.3 M6 21v-4h4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4',
} as const

export type IconName = keyof typeof PATHS

export function Icon({
  name,
  className = 'size-5',
  strokeWidth = 2,
}: {
  name: IconName
  className?: string
  strokeWidth?: number
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.5 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
