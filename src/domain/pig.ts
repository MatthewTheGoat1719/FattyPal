import { addDays } from './dates'

/** Grappen op de schandkaart; nooit over minder eten, vasten of goedmaken. */
export const ROASTS = [
  'De koelkast heeft aangifte gedaan.',
  'Zelfs de frituur vond het wat veel.',
  'Er is een bord gevonden. Het was leeg.',
  'De bodem van de zak chips is bereikt.',
  'Knor. Meer valt er niet te zeggen.',
  'De vork heeft vrij gevraagd.',
  'De buren hoorden het kauwen.',
  'Er lag nog één kroket. Lag.',
  'De snackbar kent de bestelling uit het hoofd.',
]

/** Elke dag een andere, maar bij dezelfde dag altijd dezelfde. */
export function roastFor(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return ROASTS[Math.round(Date.UTC(year, month - 1, day) / 864e5) % ROASTS.length]
}

/** Alleen vandaag en gisteren: vaak merk je het pas de volgende ochtend. */
export const canPig = (date: string, now: string) => date === now || date === addDays(now, -1)
