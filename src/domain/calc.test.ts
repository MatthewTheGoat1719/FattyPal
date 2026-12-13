import { describe, expect, it } from 'vitest'
import {
  nutrientsFor,
  portionsToBaseAmount,
  saltFromSodium,
  sodiumFromSalt,
  sumNutrients,
  toBaseAmount,
} from './calc'
import type { Nutrients } from './product'

const known = (amount: number) => ({ amount, complete: true })

describe('toBaseAmount', () => {
  it('houdt dezelfde eenheid gelijk', () => {
    expect(toBaseAmount(37.5, 'g', { basis: 'g' })).toBe(37.5)
    expect(toBaseAmount(200, 'ml', { basis: 'ml' })).toBe(200)
  })

  it('rekent alleen tussen g en ml met een dichtheid', () => {
    expect(toBaseAmount(100, 'ml', { basis: 'g', density: 1.03 })).toBe(103)
    expect(toBaseAmount(103, 'g', { basis: 'ml', density: 1.03 })).toBe(100)
    expect(toBaseAmount(100, 'ml', { basis: 'g' })).toBeUndefined()
    expect(toBaseAmount(100, 'g', { basis: 'ml', density: 0 })).toBeUndefined()
  })
})

describe('porties', () => {
  it('rekent porties om, ook halve', () => {
    expect(portionsToBaseAmount(2, 35)).toBe(70)
    expect(portionsToBaseAmount(0.5, 35)).toBe(17.5)
    expect(portionsToBaseAmount(3, 0.1)).toBe(0.3)
  })
})

describe('nutrientsFor', () => {
  it('schaalt vanaf 100', () => {
    const result = nutrientsFor({ energy: known(250), protein: known(8) }, 37.5)
    expect(result.energy?.amount).toBe(93.75)
    expect(result.protein?.amount).toBe(3)
  })

  it('houdt onbekend onbekend en een echte 0 op 0', () => {
    const result = nutrientsFor({ sugars: known(0) }, 50)
    expect(result.sugars?.amount).toBe(0)
    expect(result.fiber).toBeUndefined()
  })

  it('neemt onvolledigheid mee', () => {
    const result = nutrientsFor({ iron: { amount: 2, complete: false } }, 50)
    expect(result.iron).toEqual({ amount: 1, complete: false })
  })
})

describe('sumNutrients', () => {
  const items: Nutrients[] = [
    { protein: known(10), fiber: known(2) },
    { protein: known(0.1) },
    { protein: known(0.2), fiber: { amount: 1, complete: false } },
  ]

  it('telt op zonder kommaruis', () => {
    expect(sumNutrients(items).protein).toEqual({ amount: 10.3, incomplete: 0 })
  })

  it('meldt hoeveel regels onvolledig zijn', () => {
    expect(sumNutrients(items).fiber).toEqual({ amount: 3, incomplete: 2 })
  })

  it('geeft geen 0 als niets bekend is', () => {
    expect(sumNutrients(items).salt).toEqual({ amount: undefined, incomplete: 3 })
  })

  it('geeft 0 voor een lege dag', () => {
    expect(sumNutrients([]).energy).toEqual({ amount: 0, incomplete: 0 })
  })
})

describe('zout en natrium', () => {
  it('rekent beide kanten op', () => {
    expect(saltFromSodium(400)).toBe(1)
    expect(sodiumFromSalt(1.2)).toBe(480)
  })
})
