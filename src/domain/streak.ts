import { addDays } from './dates'

/**
 * Aantal dagen achter elkaar met iets gelogd, tot en met vandaag. Staat er
 * vandaag nog niets, dan loopt de reeks tot en met gisteren door.
 */
export function streak(dates: Iterable<string>, today: string): number {
  const logged = new Set(dates)
  let day = logged.has(today) ? today : addDays(today, -1)
  let count = 0
  while (logged.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}
