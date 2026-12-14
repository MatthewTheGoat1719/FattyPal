import { describe, expect, it } from 'vitest'
import { adviceFor } from './advice'

const today = '2026-12-14'
const man = { sex: 'man' as const, birthDate: '1990-01-01' }
const vrouw = { sex: 'vrouw' as const, birthDate: '1990-01-01' }

describe('advieswaarden', () => {
  it('volgt geslacht', () => {
    const m = adviceFor(man, today)
    const v = adviceFor(vrouw, today)
    expect([m.magnesium?.value, v.magnesium?.value]).toEqual([350, 300])
    expect([m.vitC?.value, v.vitC?.value]).toEqual([110, 95])
    expect([m.iron?.value, v.iron?.value]).toEqual([11, 16])
    expect([m.vitA?.value, v.vitA?.value]).toEqual([750, 650])
  })

  it('volgt leeftijd', () => {
    expect(adviceFor({ ...man, birthDate: '2005-01-01' }, today).calcium?.value).toBe(1000)
    expect(adviceFor(man, today).calcium?.value).toBe(950)
  })

  it('rekent B1 en niacine uit de energiebehoefte', () => {
    // Man van 36: 10,8 MJ.
    expect(adviceFor(man, today).vitB1?.value).toBeCloseTo(1.08, 9)
    expect(adviceFor(man, today).niacin?.value).toBeCloseTo(17.28, 9)
    expect(adviceFor({ ...man, birthDate: '1940-01-01' }, today).vitB1).toBeUndefined()
  })

  it('geeft niets zonder gegevens of onder de 18', () => {
    expect(adviceFor({}, today)).toEqual({})
    expect(adviceFor({ sex: 'man' }, today)).toEqual({})
    expect(adviceFor({ sex: 'anders', birthDate: '1990-01-01' }, today)).toEqual({})
    expect(adviceFor({ sex: 'man', birthDate: '2010-01-01' }, today)).toEqual({})
  })

  it('heeft niets voor stoffen zonder advies in de bron', () => {
    expect(adviceFor(man, today).sodium).toBeUndefined()
    expect(adviceFor(man, today).cholesterol).toBeUndefined()
  })
})
