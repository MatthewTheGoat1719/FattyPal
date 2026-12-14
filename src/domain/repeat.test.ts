import { describe, expect, it } from 'vitest'
import { snapshotOf, type LogEntry } from './log'
import type { Product } from './product'
import { recentEntries, relog, takeOver } from './repeat'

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

describe('overnemen van een vriend', () => {
  it('maakt nieuwe regels met dezelfde waarden in de gekozen maaltijd', () => {
    const theirs = [old, { ...old, id: 'e9' }]
    const mine = takeOver(theirs, '2026-12-14', 'dinner', new Date('2026-12-14T18:00:00Z'))
    expect(mine.map((e) => [e.date, e.meal, e.amount])).toEqual([
      ['2026-12-14', 'dinner', 70],
      ['2026-12-14', 'dinner', 70],
    ])
    expect(mine[0].per100).toEqual(old.per100)
    expect(mine[0].id).not.toBe(old.id)
    expect(mine[0].id).not.toBe(mine[1].id)
    expect(mine[0].createdAt < mine[1].createdAt).toBe(true)
  })

  it('laat het origineel met rust en neemt geen onbekende velden mee', () => {
    const theirs = { ...old, extra: 'x' } as LogEntry
    const [mine] = takeOver([theirs], '2026-12-14', 'lunch')
    expect('extra' in mine).toBe(false)
    mine.per100.energy!.amount = 1
    expect(old.per100.energy!.amount).toBe(240)
  })
})
