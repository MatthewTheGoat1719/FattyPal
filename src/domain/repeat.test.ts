import { describe, expect, it } from 'vitest'
import { snapshotOf, type LogEntry } from './log'
import type { Product } from './product'
import { recentEntries, relog } from './repeat'

const product = (energy: number, portion = 35): Product => ({
  id: 'p1',
  name: 'Brood',
  brand: '',
  barcode: '',
  source: 'own',
  basis: 'g',
  state: 'na',
  nutrients: { energy: { amount: energy, complete: true } },
  portions: [{ name: 'snee', amount: portion }],
  updatedAt: '',
})

const old: LogEntry = {
  ...snapshotOf(product(240)),
  id: 'e1',
  date: '2026-12-12',
  meal: 'breakfast',
  quantity: 2,
  unit: 'snee',
  amount: 70,
  createdAt: '2026-12-12T08:00:00Z',
}
const target = { id: 'e2', date: '2026-12-13', meal: 'lunch' as const, createdAt: '2026-12-13T12:00:00Z' }

describe('relog', () => {
  it('gebruikt de huidige waarden van het product', () => {
    const entry = relog(old, product(250, 40), target)
    expect(entry).toMatchObject({ ...target, quantity: 2, unit: 'snee', amount: 80 })
    expect(entry.per100.energy?.amount).toBe(250)
    expect(old.per100.energy?.amount).toBe(240)
  })

  it('valt terug op toen als het product of de portie weg is', () => {
    expect(relog(old, undefined, target)).toMatchObject({ ...target, amount: 70 })
    const renamed = { ...product(250), portions: [] }
    expect(relog(old, renamed, target).per100.energy?.amount).toBe(240)
  })
})

describe('recentEntries', () => {
  it('toont elk product één keer met de laatste hoeveelheid', () => {
    const later = { ...old, id: 'e3', quantity: 1, createdAt: '2026-12-13T08:00:00Z' }
    const other = { ...old, id: 'e4', productId: 'p2', createdAt: '2026-12-11T08:00:00Z' }
    expect(recentEntries([old, other, later]).map((e) => e.id)).toEqual(['e3', 'e4'])
    expect(recentEntries([old, other], 1)).toHaveLength(1)
  })
})
