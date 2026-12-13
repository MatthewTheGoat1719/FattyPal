import { describe, expect, it } from 'vitest'
import { addDays, dateLabel, toDateString } from './dates'
import { baseAmountFor, dayTotals, snapshotOf, unitsFor, type LogEntry } from './log'
import type { Product } from './product'

const product: Product = {
  id: 'p1',
  name: 'Brood',
  brand: '',
  barcode: '',
  source: 'own',
  basis: 'g',
  state: 'na',
  nutrients: { energy: { amount: 240, complete: true } },
  portions: [{ name: '1 snee', amount: 35.5 }],
  updatedAt: '',
}

const entry = (amount: number): LogEntry => ({
  ...snapshotOf(product),
  id: String(amount),
  date: '2026-12-13',
  meal: 'lunch',
  quantity: amount,
  unit: 'g',
  amount,
  createdAt: '',
})

describe('hoeveelheid', () => {
  it('rekent porties en grammen om', () => {
    expect(unitsFor(product)).toEqual(['1 snee', 'g'])
    expect(baseAmountFor(product, 2, '1 snee')).toBe(71)
    expect(baseAmountFor(product, 37.5, 'g')).toBe(37.5)
  })

  it('biedt ml alleen met een dichtheid', () => {
    expect(baseAmountFor(product, 10, 'ml')).toBeUndefined()
    expect(unitsFor({ ...product, density: 0.5 })).toContain('ml')
    expect(baseAmountFor({ ...product, density: 0.5 }, 10, 'ml')).toBe(5)
  })
})

describe('geschiedenis', () => {
  it('verandert niet als het product later wijzigt', () => {
    const copy = structuredClone(product)
    const saved = { ...entry(100), ...snapshotOf(copy) }
    copy.nutrients.energy!.amount = 999
    copy.portions[0].amount = 1
    expect(dayTotals([saved]).energy.amount).toBe(240)
    expect(saved.portions[0].amount).toBe(35.5)
  })

  it('telt regels van een dag op', () => {
    const totals = dayTotals([entry(100), entry(50)])
    expect(totals.energy).toEqual({ amount: 360, incomplete: 0 })
    // Onbekend telt niet mee en wordt in het dagoverzicht niet gemarkeerd.
    expect(totals.protein).toEqual({ amount: undefined, incomplete: 0 })
  })
})

describe('datums', () => {
  it('gebruikt de lokale datum', () => {
    expect(toDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('telt dagen over maand, jaar en zomertijd', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
  })

  it('noemt vandaag en gisteren bij naam', () => {
    expect(dateLabel('2026-12-13', '2026-12-13')).toBe('Vandaag')
    expect(dateLabel('2026-12-12', '2026-12-13')).toBe('Gisteren')
  })
})
