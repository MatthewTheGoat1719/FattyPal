import { NUTRIENTS, type NutrientKey } from '../domain/nutrients'
import type { NutrientValue } from '../domain/product'
import { formatNumber } from './number'

export function formatAmount(key: NutrientKey, value: number): string {
  const { unit } = NUTRIENTS[key]
  const main = 'main' in NUTRIENTS[key]
  const decimals = unit === 'kcal' ? 0 : unit === 'g' && main && key !== 'salt' ? 1 : 2
  return `${formatNumber(value, decimals)} ${unit}`
}

/** Toont ook of een waarde onbekend of alleen een ondergrens is. */
export function valueText(key: NutrientKey, value: NutrientValue | undefined): string {
  if (!value) return 'onbekend'
  return `${value.complete ? '' : 'minstens '}${formatAmount(key, value.amount)}`
}
