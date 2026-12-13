import type { NutrientKey } from './nutrients'
import type { BaseUnit } from './product'

/** Wat de AI van het etiket moet overnemen, en bij welke voedingsstof dat hoort. */
const FIELDS = [
  ['fat', 'fat', 'Vet'],
  ['saturated_fat', 'satFat', 'Verzadigd vet'],
  ['carbohydrate', 'carbs', 'Koolhydraten'],
  ['sugars', 'sugars', 'Suikers'],
  ['fibre', 'fiber', 'Vezels'],
  ['protein', 'protein', 'Eiwit'],
  ['salt', 'salt', 'Zout'],
] as const

export const LABEL_KEYS: NutrientKey[] = ['energy', ...FIELDS.map(([, key]) => key)]

export const LABEL_PROMPT = `This is a photo of a nutrition table on a food package.
Copy the values from the column "per 100 g" or "per 100 ml" only. Never use a per portion column or percentages.
Copy each number exactly as printed, including a leading "<". Do not calculate, estimate or guess.
Use null for anything that is not printed or not readable.
Answer with JSON only:
{"per_100":"g" or "ml" or null if there is no per 100 column,"energy_kj":null,"energy_kcal":null,"fat":null,"saturated_fat":null,"carbohydrate":null,"sugars":null,"fibre":null,"protein":null,"salt":null}`

export interface LabelResult {
  basis?: BaseUnit
  /** Tekst voor de invoervelden, met komma; wat niet gelezen is ontbreekt. */
  values: Partial<Record<NutrientKey, string>>
  /** Wat de gebruiker zelf moet nakijken. */
  notes: string[]
}

function printed(value: unknown): { number: number; below: boolean } | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return
  const text = String(value)
    .toLowerCase()
    .replace(/\s*(kcal|kj|mg|g)\s*$/, '')
    .trim()
  const match = /^(<)?\s*(\d+(?:[.,]\d+)?)$/.exec(text)
  if (!match) return
  return { number: Number(match[2].replace(',', '.')), below: Boolean(match[1]) }
}

const dutch = (n: number) => String(n).replace('.', ',')

/** Leest het antwoord van de AI. Twijfel betekent leeg, nooit 0. */
export function parseLabel(answer: string): LabelResult {
  const result: LabelResult = { values: {}, notes: [] }
  let data: Record<string, unknown>
  try {
    data = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)) as Record<string, unknown>
  } catch {
    return result
  }
  if (data.per_100 !== 'g' && data.per_100 !== 'ml') {
    result.notes.push('Ik zie geen kolom "per 100 g" of "per 100 ml". Vul de waarden zelf in.')
    return result
  }
  result.basis = data.per_100

  const take = (value: unknown, name: string, max: number) => {
    const read = printed(value)
    if (!read) return
    if (read.below) {
      result.notes.push(`${name}: op het etiket staat "minder dan ${dutch(read.number)}". Vul zelf in wat je wilt.`)
      return
    }
    if (read.number > max) {
      result.notes.push(`${name}: ${dutch(read.number)} kan niet kloppen en is niet ingevuld.`)
      return
    }
    return read.number
  }

  const kcal = take(data.energy_kcal, 'Energie (kcal)', 900)
  const kj = take(data.energy_kj, 'Energie (kJ)', 3800)
  if (kcal !== undefined) {
    result.values.energy = dutch(kcal)
    if (kj !== undefined && Math.abs(kj / 4.184 - kcal) > Math.max(5, kcal * 0.05)) {
      result.notes.push('Energie: kcal en kJ passen niet bij elkaar. Kijk dit na.')
    }
  } else if (kj !== undefined) {
    result.values.energy = dutch(Math.round((kj / 4.184) * 10) / 10)
    result.notes.push('Energie is omgerekend uit kJ.')
  }
  for (const [field, key, name] of FIELDS) {
    const number = take(data[field], name, 100)
    if (number !== undefined) result.values[key] = dutch(number)
  }
  return result
}
