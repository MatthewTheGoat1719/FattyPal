import { nutrientsFor, portionsToBaseAmount, sumNutrients, toBaseAmount } from './calc'
import type { BaseUnit, Nutrients, Portion, Product, Source } from './product'

export const MEALS = {
  breakfast: 'Ontbijt',
  lunch: 'Lunch',
  dinner: 'Diner',
  snack: 'Tussendoor',
} as const
export type Meal = keyof typeof MEALS

/** Alles van het product wat nodig is om een regel later nog te kunnen lezen en aanpassen. */
export interface FoodSnapshot {
  productId: string
  name: string
  brand: string
  source: Source
  sourceVersion?: string
  basis: BaseUnit
  density?: number
  portions: Portion[]
  /** Voedingswaarden per 100 g/ml op het moment van loggen. */
  per100: Nutrients
}

export interface LogEntry extends FoodSnapshot {
  id: string
  /** Lokale datum, jjjj-mm-dd. */
  date: string
  meal: Meal
  /** Ingevoerd getal. */
  quantity: number
  /** 'g', 'ml' of de naam van een portie. */
  unit: string
  /** Omgerekend naar de basiseenheid (g of ml). */
  amount: number
  createdAt: string
}

/** Een losse kopie, zodat latere productwijzigingen de geschiedenis niet raken. */
export function snapshotOf(product: Product): FoodSnapshot {
  return structuredClone({
    productId: product.id,
    name: product.name,
    brand: product.brand,
    source: product.source,
    sourceVersion: product.sourceVersion,
    basis: product.basis,
    density: product.density,
    portions: product.portions,
    per100: product.nutrients,
  })
}

export function unitsFor(food: Pick<FoodSnapshot, 'basis' | 'density' | 'portions'>): string[] {
  const other: BaseUnit = food.basis === 'g' ? 'ml' : 'g'
  return [...food.portions.map((p) => p.name), food.basis, ...(food.density ? [other] : [])]
}

/** undefined als de hoeveelheid niet om te rekenen is. */
export function baseAmountFor(
  food: Pick<FoodSnapshot, 'basis' | 'density' | 'portions'>,
  quantity: number,
  unit: string,
): number | undefined {
  if (unit === 'g' || unit === 'ml') return toBaseAmount(quantity, unit, food)
  const portion = food.portions.find((p) => p.name === unit)
  return portion && portionsToBaseAmount(quantity, portion.amount)
}

export const entryNutrients = (entry: LogEntry) => nutrientsFor(entry.per100, entry.amount)

/**
 * Totalen van het dagoverzicht: onbekende waarden tellen niet mee en worden daar
 * niet gemarkeerd (keuze van de gebruiker). Bij het product blijft "onbekend" staan.
 */
export function dayTotals(entries: LogEntry[]) {
  const totals = sumNutrients(entries.map(entryNutrients))
  for (const total of Object.values(totals)) total.incomplete = 0
  return totals
}
