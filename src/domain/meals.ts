import type { Meal } from './log'

/** De maaltijd die bij dit uur het meest voor de hand ligt. */
export function mealForHour(hour: number): Meal {
  if (hour >= 5 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 15) return 'lunch'
  if (hour >= 17 && hour < 21) return 'dinner'
  return 'snack'
}
