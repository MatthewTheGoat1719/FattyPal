import { NUTRIENTS, type NutrientKey } from '../domain/nutrients'
import { formatNumber } from './number'

export function formatAmount(key: NutrientKey, value: number): string {
  const { unit } = NUTRIENTS[key]
  const main = 'main' in NUTRIENTS[key]
  const decimals = unit === 'kcal' ? 0 : unit === 'g' && main && key !== 'salt' ? 1 : 2
  return `${formatNumber(value, decimals)} ${unit}`
}
