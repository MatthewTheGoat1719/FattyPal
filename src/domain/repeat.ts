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

/**
 * Regels van een vriend in je eigen dagboek: dezelfde waarden, als nieuwe
 * regels. Alleen de bekende velden gaan mee.
 */
export function takeOver(items: LogEntry[], date: string, meal: Meal, now = new Date()): LogEntry[] {
  return items.map((item, i) => ({
    ...structuredClone({
      productId: item.productId,
      name: item.name,
      brand: item.brand,
      source: item.source,
      sourceVersion: item.sourceVersion,
      basis: item.basis,
      density: item.density,
      portions: item.portions,
      per100: item.per100,
      quantity: item.quantity,
      unit: item.unit,
      amount: item.amount,
    }),
    id: crypto.randomUUID(),
    date,
    meal,
    // Elke regel een milliseconde later, zodat de volgorde gelijk blijft.
    createdAt: new Date(now.getTime() + i).toISOString(),
  }))
}
