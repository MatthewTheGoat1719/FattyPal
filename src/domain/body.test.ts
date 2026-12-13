import { describe, expect, it } from 'vitest'
import { ageOn, bmi, chartScale, isWeightValue, nowLocal } from './body'

describe('lichaam', () => {
  it('rekent BMI en leeftijd uit', () => {
    expect(bmi(80, 200)).toBe(20)
    expect(ageOn('2000-12-14', '2026-12-13')).toBe(25)
    expect(ageOn('2000-12-13', '2026-12-13')).toBe(26)
  })

  it('weigert onmogelijke gewichten', () => {
    expect([19, 20, 400, 401].map(isWeightValue)).toEqual([false, true, true, false])
  })

  it('geeft de lokale tijd voor het invoerveld', () => {
    expect(nowLocal(new Date(2026, 0, 5, 7, 3))).toBe('2026-01-05T07:03')
  })

  it('zet metingen op schaal in de tijd', () => {
    const w = (at: string, kg: number) => ({ id: at, at, kg })
    const { low, high, points } = chartScale(
      [w('2026-01-01T08:00', 80), w('2026-01-02T08:00', 81), w('2026-01-05T08:00', 80)],
      100,
      50,
    )
    expect([low, high]).toEqual([79.5, 81.5])
    expect(points.map((p) => p.x)).toEqual([0, 25, 100])
    expect(points[1].y).toBeCloseTo(12.5)
    expect(chartScale([w('2026-01-01T08:00', 80)], 100, 50).points[0]).toMatchObject({ x: 50, y: 25 })
  })
})
