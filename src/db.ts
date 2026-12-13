import { Dexie, type Table } from 'dexie'
import type { Goal } from './domain/goals'
import type { LogEntry } from './domain/log'
import type { Product } from './domain/product'

export class FattyPalDb extends Dexie {
  products!: Table<Product, string>
  entries!: Table<LogEntry, string>
  goals!: Table<Goal, string>

  constructor() {
    super('fattypal')
    this.version(1).stores({ products: 'id, name, barcode' })
    this.version(2).stores({ entries: 'id, date', goals: 'key' })
  }
}

export const db = new FattyPalDb()

export async function listProducts(): Promise<Product[]> {
  const products = await db.products.toArray()
  return products.sort((a, b) => a.name.localeCompare(b.name, 'nl'))
}

export async function listEntries(date: string): Promise<LogEntry[]> {
  const entries = await db.entries.where('date').equals(date).toArray()
  return entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** Vervangt alle doelen in één keer. */
export async function saveGoals(goals: Goal[]): Promise<void> {
  await db.transaction('rw', db.goals, async () => {
    await db.goals.clear()
    await db.goals.bulkPut(goals)
  })
}

export function searchProducts(products: Product[], query: string): Product[] {
  const words = query.toLocaleLowerCase('nl').split(/\s+/).filter(Boolean)
  return products.filter((p) => {
    const text = `${p.name} ${p.brand} ${p.barcode}`.toLocaleLowerCase('nl')
    return words.every((word) => text.includes(word))
  })
}
