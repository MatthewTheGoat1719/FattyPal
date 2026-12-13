import { NUTRIENT_KEYS, type NutrientKey } from './nutrients'
import type { Nutrients, PrepState, Product } from './product'

/** CC BY 4.0: bron, licentie en dat er iets is aangepast moeten erbij staan. */
export const BLS_REFERENCE =
  'Gegevens uit het Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut (2025), ' +
  'DOI 10.25826/Data20251217-134202-0, licentie CC BY 4.0. Namen vertaald naar het Nederlands.'

export interface BlsFood {
  c: string
  n: string
  v: Partial<Record<NutrientKey, number>>
  t?: NutrientKey[]
}

/** Afgeleid uit de naam; de naam zelf blijft altijd zichtbaar. */
export function stateFromName(name: string): PrepState {
  if (/\brauwe?\b/i.test(name)) return 'raw'
  if (/\b(gekookte?|gebakken|gefrituurde?|gestoofde?|gegrilde?|geroosterde?|gestoomde?|gesmoorde?|gepocheerde?|bereide?|uit de oven)\b/i.test(name)) {
    return 'prepared'
  }
  return 'na'
}

export function blsToProduct(food: BlsFood, version: string): Product {
  const nutrients: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const amount = food.v[key]
    if (amount !== undefined) nutrients[key] = { amount, complete: true }
  }
  return {
    id: `bls:${food.c}`,
    name: food.n,
    brand: '',
    barcode: '',
    source: 'bls',
    sourceVersion: version,
    basis: 'g',
    state: stateFromName(food.n),
    nutrients,
    traces: food.t,
    portions: [],
    updatedAt: '',
  }
}
