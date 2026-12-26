// Een nieuwe versie van de app mag nooit gegevens van een oudere versie kwijtraken.
// Verander je de opslag in db.ts, voeg dan alleen een nieuwe version() toe.
import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { describe, expect, it } from 'vitest'
import { FattyPalDb } from './db'

/** De opslag zoals oudere versies van de app die maakten. Nooit wijzigen. */
const RELEASED: Record<number, Record<string, string>> = {
  1: { products: 'id, name, barcode' },
  2: { entries: 'id, date', goals: 'key' },
  3: { entries: 'id, date, createdAt', favorites: 'id' },
  4: { notes: 'date' },
  5: { weights: 'id, at', body: 'key' },
  6: { shared: 'id' },
  7: { photos: 'id' },
  8: { drinks: 'id, date', settings: 'key' },
  9: { phrases: 'word', weightsPerUnit: 'id' },
  10: { syncState: 'key' },
  11: { pigs: 'date' },
}

const keyOf = (schema: string) => schema.split(',')[0]

describe('bijwerken van de app', () => {
  it.each(Object.keys(RELEASED).map(Number))('bewaart alles van opslagversie %i', async (version) => {
    await Dexie.delete('fattypal')
    const old = new Dexie('fattypal')
    for (let v = 1; v <= version; v++) old.version(v).stores(RELEASED[v])
    await old.open()
    const filled = old.tables.map((t) => ({ name: t.name, row: { [t.schema.primKey.keyPath as string]: 'x', waarde: 1 } }))
    for (const { name, row } of filled) await old.table(name).add(row)
    old.close()

    const db = new FattyPalDb()
    await db.open()
    for (const { name, row } of filled) expect(await db.table(name).toArray()).toEqual([row])
    db.close()
  })

  it('haalt na een nieuwe tabel alles nog eens op, zodat er niets wordt gemist', async () => {
    await Dexie.delete('fattypal')
    const old = new Dexie('fattypal')
    for (let v = 1; v <= 10; v++) old.version(v).stores(RELEASED[v])
    await old.open()
    await old.table('syncState').add({ key: 'vault', owner: 'ik', cursor: '2026-12-26T10:00:00.000Z', base: { 'entries/x': 'a' } })
    old.close()

    const db = new FattyPalDb()
    expect(await db.syncState.get('vault')).toEqual({ key: 'vault', owner: 'ik', cursor: new Date(0).toISOString(), base: { 'entries/x': 'a' } })
    db.close()
  })

  it('heeft elke uitgebrachte tabel nog, met dezelfde sleutel', async () => {
    await Dexie.delete('fattypal')
    const db = new FattyPalDb()
    await db.open()
    expect(db.verno).toBeGreaterThanOrEqual(10)
    for (const stores of Object.values(RELEASED)) {
      for (const [name, schema] of Object.entries(stores)) {
        expect(db.table(name).schema.primKey.keyPath).toBe(keyOf(schema))
      }
    }
    db.close()
  })
})
