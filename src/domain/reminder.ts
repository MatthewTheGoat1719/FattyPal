import { addDays } from './dates'

export const LAST_BACKUP_KEY = 'fattypal-laatste-backup'

/**
 * Tijd voor een herinnering? Na een week dagboek zonder back-up,
 * of twee weken na de vorige. Datums als jjjj-mm-dd.
 */
export function backupDue(last: string | null, firstEntry: string | undefined, today: string): boolean {
  if (!firstEntry) return false
  return last ? last <= addDays(today, -14) : firstEntry <= addDays(today, -7)
}
