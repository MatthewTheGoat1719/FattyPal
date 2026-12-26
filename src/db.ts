import { Dexie, type Table } from 'dexie'
import type { Body, Weight } from './domain/body'
import { DEFAULT_SETTINGS, type Drink, type DrinkSettings } from './domain/drinks'
import type { Goal } from './domain/goals'
import type { LogEntry } from './domain/log'
import type { Product } from './domain/product'

/** Eigen tekstje of quote bij een dag. */
export interface DayNote {
  date: string
  text: string
}

/** Je eigen foto bij een product (ook bij BLS en Open Food Facts). */
export interface Photo {
  id: string
  data: string
}

export interface PigDay {
  date: string
  createdAt: string
}

export interface SyncState {
  key: 'vault'
  owner: string
  cursor: string
  base: Record<string, string>
}

export class FattyPalDb extends Dexie {
  products!: Table<Product, string>
  /** Kopie van de producten van anderen; komt van de server. */
  shared!: Table<Product, string>
  entries!: Table<LogEntry, string>
  goals!: Table<Goal, string>
  favorites!: Table<{ id: string }, string>
  notes!: Table<DayNote, string>
  weights!: Table<Weight, string>
  body!: Table<Body & { key: string }, string>
  photos!: Table<Photo, string>
  drinks!: Table<Drink, string>
  settings!: Table<DrinkSettings & { key: string }, string>
  /** Welk product je koos bij een getypt woord. */
  phrases!: Table<{ word: string; productId: string }, string>
  /** Gewicht van één stuk of portie, per product. */
  weightsPerUnit!: Table<{ id: string; grams: number }, string>
  /** Dagen waarop je jezelf een vet varken noemde. */
  pigs!: Table<PigDay, string>
  /** Wat als laatste gelijk was met de server; staat bewust bij de gegevens zelf. */
  syncState!: Table<SyncState, string>

  constructor() {
    super('fattypal')
    this.version(1).stores({ products: 'id, name, barcode' })
    this.version(2).stores({ entries: 'id, date', goals: 'key' })
    // Favorieten staan apart, zodat ook BLS-producten er een kunnen zijn.
    this.version(3).stores({ entries: 'id, date, createdAt', favorites: 'id' })
    this.version(4).stores({ notes: 'date' })
    this.version(5).stores({ weights: 'id, at', body: 'key' })
    this.version(6).stores({ shared: 'id' })
    this.version(7).stores({ photos: 'id' })
    this.version(8).stores({ drinks: 'id, date', settings: 'key' })
    this.version(9).stores({ phrases: 'word', weightsPerUnit: 'id' })
    this.version(10).stores({ syncState: 'key' })
    // Een toestel met een oudere versie sloeg deze tabel bij het ophalen over: alles nog eens nalopen.
    this.version(11)
      .stores({ pigs: 'date' })
      .upgrade((tx) => tx.table('syncState').where('key').equals('vault').modify({ cursor: new Date(0).toISOString() }))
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

export const latestEntries = () => db.entries.orderBy('createdAt').reverse().limit(300).toArray()

/** Alle producten die ooit in het dagboek zijn gezet. */
export async function usedProductIds(): Promise<Set<string>> {
  const ids = new Set<string>()
  await db.entries.each((entry) => ids.add(entry.productId))
  return ids
}

export async function listFavorites(): Promise<string[]> {
  return (await db.favorites.toArray()).map((f) => f.id)
}

/**
 * Niet uniqueKeys() of distinct() van Dexie gebruiken: Safari (WebKit) geeft bij
 * een unieke cursor zonder resultaat "Unable to open cursor" in plaats van niets.
 */
const unique = (keys: unknown[]) => [...new Set(keys as string[])]

/** Datums in dit bereik waarop iets is gelogd. */
export async function loggedDates(from: string, to: string): Promise<string[]> {
  return unique(await db.entries.where('date').between(from, to, true, true).keys())
}

export async function listPhotos(): Promise<Map<string, string>> {
  return new Map((await db.photos.toArray()).map((p) => [p.id, p.data]))
}

export const savePhoto = (id: string, data: string | undefined) =>
  data ? db.photos.put({ id, data }) : db.photos.delete(id)

export async function listDrinks(date: string): Promise<Drink[]> {
  const drinks = await db.drinks.where('date').equals(date).toArray()
  return drinks.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function getDrinkSettings(): Promise<DrinkSettings> {
  const { key: _, ...settings } = (await db.settings.get('drinks')) ?? { key: 'drinks', ...DEFAULT_SETTINGS }
  return settings
}

export const saveDrinkSettings = (settings: DrinkSettings) => db.settings.put({ ...settings, key: 'drinks' })

/** Alle datums waarop er eten in het dagboek staat. */
export async function entryDates(): Promise<string[]> {
  return unique(await db.entries.orderBy('date').keys())
}

export const listPhrases = async () => new Map((await db.phrases.toArray()).map((p) => [p.word, p.productId]))

export const listUnitWeights = async () => new Map((await db.weightsPerUnit.toArray()).map((w) => [w.id, w.grams]))

export const pigDates = async () => (await db.pigs.toArray()).map((p) => p.date)

export const listWeights = () => db.weights.orderBy('at').toArray()

export async function getBody(): Promise<Body> {
  const { key: _, ...body } = (await db.body.get('body')) ?? { key: 'body' }
  return body
}

export const saveBody = (body: Body) => db.body.put({ ...body, key: 'body' })
