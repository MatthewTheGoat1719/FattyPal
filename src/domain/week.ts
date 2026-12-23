import { addDays } from './dates'
import { dayTotals, type LogEntry } from './log'

/**
 * De laatste 7 dagen tot en met `end`. Gemiddelden gaan over de dagen waarop iets
 * is gelogd, niet over lege dagen. Een dag zonder bekende waarde telt niet mee.
 */
export function weekSummary(entries: LogEntry[], end: string) {
  const start = addDays(end, -6)
  const days = new Map<string, LogEntry[]>()
  for (const entry of entries) {
    if (entry.date < start || entry.date > end) continue
    days.set(entry.date, [...(days.get(entry.date) ?? []), entry])
  }
  // Alleen iets van 0 kcal gelogd (cola zero): dat is geen dag eten.
  const totals = [...days.values()].map(dayTotals).filter((t) => t.energy.amount !== 0)
  const average = (key: 'energy' | 'protein') => {
    const known = totals.map((t) => t[key].amount).filter((a) => a !== undefined)
    return known.length ? known.reduce((sum, a) => sum + a, 0) / known.length : undefined
  }
  return { start, logged: days.size, energy: average('energy'), protein: average('protein') }
}
