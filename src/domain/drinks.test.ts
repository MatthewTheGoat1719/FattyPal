import { describe, expect, it } from 'vitest'
import { COFFEES, drinkTotals, estimateCaffeine, isVolume, type Drink } from './drinks'

const drink = (kind: Drink['kind'], ml: number, caffeine?: number): Drink => ({
  id: String(Math.random()),
  date: '2026-12-14',
  createdAt: '',
  kind,
  ml,
  caffeine,
})

describe('water en koffie', () => {
  it('telt water en koffie apart', () => {
    const totals = drinkTotals([drink('water', 250), drink('water', 330.5), drink('coffee', 200, 90), drink('coffee', 60, 80)])
    expect(totals).toEqual({ water: 580.5, cups: 2, caffeine: 170 })
  })

  it('is nul zonder drinken', () => {
    expect(drinkTotals([])).toEqual({ water: 0, cups: 0, caffeine: 0 })
  })

  it('schat een eigen kop als filterkoffie', () => {
    expect(estimateCaffeine(COFFEES[0].ml)).toBe(90)
    expect(estimateCaffeine(300)).toBe(135)
  })

  it('weigert onmogelijke hoeveelheden', () => {
    expect([0, -1, 5001].map(isVolume)).toEqual([false, false, false])
    expect(isVolume(250)).toBe(true)
  })
})
