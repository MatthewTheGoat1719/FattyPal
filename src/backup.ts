import { db, type DayNote } from './db'
import { GOAL_KINDS, type Goal } from './domain/goals'
import { MEALS, type LogEntry } from './domain/log'
import { NUTRIENTS } from './domain/nutrients'
import { SOURCE_LABELS, type Product } from './domain/product'

/** Alles wat alleen op dit toestel staat. NEVO zit in de app zelf. */
export interface Backup {
  app: 'fattypal'
  format: 1
  createdAt: string
  products: Product[]
  entries: LogEntry[]
  goals: Goal[]
  /** Ontbreekt in back-ups van vóór versie 0.8. */
  favorites?: { id: string }[]
  /** Ontbreekt in back-ups van vóór versie 1.1. */
  notes?: DayNote[]
}

export async function createBackup(now = new Date()): Promise<Backup> {
  return db.transaction('r', [db.products, db.entries, db.goals, db.favorites, db.notes], async () => ({
    app: 'fattypal' as const,
    format: 1 as const,
    createdAt: now.toISOString(),
    products: await db.products.toArray(),
    entries: await db.entries.toArray(),
    goals: await db.goals.toArray(),
    favorites: await db.favorites.toArray(),
    notes: await db.notes.toArray(),
  }))
}

type Check = (value: unknown) => boolean
const isText: Check = (v) => typeof v === 'string'
const isAmount: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const oneOf = (options: object): Check => (v) => typeof v === 'string' && Object.hasOwn(options, v)

const matches = (value: unknown, shape: Record<string, Check>) =>
  isObject(value) && Object.entries(shape).every(([key, check]) => check(value[key]))

const isNutrients: Check = (v) =>
  isObject(v) &&
  Object.values(v).every((n) => matches(n, { amount: isAmount, complete: (c) => typeof c === 'boolean' }))
const isPortions: Check = (v) => Array.isArray(v) && v.every((p) => matches(p, { name: isText, amount: isAmount }))
const isBasis: Check = (v) => v === 'g' || v === 'ml'

const food = { name: isText, brand: isText, source: oneOf(SOURCE_LABELS), basis: isBasis, portions: isPortions }
const entryShape = {
  ...food,
  id: isText,
  productId: isText,
  date: (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v),
  meal: oneOf(MEALS),
  quantity: isAmount,
  unit: isText,
  amount: isAmount,
  per100: isNutrients,
  createdAt: isText,
}
const ingredientShape = { ...food, productId: isText, quantity: isAmount, unit: isText, amount: isAmount, per100: isNutrients }
const isRecipe: Check = (v) =>
  v === undefined ||
  matches(v, {
    finalWeight: isAmount,
    servings: isAmount,
    ingredients: (list) => Array.isArray(list) && list.every((i) => matches(i, ingredientShape)),
  })
const productShape = { ...food, id: isText, barcode: isText, nutrients: isNutrients, updatedAt: isText, recipe: isRecipe }
const goalShape = { key: oneOf(NUTRIENTS), kind: oneOf(GOAL_KINDS), value: isAmount }

/** Ook voor gegevens die van een vriend komen. */
export const isEntry = (value: unknown) => matches(value, entryShape)
export const isGoal = (value: unknown) => matches(value, goalShape)

/** Keurt het hele bestand af als er iets niet klopt: liever niets dan half. */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Dit is geen back-up van FattyPal.')
  }
  if (!isObject(data) || data.app !== 'fattypal') throw new Error('Dit is geen back-up van FattyPal.')
  if (data.format !== 1) throw new Error('Deze back-up is van een nieuwere versie. Werk de app eerst bij.')
  const valid = (list: unknown, shape: Record<string, Check>) =>
    Array.isArray(list) && list.every((item) => matches(item, shape))
  if (!valid(data.products, productShape) || !valid(data.entries, entryShape) || !valid(data.goals, goalShape)) {
    throw new Error('Dit back-upbestand is beschadigd. Er is niets veranderd.')
  }
  if (data.favorites !== undefined && !valid(data.favorites, { id: isText })) {
    throw new Error('Dit back-upbestand is beschadigd. Er is niets veranderd.')
  }
  if (data.notes !== undefined && !valid(data.notes, { date: isText, text: isText })) {
    throw new Error('Dit back-upbestand is beschadigd. Er is niets veranderd.')
  }
  return data as unknown as Backup
}

/** Vervangt alles in één transactie: mislukt er iets, dan blijft het oude staan. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', [db.products, db.entries, db.goals, db.favorites, db.notes], async () => {
    await Promise.all([db.products.clear(), db.entries.clear(), db.goals.clear(), db.favorites.clear(), db.notes.clear()])
    await db.products.bulkAdd(backup.products)
    await db.entries.bulkAdd(backup.entries)
    await db.goals.bulkAdd(backup.goals)
    await db.favorites.bulkAdd(backup.favorites ?? [])
    await db.notes.bulkAdd(backup.notes ?? [])
  })
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const describeBackup = (b: Pick<Backup, 'products' | 'entries' | 'goals'>) =>
  [
    count(b.entries.length, 'logregel', 'logregels'),
    count(b.products.length, 'product', 'producten'),
    count(b.goals.length, 'doel', 'doelen'),
  ].join(', ')
