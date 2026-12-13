import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../domain/log'
import { planSync, withPhoto } from './plan'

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

describe('withPhoto', () => {
  const photo = 'data:image/jpeg;base64,AAAA'

  it('voegt de foto toe en verandert niets zonder foto', () => {
    expect(withPhoto({ id: 'a' } as { id: string; photo?: string }, photo)).toEqual({ id: 'a', photo })
    expect(JSON.stringify(withPhoto({ id: 'a' } as { id: string; photo?: string }, undefined))).toBe('{"id":"a"}')
  })

  it('laat de foto weg als de rij te groot zou worden', () => {
    const big = { id: 'a', note: 'x'.repeat(20_000) } as { id: string; note: string; photo?: string }
    expect(withPhoto(big, 'y'.repeat(10_000))).not.toHaveProperty('photo')
  })
})
