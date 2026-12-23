import { describe, expect, it } from 'vitest'
import type { LogEntry } from './log'
import { weekSummary } from './week'

const entry = (date: string, per100: LogEntry['per100'], amount = 100) => ({ date, per100, amount }) as LogEntry
const energy = (amount: number) => ({ energy: { amount, complete: true } })

describe('weekSummary', () => {
  it('middelt over gelogde dagen binnen de laatste 7', () => {
    const summary = weekSummary(
      [entry('2026-12-13', energy(100)), entry('2026-12-13', energy(100), 200), entry('2026-12-07', energy(500)), entry('2026-12-06', energy(9000))],
      '2026-12-13',
    )
    expect(summary).toMatchObject({ start: '2026-12-07', logged: 2, energy: 400, protein: undefined })
  })

  it('laat een dag met alleen iets van 0 kcal uit het gemiddelde', () => {
    expect(weekSummary([entry('2026-12-13', energy(0)), entry('2026-12-12', energy(300))], '2026-12-13').energy).toBe(300)
  })

  it('rekent een dag zonder bekende energie niet als 0', () => {
    const summary = weekSummary([entry('2026-12-13', {}), entry('2026-12-12', energy(300))], '2026-12-13')
    expect(summary).toMatchObject({ logged: 2, energy: 300 })
  })
})
