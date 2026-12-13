import { describe, expect, it } from 'vitest'
import { breakdown } from './breakdown'
import { dayTotals, type LogEntry, type Meal } from './log'

const entry = (id: string, meal: Meal, protein?: number) =>
  ({
    id,
    name: id,
    meal,
    amount: 200,
    per100: protein === undefined ? {} : { protein: { amount: protein, complete: true } },
  }) as unknown as LogEntry

const entries = [entry('kwark', 'breakfast', 10), entry('saus', 'dinner'), entry('brood', 'breakfast', 4.5)]

describe('breakdown', () => {
  it('telt per maaltijd op, in de volgorde van de dag', () => {
    const shares = breakdown(entries, 'protein')
    expect(shares.map((s) => [s.meal, s.total])).toEqual([
      ['breakfast', 29],
      ['dinner', undefined],
    ])
    expect(shares[0].items.map((i) => i.amount)).toEqual([20, 9])
  })
})

describe('dayTotals', () => {
  it('slaat onbekende waarden over zonder het totaal te markeren', () => {
    expect(dayTotals(entries).protein).toEqual({ amount: 29, incomplete: 0 })
    expect(dayTotals([entries[1]]).protein.amount).toBeUndefined()
  })
})
