import { describe, expect, it } from 'vitest'
import { canonical, merge, print } from './merge'

const map = (items: Record<string, unknown>) => new Map(Object.entries(items))
const run = (
  local: Record<string, unknown>,
  synced: Record<string, unknown>,
  remote: Record<string, unknown>,
  first = false,
  preferLocal = true,
) =>
  merge({
    local: map(local),
    base: Object.fromEntries(Object.entries(synced).map(([k, v]) => [k, print(v)!])),
    remote: Object.entries(remote).map(([key, data]) => ({ key, data })),
    first,
    preferLocal,
  })

describe('gelijk maken tussen apparaten', () => {
  it('let niet op de volgorde van velden', () => {
    expect(canonical({ b: 1, a: [{ d: 2, c: undefined }] })).toBe(canonical({ a: [{ d: 2 }], b: 1 }))
  })

  it('stuurt nieuw, gewijzigd en gewist omhoog', () => {
    const result = run({ a: 1, b: 3 }, { b: 2, c: 4 }, {})
    expect(result.push).toEqual([
      { key: 'a', data: 1 },
      { key: 'b', data: 3 },
      { key: 'c', data: null },
    ])
    expect(result.apply).toEqual([])
  })

  it('neemt over wat elders nieuw, gewijzigd of gewist is', () => {
    const result = run({ b: 2, c: 4 }, { b: 2, c: 4 }, { a: 1, b: 3, c: null })
    expect(result.apply.sort((x, y) => x.key.localeCompare(y.key))).toEqual([
      { key: 'a', data: 1 },
      { key: 'b', data: 3 },
      { key: 'c', data: null },
    ])
    expect(result.push).toEqual([])
    expect(Object.keys(result.base).sort()).toEqual(['a', 'b'])
  })

  it('doet niets als alles al gelijk is', () => {
    const result = run({ a: { x: 1, y: 2 } }, { a: { x: 1, y: 2 } }, { a: { y: 2, x: 1 } })
    expect([result.apply, result.push]).toEqual([[], []])
  })

  it('voegt de eerste keer samen zonder iets te wissen', () => {
    const result = run({ a: 1 }, {}, { b: 2 }, true)
    expect(result.push).toEqual([{ key: 'a', data: 1 }])
    expect(result.apply).toEqual([{ key: 'b', data: 2 }])
  })

  it('laat de eerste keer de app winnen, welke ook eerst was', () => {
    // De app komt na de browser.
    expect(run({ a: 'app' }, {}, { a: 'safari' }, true, true).push).toEqual([{ key: 'a', data: 'app' }])
    // De browser komt na de app.
    expect(run({ a: 'safari' }, {}, { a: 'app' }, true, false).apply).toEqual([{ key: 'a', data: 'app' }])
    expect(run({ a: 'safari' }, {}, { a: null }, true, false).apply).toEqual([{ key: 'a', data: null }])
  })

  it('laat daarna bij een botsing de laatste winnen', () => {
    expect(run({ a: 3 }, { a: 1 }, { a: 2 }).push).toEqual([{ key: 'a', data: 3 }])
  })

  it('zet iets terug dat na wissen ongedaan is gemaakt', () => {
    expect(run({ a: 1 }, {}, { a: null }).push).toEqual([{ key: 'a', data: 1 }])
  })
})
