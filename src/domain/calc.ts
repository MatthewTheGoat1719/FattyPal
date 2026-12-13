import { NUTRIENT_KEYS, type NutrientKey } from './nutrients'
import type { BaseUnit, Nutrients, Product } from './product'

/** Haalt ruis van kommagetallen weg (0,1 + 0,2), zonder echt af te ronden. */
export function clean(value: number): number {
  return Number(value.toPrecision(12))
}

/**
 * Rekent gram of ml om naar de basiseenheid van het product.
 * Zonder dichtheid is omrekenen tussen g en ml niet mogelijk: undefined.
 */
export function toBaseAmount(
  quantity: number,
  unit: BaseUnit,
  product: Pick<Product, 'basis' | 'density'>,
): number | undefined {
  if (unit === product.basis) return quantity
  if (!product.density || product.density <= 0) return undefined
  return clean(unit === 'ml' ? quantity * product.density : quantity / product.density)
}

/** Aantal porties (bijv. 2 sneetjes) naar gram of ml. */
export function portionsToBaseAmount(count: number, portionAmount: number): number {
  return clean(count * portionAmount)
}

/** Waarden per 100 g/ml omgerekend naar de gegeten hoeveelheid. */
export function nutrientsFor(per100: Nutrients, amount: number): Nutrients {
  const result: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const value = per100[key]
    if (value) {
      result[key] = { amount: clean((value.amount * amount) / 100), complete: value.complete }
    }
  }
  return result
}

export interface Total {
  /** Som van de bekende waarden; undefined als niets bekend is. */
  amount: number | undefined
  /** Aantal regels waarvan de waarde (deels) onbekend is. */
  incomplete: number
}

export function sumNutrients(items: Nutrients[]): Record<NutrientKey, Total> {
  const totals = {} as Record<NutrientKey, Total>
  for (const key of NUTRIENT_KEYS) {
    let sum = 0
    let known = 0
    let incomplete = 0
    for (const item of items) {
      const value = item[key]
      if (value) {
        sum += value.amount
        known += 1
      }
      if (!value || !value.complete) incomplete += 1
    }
    // Een lege dag is echt 0; alleen onbekende regels geven geen getal.
    totals[key] = { amount: known > 0 || items.length === 0 ? clean(sum) : undefined, incomplete }
  }
  return totals
}

/** Zout (g) = natrium (mg) x 2,5 / 1000, zoals op EU-etiketten. */
export function saltFromSodium(sodiumMg: number): number {
  return clean((sodiumMg * 2.5) / 1000)
}

export function sodiumFromSalt(saltG: number): number {
  return clean((saltG * 1000) / 2.5)
}
