import { clean, nutrientsFor, sumNutrients } from './calc'
import type { FoodSnapshot } from './log'
import { NUTRIENT_KEYS } from './nutrients'
import type { Nutrients, Product, Recipe } from './product'

export interface Ingredient extends FoodSnapshot {
  /** Ingevoerd getal en eenheid ('g', 'ml' of een portie). */
  quantity: number
  unit: string
  /** In de basiseenheid van het ingrediënt. */
  amount: number
}

/** Voedingswaarde van het hele gerecht. */
export function recipeTotals(ingredients: Ingredient[]): Nutrients {
  const totals = sumNutrients(ingredients.map((i) => nutrientsFor(i.per100, i.amount)))
  const result: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const { amount, incomplete } = totals[key]
    // Niets bekend: de waarde blijft weg. Deels bekend: een ondergrens.
    if (amount !== undefined && ingredients.length > 0) result[key] = { amount, complete: incomplete === 0 }
  }
  return result
}

/** Verdeelt het geheel over het gewicht van het eindresultaat. */
export function per100FromTotals(totals: Nutrients, finalWeight: number): Nutrients {
  const result: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const value = totals[key]
    if (value) result[key] = { amount: clean((value.amount * 100) / finalWeight), complete: value.complete }
  }
  return result
}

export const servingWeight = (recipe: Pick<Recipe, 'finalWeight' | 'servings'>) =>
  clean(recipe.finalWeight / recipe.servings)

export function recipeToProduct(id: string, name: string, recipe: Recipe, now: string): Product {
  return {
    id,
    name,
    brand: '',
    barcode: '',
    source: 'own',
    basis: 'g',
    state: 'prepared',
    nutrients: per100FromTotals(recipeTotals(recipe.ingredients), recipe.finalWeight),
    portions: [{ name: '1 portie', amount: servingWeight(recipe) }],
    recipe,
    updatedAt: now,
  }
}
