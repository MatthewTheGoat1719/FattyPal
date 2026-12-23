const PATHS = {
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  food: 'M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 8h3v10',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  friends: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  account: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  plus: 'M12 5v14M5 12h14',
  breakfast: 'M12 3v3M5 8l2 2M19 8l-2 2M7 16a5 5 0 0 1 10 0M3 16h18M6 20h12',
  lunch: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
  dinner: 'M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11z',
  snack: 'M12 7c-6-3-9 3-6 9 2 4 4 5 6 3 2 2 4 1 6-3 3-6 0-12-6-9zM12 7c0-2 1-3 3-4',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M11 8v8M14 8v8M17 8v8',
  label: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h3',
  glass: 'M6 3h12l-1.5 18h-9zM6.8 11h10.4',
  cup: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12.5 3v2.5',
  post: 'M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5',
  weight: 'M4 4h16v16H4zM8 9a5.5 5.5 0 0 1 8 0l-2.500 2h-3z',
  body: 'M12 7a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM12 7v8M6 10h12M12 15l-3.500 7M12 15l3.500 7',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  save: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.500h.01',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
}

export type IconName = keyof typeof PATHS

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Vlam voor de reeks dagen. */
export function Flame() {
  return (
    <svg className="flame" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <radialGradient id="vlam" cx="50%" cy="85%" r="85%">
          <stop offset="0%" stopColor="#ffd34d" />
          <stop offset="50%" stopColor="#ff8a1f" />
          <stop offset="100%" stopColor="#f0402f" />
        </radialGradient>
      </defs>
      <path
        fill="url(#vlam)"
        d="M12.6 1.8c.6 3.3-.9 5-2.6 7-.5-1-.8-1.9-.8-2.9C6.300 8.200 4.500 11 4.500 14.400a7.500 7.500 0 0 0 15 0c0-4.900-3.100-8.700-6.900-12.600z"
      />
      <path fill="#fff1c2" d="M12.200 12.200c.2 1.700-2.700 2.700-2.700 5.200a2.600 2.600 0 0 0 5.200 0c0-2-1.200-3.500-2.500-5.200z" />
    </svg>
  )
}
