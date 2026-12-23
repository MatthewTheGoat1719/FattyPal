/** Datum in de tijdzone van het toestel als jjjj-mm-dd. */
export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => toDateString(new Date())

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  // 12 uur 's middags: zomer- en wintertijd kunnen de dag dan niet verschuiven.
  return toDateString(new Date(year, month - 1, day + days, 12))
}

export function dateLabel(date: string, now = today()): string {
  if (date === now) return 'Vandaag'
  if (date === addDays(now, -1)) return 'Gisteren'
  if (date === addDays(now, 1)) return 'Morgen'
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day, 12),
  )
}

/** Voor boven de dag: "Woensdag 23" met daaronder "december · vandaag". */
export function dateTitle(date: string, now = today()): { day: string; month: string } {
  const [year, month, day] = date.split('-').map(Number)
  const at = new Date(year, month - 1, day, 12)
  const weekday = new Intl.DateTimeFormat('nl-NL', { weekday: 'long' }).format(at)
  const label = dateLabel(date, now)
  const near = /^(Vandaag|Gisteren|Morgen)$/.test(label) ? ` · ${label.toLowerCase()}` : ''
  return {
    day: `${weekday[0].toUpperCase()}${weekday.slice(1)} ${day}`,
    month: new Intl.DateTimeFormat('nl-NL', { month: 'long' }).format(at) + near,
  }
}

/** De zeven datums (maandag t/m zondag) van de week waarin `date` valt. */
export function weekOf(date: string): string[] {
  const [year, month, day] = date.split('-').map(Number)
  const sinceMonday = (new Date(year, month - 1, day, 12).getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => addDays(date, i - sinceMonday))
}
