import { clean } from './calc'
import type { NutrientKey } from './nutrients'
import { NUTRIENTS } from './nutrients'
import type { BaseUnit, Nutrients, Product } from './product'

export const OFF_REFERENCE =
  'Winkelproducten en barcodes: © bijdragers van Open Food Facts (openfoodfacts.org), beschikbaar onder de Open Database License (ODbL) 1.0. ' +
  'De lijst in de app (/winkel.txt) is daaruit gemaakt, zonder producten met ontbrekende of tegenstrijdige waarden, en valt onder dezelfde licentie.'

/** Voedingsstof in de app -> naam bij Open Food Facts. */
const OFF_NAMES: Partial<Record<NutrientKey, string>> = {
  protein: 'proteins', carbs: 'carbohydrates', sugars: 'sugars', fat: 'fat', satFat: 'saturated-fat',
  fiber: 'fiber', salt: 'salt', sodium: 'sodium', potassium: 'potassium', calcium: 'calcium',
  phosphorus: 'phosphorus', magnesium: 'magnesium', iron: 'iron', zinc: 'zinc', iodine: 'iodine',
  selenium: 'selenium', vitA: 'vitamin-a', vitB1: 'vitamin-b1', vitB2: 'vitamin-b2', vitB6: 'vitamin-b6',
  vitB12: 'vitamin-b12', folate: 'vitamin-b9', vitC: 'vitamin-c', vitD: 'vitamin-d', vitE: 'vitamin-e',
  vitK: 'vitamin-k', niacin: 'vitamin-pp', copper: 'copper', cholesterol: 'cholesterol',
  fatMono: 'monounsaturated-fat', fatPoly: 'polyunsaturated-fat', omega3: 'omega-3-fat',
  omega6: 'omega-6-fat', fatTrans: 'trans-fat', starch: 'starch', polyols: 'polyols', alcohol: 'alcohol',
}

export interface OffProduct {
  code?: string
  product_name?: string
  product_name_nl?: string
  brands?: string
  quantity?: string
  product_quantity_unit?: string
  serving_quantity?: number | string
  serving_quantity_unit?: string
  nutrition_data_per?: string
  nutriments?: Record<string, number | string>
}

const FIELDS = [
  'code', 'product_name', 'product_name_nl', 'brands', 'quantity', 'product_quantity_unit',
  'serving_quantity', 'serving_quantity_unit', 'nutrition_data_per', 'nutriments',
].join(',')

const GRAMS_PER_UNIT: Record<string, number> = { g: 1, mg: 0.001, µg: 0.000001, mcg: 0.000001 }

function numberOf(value: number | string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Zet een antwoord van Open Food Facts om. Twijfelachtige waarden blijven onbekend. */
export function offToProduct(data: OffProduct, code: string, date: string): Product {
  const raw = data.nutriments ?? {}
  const nutrients: Nutrients = {}
  const doubtful: string[] = []

  const kcal = numberOf(raw['energy-kcal_100g'])
  const kj = numberOf(raw['energy-kj_100g'] ?? raw['energy_100g'])
  const energy = kcal ?? (kj === undefined ? undefined : clean(kj / 4.184))
  const energyModifier = raw[kcal === undefined ? 'energy_modifier' : 'energy-kcal_modifier']
  if (energy !== undefined && energyModifier !== '<') {
    // Puur vet is 900 kcal per 100 g. Meer is vaak kJ in het kcal-veld: niet overnemen.
    if (energy > 900) doubtful.push(NUTRIENTS.energy.label)
    else nutrients.energy = { amount: energy, complete: true }
  }

  for (const [key, name] of Object.entries(OFF_NAMES) as [NutrientKey, string][]) {
    // _100g is bij Open Food Facts altijd in gram (alcohol in volumeprocent).
    const per100 = numberOf(raw[`${name}_100g`])
    if (per100 === undefined) continue
    const entered = numberOf(raw[`${name}_value`])
    const factor = GRAMS_PER_UNIT[String(raw[`${name}_unit`])]
    const contradicts =
      data.nutrition_data_per === '100g' &&
      entered !== undefined &&
      factor !== undefined &&
      Math.abs(entered * factor - per100) > per100 * 0.01 + 1e-12
    // "<0,5" is geen exacte waarde; er een getal van maken zou gokken zijn.
    if (raw[`${name}_modifier`] === '<' || contradicts) {
      doubtful.push(NUTRIENTS[key].label)
      continue
    }
    // Alcohol staat in volumeprocent, niet in gram: niet overnemen.
    if (key === 'alcohol') continue
    const perUnit = GRAMS_PER_UNIT[NUTRIENTS[key].unit] ?? 1
    nutrients[key] = { amount: clean(per100 / perUnit), complete: true }
  }

  const liquid = data.product_quantity_unit === 'ml' || /\d\s*(ml|cl|l)\b/i.test(data.quantity ?? '')
  const basis: BaseUnit = liquid ? 'ml' : 'g'
  const serving = numberOf(data.serving_quantity)

  return {
    id: `off:${code}`,
    name: data.product_name_nl?.trim() || data.product_name?.trim() || `Product ${code}`,
    brand: data.brands?.trim() ?? '',
    barcode: code,
    source: 'off',
    sourceVersion: `opgehaald ${date}`,
    basis,
    state: 'na',
    nutrients,
    portions: serving && data.serving_quantity_unit === basis ? [{ name: '1 portie', amount: serving }] : [],
    note: doubtful.length
      ? `Niet overgenomen omdat de waarde onzeker is: ${doubtful.join(', ')}.`
      : undefined,
    updatedAt: new Date().toISOString(),
  }
}

export type OffResult = { status: 'found'; product: Product } | { status: 'missing' } | { status: 'error' }

export async function fetchOffProduct(code: string, date: string, fetcher: typeof fetch = fetch): Promise<OffResult> {
  const url = `https://world.openfoodfacts.org/api/v3.4/product/${code}?fields=${FIELDS}&app_name=FattyPal&app_version=0.5`
  try {
    const response = await fetcher(url, { signal: AbortSignal.timeout(10_000) })
    if (response.status === 404) return { status: 'missing' }
    if (!response.ok) return { status: 'error' }
    const body = (await response.json()) as { product?: OffProduct }
    return body.product ? { status: 'found', product: offToProduct(body.product, code, date) } : { status: 'missing' }
  } catch {
    return { status: 'error' }
  }
}
