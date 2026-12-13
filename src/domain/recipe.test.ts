import { describe, expect, it } from 'vitest'
import { nutrientsFor } from './calc'
import { per100FromTotals, recipeToProduct, recipeTotals, type Ingredient } from './recipe'

const known = (amount: number) => ({ amount, complete: true })
const ingredient = (amount: number, per100: Ingredient['per100']): Ingredient => ({
  productId: 'x',
  name: 'x',
  brand: '',
  source: 'own',
  basis: 'g',
  portions: [],
  per100,
  quantity: amount,
  unit: 'g',
  amount,
})

const oats = ingredient(50, { energy: known(370), protein: known(13), fiber: known(10) })
const milk = ingredient(200, { energy: known(45), protein: known(3.4) })

describe('recept', () => {
  it('telt ingrediënten op en markeert deels onbekende waarden', () => {
    const totals = recipeTotals([oats, milk])
    expect(totals.energy).toEqual(known(275))
    expect(totals.protein).toEqual(known(13.3))
    expect(totals.fiber).toEqual({ amount: 5, complete: false })
    expect(totals.salt).toBeUndefined()
    expect(recipeTotals([])).toEqual({})
  })

  it('rekent per 100 g met het gewicht van het eindresultaat', () => {
    // Ingedikt van 250 g naar 220 g.
    const per100 = per100FromTotals(recipeTotals([oats, milk]), 220)
    expect(per100.energy?.amount).toBe(125)
    expect(per100.fiber?.complete).toBe(false)
  })

  it('geeft per portie weer het juiste deel', () => {
    const product = recipeToProduct('r1', 'Pap', { ingredients: [oats, milk], finalWeight: 220, servings: 2 }, 'x')
    expect(product.portions).toEqual([{ name: '1 portie', amount: 110 }])
    expect(nutrientsFor(product.nutrients, 110).energy?.amount).toBe(137.5)
  })
})
