import { clean } from './calc'
import { entryNutrients, MEALS, type LogEntry, type Meal } from './log'
import type { NutrientKey } from './nutrients'

export interface MealShare {
  meal: Meal
  /** Som van de bekende waarden; undefined als niets bekend is. */
  total: number | undefined
  items: { id: string; name: string; amount: number | undefined }[]
}

/** Van welke maaltijd en welk product komt deze voedingsstof? */
export function breakdown(entries: LogEntry[], key: NutrientKey): MealShare[] {
  return (Object.keys(MEALS) as Meal[]).flatMap((meal) => {
    const items = entries
      .filter((e) => e.meal === meal)
      .map((e) => ({ id: e.id, name: e.name, amount: entryNutrients(e)[key]?.amount }))
    if (items.length === 0) return []
    const known = items.flatMap((i) => (i.amount === undefined ? [] : [i.amount]))
    return [{ meal, total: known.length ? clean(known.reduce((a, b) => a + b, 0)) : undefined, items }]
  })
}
