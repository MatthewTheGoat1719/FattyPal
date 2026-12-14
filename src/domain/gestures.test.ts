import { describe, expect, it } from 'vitest'
import { deletesRow, rowOffset } from './gestures'

describe('een regel wegvegen', () => {
  it('schuift alleen bij een duidelijke veeg naar links', () => {
    expect(rowOffset(40, 0, false)).toBe(0)
    expect(rowOffset(-8, 0, false)).toBe(0)
    expect(rowOffset(-30, 40, false)).toBe(0)
    expect(rowOffset(-30, 5, false)).toBe(-30)
    expect(rowOffset(-30, 60, true)).toBe(-30)
    expect(rowOffset(-600, 0, true)).toBe(-240)
  })

  it('wist pas als je ver genoeg veegt', () => {
    expect(deletesRow(-109)).toBe(false)
    expect(deletesRow(-110)).toBe(true)
  })
})
