import { isProduct } from '../backup'
import { db, listPhotos } from '../db'
import type { Product } from '../domain/product'
import { supabase } from './client'
import { isPhoto } from './cards'
import { planSync, withPhoto, type Uploaded } from './plan'

type Table = 'entries' | 'foods' | 'drinks' | 'pigs'

const PREFIX = { entries: 'online', foods: 'foods', drinks: 'drinks', pigs: 'pigs' } as const
const key = (table: Table, userId: string) => `fattypal-${PREFIX[table]}-${userId}`

/** De tabel bestaat pas na het opnieuw uitvoeren van schema.sql. */
const missing = (error: unknown) => ['PGRST205', '42P01'].includes((error as { code?: string })?.code ?? '')
const unlessMissing = (error: unknown) => {
  if (!missing(error)) throw error
}

export interface Sharing {
  userId: string
  diary: boolean
  goals: boolean
  foods: boolean
}

let running: Promise<unknown> = Promise.resolve()

/** Na elkaar, nooit tegelijk. */
export function queue<T>(action: () => Promise<T>): Promise<T> {
  const next = running.catch(() => {}).then(action)
  running = next
  return next
}

/**
 * Zet online wat gedeeld wordt en haalt de producten van anderen op.
 * Geeft true als die laatste lijst is veranderd.
 */
export function syncAll(sharing: Sharing): Promise<boolean> {
  return queue(async () => {
    const { userId } = sharing
    if (sharing.diary) {
      await upload('entries', userId, await db.entries.toArray(), (e) => ({ user_id: userId, id: e.id, date: e.date, data: e }))
      await upload('drinks', userId, await db.drinks.toArray(), (d) => ({ user_id: userId, id: d.id, date: d.date, data: d })).catch(unlessMissing)
    }
    // Staat los van het dagboek delen: wie op de knop drukt, vertelt het aan al zijn vrienden.
    const pigs = (await db.pigs.toArray()).map((p) => ({ id: p.date }))
    await upload('pigs', userId, pigs, (p) => ({ user_id: userId, date: p.id })).catch(unlessMissing)
    if (sharing.goals) {
      const { error } = await supabase().from('shared_goals').upsert({ user_id: userId, data: await db.goals.toArray() })
      if (error) throw error
    }
    if (sharing.foods) {
      // Alleen eigen invoer en recepten; BLS en Open Food Facts heeft iedereen al.
      const photos = await listPhotos()
      const own = (await db.products.toArray()).filter((p) => p.source === 'own').map((p) => withPhoto(p, photos.get(p.id)))
      await upload('foods', userId, own, (p) => ({ owner: userId, id: p.id, data: p }))
    }
    return download()
  })
}

/** Alleen wat nieuw of veranderd is, en weg wat dit toestel zelf had geplaatst. */
async function upload<T extends { id: string }>(table: Table, userId: string, items: T[], row: (item: T) => object) {
  const uploaded: Uploaded = JSON.parse(localStorage.getItem(key(table, userId)) ?? '{}')
  const { upsert, remove, next } = planSync(items, uploaded)
  const save = () => localStorage.setItem(key(table, userId), JSON.stringify(uploaded))

  // In porties, en na elke portie onthouden wat gelukt is.
  for (let i = 0; i < upsert.length; i += 100) {
    const part = upsert.slice(i, i + 100)
    const { error } = await supabase().from(table).upsert(part.map(row))
    if (error) throw error
    for (const item of part) uploaded[item.id] = next[item.id]
    save()
  }
  const owner = table === 'foods' ? 'owner' : 'user_id'
  const id = table === 'pigs' ? 'date' : 'id'
  for (let i = 0; i < remove.length; i += 100) {
    const part = remove.slice(i, i + 100)
    const { error } = await supabase().from(table).delete().eq(owner, userId).in(id, part)
    if (error) throw error
    for (const id of part) delete uploaded[id]
    save()
  }
}

/** Bewaart de producten van anderen op dit toestel, zodat ze ook zonder internet werken. */
async function download(): Promise<boolean> {
  const { data, error } = await supabase().rpc('shared_foods')
  if (error) throw error
  const list = ((data ?? []) as { username: string; data: unknown }[])
    // Gegevens van een ander: alleen overnemen wat de juiste vorm heeft.
    .filter((row) => isProduct(row.data))
    .map((row) => {
      const { photo, ...product } = row.data as Product
      return { ...product, ...(isPhoto(photo) && { photo }), sharedBy: row.username }
    })
  const next = [...new Map(list.map((p) => [p.id, p])).values()].sort((a, b) => a.id.localeCompare(b.id))
  const before = await db.shared.orderBy('id').toArray()
  if (JSON.stringify(before) === JSON.stringify(next)) return false
  await db.transaction('rw', db.shared, async () => {
    await db.shared.clear()
    await db.shared.bulkPut(next)
  })
  return true
}

/** Vergeet wat er online staat, zodat alles opnieuw wordt gestuurd. */
export function forgetUploaded(table: Table, userId: string): void {
  localStorage.removeItem(key(table, userId))
  // Water en koffie horen bij het dagboek.
  if (table === 'entries') localStorage.removeItem(key('drinks', userId))
}

/** Haalt dit onderdeel van deze gebruiker van de server. */
export function removeOnline(table: 'entries' | 'foods' | 'shared_goals', userId: string): Promise<void> {
  return queue(async () => {
    if (table === 'entries') {
      const drinks = await supabase().from('drinks').delete().eq('user_id', userId)
      if (drinks.error) unlessMissing(drinks.error)
    }
    const { error } = await supabase()
      .from(table)
      .delete()
      .eq(table === 'foods' ? 'owner' : 'user_id', userId)
    if (error) throw error
    if (table !== 'shared_goals') forgetUploaded(table, userId)
  })
}
