import { describe, expect, it } from 'vitest'
import { weekOf } from './dates'
import { swipeDirection } from './gestures'
import { mealForHour } from './meals'

describe('vegen', () => {
  it('gaat naar links vooruit en naar rechts terug', () => {
    expect(swipeDirection(-100, 10)).toBe(1)
    expect(swipeDirection(100, -10)).toBe(-1)
  })

  it('negeert korte en schuine bewegingen', () => {
    expect(swipeDirection(40, 0)).toBe(0)
    expect(swipeDirection(100, 90)).toBe(0)
  })
})

describe('weekOf', () => {
  it('loopt van maandag tot en met zondag, ook over de jaargrens', () => {
    // 13 december 2026 is een zondag.
    expect(weekOf('2026-12-13')[0]).toBe('2026-12-07')
    expect(weekOf('2026-12-13')[6]).toBe('2026-12-13')
    expect(weekOf('2027-01-01')).toContain('2026-12-28')
  })
})

describe('mealForHour', () => {
  it('kiest de maaltijd bij het uur', () => {
    expect([8, 12, 16, 18, 23].map(mealForHour)).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack'])
  })
})
