import { baseAmountFor, snapshotOf, type LogEntry, type Meal } from './log'
import type { Product } from './product'

/** Per product de laatst gelogde regel, nieuwste eerst. */
export function recentEntries(entries: LogEntry[], limit = 15): LogEntry[] {
  const seen = new Map<string, LogEntry>()
  for (const entry of [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (!seen.has(entry.productId)) seen.set(entry.productId, entry)
    if (seen.size === limit) break
  }
  return [...seen.values()]
}

/**
 * Logt een eerdere regel opnieuw. Bestaat het product nog, dan gelden de waarden
 * van nu; anders die van toen. De oude regel verandert niet.
 */
export function relog(
  previous: LogEntry,
  product: Product | undefined,
  target: { id: string; date: string; meal: Meal; createdAt: string },
): LogEntry {
  if (product) {
    const food = snapshotOf(product)
    const amount = baseAmountFor(food, previous.quantity, previous.unit)
    if (amount !== undefined) {
      return { ...food, ...target, quantity: previous.quantity, unit: previous.unit, amount }
    }
  }
  return { ...structuredClone(previous), ...target }
}
