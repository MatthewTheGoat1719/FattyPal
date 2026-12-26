import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, entryDates, getBody, getDrinkSettings, latestEntries, listDrinks, listEntries, listFavorites, listPhotos, listPhrases, listProducts, listUnitWeights, listWeights, loggedDates, pigDates, usedProductIds } from './db'
import { emptyForm, productFromForm } from './domain/productForm'
import { searchProducts } from './domain/search'

function make(id: string, name: string, brand = '') {
  const result = productFromForm({ ...emptyForm(), name, brand }, id, '2026-12-13T12:00:00Z')
  if (!result.ok) throw new Error('ongeldig')
  return result.product
}

describe('opslag van producten', () => {
  beforeEach(() => db.products.clear())

  it('bewaart en sorteert op naam', async () => {
    await db.products.bulkPut([make('1', 'Yoghurt'), make('2', 'Appelmoes')])
    expect((await listProducts()).map((p) => p.name)).toEqual(['Appelmoes', 'Yoghurt'])
  })

  it('houdt onbekende waarden weg na opslaan', async () => {
    await db.products.put(make('1', 'Yoghurt'))
    expect((await db.products.get('1'))?.nutrients).toEqual({})
  })

  it('zoekt op alle woorden in naam en merk', () => {
    const all = [make('1', 'Halfvolle melk', 'Campina'), make('2', 'Volle yoghurt')]
    expect(searchProducts(all, 'melk camp').map((p) => p.id)).toEqual(['1'])
    expect(searchProducts(all, '')).toHaveLength(2)
  })
})

describe('opslag in Safari', () => {
  // WebKit geeft bij een unieke cursor zonder resultaat een fout; hier meteen bij elk gebruik.
  const refuse = (type: { prototype: object }, method: string) => {
    const real = (type.prototype as Record<string, (...args: unknown[]) => unknown>)[method]
    vi.spyOn(type.prototype as Record<string, (...args: unknown[]) => unknown>, method).mockImplementation(function (this: unknown, ...args) {
      if (String(args[1]).endsWith('unique')) throw new DOMException('Unable to open cursor', 'UnknownError')
      return real.apply(this, args)
    })
  }
  beforeEach(async () => {
    await db.entries.clear()
    for (const type of [IDBIndex, IDBObjectStore]) for (const method of ['openCursor', 'openKeyCursor']) refuse(type, method)
  })
  afterEach(() => vi.restoreAllMocks())

  it('leest een lege opslag zonder fout, dus ook meteen na installeren', async () => {
    await Promise.all([
      listProducts(), listEntries('2026-12-26'), latestEntries(), listFavorites(), listWeights(), getBody(), usedProductIds(),
      listPhotos(), listDrinks('2026-12-26'), getDrinkSettings(), listPhrases(), listUnitWeights(), pigDates(),
    ])
    expect(await entryDates()).toEqual([])
    expect(await loggedDates('2026-12-21', '2026-12-27')).toEqual([])
  })

  it('geeft elke gelogde datum één keer, op volgorde, en niets bij een lege week', async () => {
    const entry = (id: string, date: string) => ({ id, date, createdAt: `${date}T12:00:00Z`, productId: 'p' }) as never
    await db.entries.bulkAdd([entry('1', '2026-12-26'), entry('2', '2026-12-22'), entry('3', '2026-12-26'), entry('4', '2026-12-10')])
    expect(await entryDates()).toEqual(['2026-12-10', '2026-12-22', '2026-12-26'])
    expect(await loggedDates('2026-12-21', '2026-12-27')).toEqual(['2026-12-22', '2026-12-26'])
    expect(await loggedDates('2026-12-28', '2027-01-03')).toEqual([])
  })
})
