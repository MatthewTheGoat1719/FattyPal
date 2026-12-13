import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../domain/log'
import { planSync } from './plan'

const entry = (id: string, amount: number) => ({ id, amount }) as LogEntry

describe('planSync', () => {
  const first = planSync([entry('a', 100), entry('b', 50)], {})

  it('zet de eerste keer alles online', () => {
    expect(first.upsert.map((e) => e.id)).toEqual(['a', 'b'])
    expect(first.remove).toEqual([])
  })

  it('stuurt daarna alleen wat veranderd of weg is', () => {
    const next = planSync([entry('a', 120)], first.next)
    expect(next.upsert.map((e) => e.id)).toEqual(['a'])
    expect(next.remove).toEqual(['b'])
    expect(planSync([entry('a', 120)], next.next).upsert).toEqual([])
  })

  it('wist niets vanaf een toestel dat niets heeft geplaatst', () => {
    expect(planSync([], {}).remove).toEqual([])
  })
})
