import { parseNumber } from '../lib/number'
import { saltFromSodium, sodiumFromSalt } from './calc'
import { NUTRIENT_KEYS, NUTRIENTS, type NutrientKey } from './nutrients'
import type { BaseUnit, Nutrients, PrepState, Product } from './product'

/** Wat er letterlijk in de invoervelden staat. */
export interface ProductForm {
  name: string
  brand: string
  barcode: string
  basis: BaseUnit
  density: string
  state: PrepState
  nutrients: Partial<Record<NutrientKey, string>>
  portions: { name: string; amount: string }[]
}

export const emptyForm = (): ProductForm => ({
  name: '',
  brand: '',
  barcode: '',
  basis: 'g',
  density: '',
  state: 'na',
  nutrients: {},
  portions: [],
})

const toInput = (value: number) => String(value).replace('.', ',')

export function formFromProduct(product: Product): ProductForm {
  const nutrients: ProductForm['nutrients'] = {}
  for (const key of NUTRIENT_KEYS) {
    const value = product.nutrients[key]
    if (value) nutrients[key] = toInput(value.amount)
  }
  // Natrium dat uit zout volgt blijft leeg, anders blijft het oud na een correctie van zout.
  const { salt, sodium } = product.nutrients
  if (salt && sodium && sodium.amount === sodiumFromSalt(salt.amount)) delete nutrients.sodium
  return {
    name: product.name,
    brand: product.brand,
    barcode: product.barcode,
    basis: product.basis,
    density: product.density === undefined ? '' : toInput(product.density),
    state: product.state,
    nutrients,
    portions: product.portions.map((p) => ({ name: p.name, amount: toInput(p.amount) })),
  }
}

export type FormResult =
  | { ok: true; product: Product; warnings: string[] }
  | { ok: false; errors: string[] }

/** Leeg veld = onbekend. Ongeldige invoer is een fout en wordt nooit 0. */
export function productFromForm(form: ProductForm, id: string, now: string): FormResult {
  const errors: string[] = []
  if (!form.name.trim()) errors.push('Vul een naam in.')

  const nutrients: Nutrients = {}
  for (const key of NUTRIENT_KEYS) {
    const text = form.nutrients[key]?.trim()
    if (!text) continue
    const amount = parseNumber(text)
    if (amount === undefined) errors.push(`${NUTRIENTS[key].label}: "${text}" is geen getal.`)
    else nutrients[key] = { amount, complete: true }
  }
  if (nutrients.sodium && !nutrients.salt) {
    nutrients.salt = { amount: saltFromSodium(nutrients.sodium.amount), complete: true }
  } else if (nutrients.salt && !nutrients.sodium) {
    nutrients.sodium = { amount: sodiumFromSalt(nutrients.salt.amount), complete: true }
  }

  let density: number | undefined
  if (form.density.trim()) {
    density = parseNumber(form.density)
    if (!density) errors.push('Dichtheid moet een getal boven 0 zijn.')
  }

  const portions = []
  for (const row of form.portions) {
    if (!row.name.trim() && !row.amount.trim()) continue
    const amount = parseNumber(row.amount)
    if (!row.name.trim() || !amount) errors.push('Elke portie heeft een naam en een gewicht boven 0 nodig.')
    else portions.push({ name: row.name.trim(), amount })
  }

  if (errors.length > 0) return { ok: false, errors }

  const product: Product = {
    id,
    name: form.name.trim(),
    brand: form.brand.trim(),
    barcode: form.barcode.trim(),
    source: 'own',
    basis: form.basis,
    density,
    state: form.state,
    nutrients,
    portions,
    updatedAt: now,
  }
  return { ok: true, product, warnings: checkLabel(nutrients, form.basis) }
}

/** Waarschuwingen voor waarschijnlijke typfouten; ze blokkeren niets. */
export function checkLabel(n: Nutrients, basis: BaseUnit): string[] {
  const warnings: string[] = []
  const get = (key: NutrientKey) => n[key]?.amount
  const above = (part: NutrientKey, whole: NutrientKey) => {
    const a = get(part)
    const b = get(whole)
    return a !== undefined && b !== undefined && a > b
  }
  if (above('sugars', 'carbs')) warnings.push('Suikers zijn hoger dan koolhydraten.')
  if (above('satFat', 'fat')) warnings.push('Verzadigd vet is hoger dan vet.')
  const grams = (['protein', 'carbs', 'fat', 'fiber', 'salt'] as const).reduce((sum, k) => sum + (get(k) ?? 0), 0)
  if (basis === 'g' && grams > 100.5) warnings.push('Samen is dit meer dan 100 g per 100 g.')
  if ((get('energy') ?? 0) > 900) warnings.push('Meer dan 900 kcal per 100 kan niet. Is het kJ?')
  return warnings
}
