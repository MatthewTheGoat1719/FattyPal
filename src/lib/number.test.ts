import { describe, expect, it } from 'vitest'
import { formatNumber, parseNumber } from './number'

describe('parseNumber', () => {
  it('leest komma en punt', () => {
    expect(parseNumber('12,5')).toBe(12.5)
    expect(parseNumber('12.5')).toBe(12.5)
    expect(parseNumber(' 0,5 ')).toBe(0.5)
  })

  it('houdt een echte 0 als 0', () => {
    expect(parseNumber('0')).toBe(0)
  })

  it('geeft onbekend bij lege of ongeldige invoer, nooit 0', () => {
    for (const input of ['', '   ', 'abc', ',', '-1', '1,2,3', '1.000,5']) {
      expect(parseNumber(input)).toBeUndefined()
    }
  })
})

describe('formatNumber', () => {
  it('gebruikt een komma', () => {
    expect(formatNumber(12.5)).toBe('12,5')
  })

  it('rondt alleen de weergave af', () => {
    expect(formatNumber(2.345, 2)).toBe('2,35')
    expect(formatNumber(100)).toBe('100')
  })
})
