import { describe, expect, it } from 'vitest'
import { dateTitle, weekOf } from './dates'
import { magnet, swipeDirection, tiltFor } from './gestures'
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

describe('beweging', () => {
  it('trekt de knop naar de vinger, maar alleen dichtbij en nooit ver', () => {
    expect(magnet(200, 0)).toEqual({ x: 0, y: 0 })
    expect(magnet(0, 0)).toEqual({ x: 0, y: 0 })
    expect(magnet(30, 0).x).toBeGreaterThan(0)
    expect(magnet(-30, 0).x).toBeLessThan(0)
    expect(Math.abs(magnet(40, 40).x)).toBeLessThan(8)
  })

  it('kantelt mee met de snelheid, met een grens', () => {
    expect(tiltFor(0.5)).toBe(3)
    expect(tiltFor(-9)).toBe(-7)
  })
})

describe('dateTitle', () => {
  it('toont de dag van de week met het getal, en of het vandaag is', () => {
    expect(dateTitle('2026-12-23', '2026-12-23')).toEqual({ day: 'Woensdag 23', month: 'december · vandaag' })
    expect(dateTitle('2027-01-01', '2026-12-23')).toEqual({ day: 'Vrijdag 1', month: 'januari' })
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
