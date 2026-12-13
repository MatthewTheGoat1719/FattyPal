import { saltFromSodium } from './calc'
import { NUTRIENT_KEYS, type NutrientKey } from './nutrients'
import type { Nutrients, PrepState, Product } from './product'

export const NEVO_REFERENCE =
  'Gebaseerd op gegevens van NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere bronnen.'

export interface NevoFood {
  c: number
  n: string
  s?: string
  u: 'g' | 'ml'
  v: Partial<Record<NutrientKey, number>>
  t?: NutrientKey[]
}

/** Afgeleid uit de naam; de naam zelf blijft altijd zichtbaar. */
export function stateFromName(name: string): PrepState {
  if (/\brauwe?\b/i.test(name)) return 'raw'
  if (/\b(gekookte?|gebakken|gefrituurde?|gestoofde?|gegrilde?|geroosterde?|gestoomde?|gewokte?|bereide?)\b/i.test(name)) {
    return 'prepared'
  }
  return 'na'
}

export function nevoToProduct(food: NevoFood, version: string): Product {
  const nutrients: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const amount = food.v[key]
    if (amount !== undefined) nutrients[key] = { amount, complete: true }
  }
  // NEVO geeft natrium; zout rekenen we daaruit.
  if (food.v.sodium !== undefined) nutrients.salt = { amount: saltFromSodium(food.v.sodium), complete: true }
  return {
    id: `nevo:${food.c}`,
    name: food.n,
    brand: '',
    barcode: '',
    source: 'nevo',
    sourceVersion: version,
    basis: food.u,
    state: stateFromName(food.n),
    nutrients,
    traces: food.t,
    synonym: food.s,
    portions: [],
    updatedAt: '',
  }
}
