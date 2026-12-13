import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, listProducts } from './db'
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
