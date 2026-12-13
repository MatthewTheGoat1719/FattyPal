import { describe, expect, it } from 'vitest'
import { goalStatus, type Goal } from './goals'

const goal = (kind: Goal['kind'], value = 100): Goal => ({ key: 'protein', kind, value })
const full = (amount: number) => ({ amount, incomplete: 0 })
const partial = (amount: number | undefined) => ({ amount, incomplete: 1 })

describe('goalStatus', () => {
  it('rekent met volledige totalen', () => {
    expect(goalStatus(goal('min'), full(80))).toEqual({ state: 'remaining', amount: 20 })
    expect(goalStatus(goal('min'), full(120))).toEqual({ state: 'reached' })
    expect(goalStatus(goal('max'), full(120))).toEqual({ state: 'over', amount: 20 })
    expect(goalStatus(goal('target'), full(100))).toEqual({ state: 'reached' })
    expect(goalStatus(goal('max', 0.3), full(0.1 + 0.2))).toEqual({ state: 'reached' })
  })

  it('beweert niets dat onbekende waarden onzeker maken', () => {
    expect(goalStatus(goal('max'), partial(50))).toEqual({ state: 'uncertain' })
    expect(goalStatus(goal('min'), partial(undefined))).toEqual({ state: 'uncertain' })
    expect(goalStatus(goal('min'), partial(110))).toEqual({ state: 'reached' })
    expect(goalStatus(goal('max'), partial(110))).toEqual({ state: 'over', amount: 10 })
  })
})
