import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup } from './backup'
import { db } from './db'
import { snapshotOf } from './domain/log'
import type { Product } from './domain/product'
import { recipeToProduct } from './domain/recipe'

const product: Product = {
  id: 'p1',
  name: 'Kwark',
  brand: '',
  barcode: '',
  source: 'own',
  basis: 'g',
  state: 'na',
  nutrients: { protein: { amount: 8.5, complete: true }, fat: { amount: 0, complete: true } },
  portions: [{ name: 'schaaltje', amount: 150.5 }],
  updatedAt: '2026-12-13T10:00:00Z',
}

const clear = () => Promise.all([db.products.clear(), db.entries.clear(), db.goals.clear(), db.favorites.clear(), db.notes.clear(), db.weights.clear(), db.body.clear()])

describe('back-up', () => {
  beforeEach(async () => {
    await clear()
    await db.products.add(product)
    await db.entries.add({
      ...snapshotOf(product),
      id: 'e1',
      date: '2026-12-13',
      meal: 'lunch',
      quantity: 1,
      unit: 'schaaltje',
      amount: 150.5,
      createdAt: 'x',
    })
    await db.goals.add({ key: 'protein', kind: 'min', value: 140 })
    await db.favorites.put({ id: 'nevo:1' })
    await db.notes.put({ date: '2026-12-13', text: 'Volhouden' })
    await db.weights.put({ id: 'w1', at: '2026-12-13T08:00', kg: 80.5 })
    await db.body.put({ key: 'body', heightCm: 180 })
  })

  it('zet precies hetzelfde terug: onbekend blijft onbekend en 0 blijft 0', async () => {
    const before = await createBackup()
    await clear()
    await restoreBackup(parseBackup(JSON.stringify(before)))
    const after = await createBackup(new Date(before.createdAt))
    expect(after).toEqual(before)
    expect(after.products[0].nutrients.fat?.amount).toBe(0)
    expect('salt' in after.products[0].nutrients).toBe(false)
  })

  it('leest een back-up van vóór de favorieten', async () => {
    const { favorites: _, notes: __, weights: ___, body: ____, ...old } = await createBackup()
    await restoreBackup(parseBackup(JSON.stringify(old)))
    expect(await db.favorites.count()).toBe(0)
    expect(await db.entries.count()).toBe(1)
  })

  it('keurt vreemde of beschadigde bestanden af', async () => {
    const good = await createBackup()
    const broken = (changes: object) => JSON.stringify({ ...good, ...changes })
    expect(() => parseBackup('geen json')).toThrow()
    expect(() => parseBackup('{}')).toThrow()
    expect(() => parseBackup(broken({ format: 2 }))).toThrow(/nieuwere/)
    expect(() => parseBackup(broken({ goals: [{ key: 'onzin', kind: 'min', value: 1 }] }))).toThrow(/beschadigd/)
    expect(() =>
      parseBackup(broken({ products: [{ ...product, nutrients: { fat: { amount: null, complete: true } } }] })),
    ).toThrow(/beschadigd/)
    expect(() => parseBackup(broken({ entries: undefined }))).toThrow(/beschadigd/)
  })

  it('laat alles staan als terugzetten halverwege mislukt', async () => {
    const backup = await createBackup()
    const double = { ...backup, products: [product, product] }
    await expect(restoreBackup(double)).rejects.toThrow()
    expect(await db.products.count()).toBe(1)
    expect(await db.entries.count()).toBe(1)
  })
})

describe('back-up met recepten', () => {
  it('neemt recepten mee en keurt een kapot recept af', async () => {
    await clear()
    const ingredient = { ...snapshotOf(product), quantity: 100, unit: 'g', amount: 100 }
    await db.products.add(recipeToProduct('r1', 'Toetje', { ingredients: [ingredient], finalWeight: 100, servings: 1 }, 'x'))
    const backup = await createBackup()
    expect(parseBackup(JSON.stringify(backup)).products[0].recipe?.ingredients).toHaveLength(1)
    backup.products[0].recipe!.ingredients[0].amount = -1
    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/beschadigd/)
  })
})
