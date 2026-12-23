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

export const LABEL_PROMPT = `This is a photo of a nutrition table on a food package, usually in Dutch, German, French or English.
The photo may be tilted, curved or partly cropped. Read the table row by row.
Which column to copy:
- If there is a column per 100 g or per 100 ml ("per 100 g", "pro 100 g", "pour 100 g", "100g", "100 ml"), copy that one and set "column" to "per_100". On European packages it is almost always there, usually the first number column.
- If the only column is per portion, copy that one and set "column" to "per_portion", with the portion size in "portion_size".
- If the column heading is cropped or unreadable, copy the first number column and set "column" to "unknown".
Never mix columns and never copy percentages.
Dutch rows: energie, vetten (waarvan verzadigde vetzuren), koolhydraten (waarvan suikers), vezels, eiwitten, zout.
Copy each number exactly as printed, including a leading "<". Do not calculate, estimate or guess.
Use null for a number that is not printed or not readable.
Answer with JSON only:
{"column":"per_100" or "per_portion" or "unknown","unit":"g" or "ml" or null,"portion_size":null,"energy_kj":null,"energy_kcal":null,"fat":null,"saturated_fat":null,"carbohydrate":null,"sugars":null,"fibre":null,"protein":null,"salt":null}`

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
    // "7,0 g (10 %)": het percentage hoort er niet bij.
    .replace(/\s*\(?\s*\d+(?:[.,]\d+)?\s*%\s*\)?\s*$/, '')
    .replace(/\s*(kcal|kj|mg|g)\s*$/, '')
    .trim()
  const match = /^(<)?\s*(\d+(?:[.,]\d+)?)$/.exec(text)
  if (!match) return
  return { number: Number(match[2].replace(',', '.')), below: Boolean(match[1]) }
}

/** Haalt kJ of kcal uit "1.555 kJ / 372 kcal"; een punt voor drie cijfers scheidt duizendtallen. */
function energyText(value: unknown, unit: 'kj' | 'kcal'): unknown {
  if (typeof value !== 'string') return value
  const own = new RegExp(`(<?\\s*\\d[\\d.,\\s]*)${unit}`, 'i').exec(value)
  // Staat er alleen de andere eenheid, dan is dit niet de gevraagde waarde.
  if (!own && /kj|kcal/i.test(value)) return undefined
  return (own ? own[1] : value).trim().replace(/^(<?\s*\d)[.\s](\d{3})$/, '$1$2')
}

/** Grootte van de portie in g of ml, alleen als die er duidelijk staat. */
function portionSize(value: unknown): { size: number; unit?: BaseUnit } | undefined {
  const match = /(\d+(?:[.,]\d+)?)\s*(g|ml)?\b/i.exec(String(value ?? ''))
  const size = match ? Number(match[1].replace(',', '.')) : 0
  return size > 0 ? { size, unit: match![2]?.toLowerCase() as BaseUnit | undefined } : undefined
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
  const unit = /ml/i.test(String(data.unit)) ? 'ml' : /g/i.test(String(data.unit)) ? 'g' : undefined
  result.basis = unit
  /** Vermenigvuldigen om op 100 g of ml uit te komen. */
  let factor = 1
  if (data.column === 'per_portion') {
    const portion = portionSize(data.portion_size)
    if (!portion) {
      result.notes.push('Op de foto staan alleen waarden per portie, zonder gewicht. Vul de waarden per 100 g zelf in.')
      return result
    }
    result.basis = portion.unit ?? unit
    factor = 100 / portion.size
    result.notes.push(`Omgerekend van een portie van ${dutch(portion.size)} ${result.basis ?? 'g'} naar 100 ${result.basis ?? 'g'}.`)
  } else if (data.column !== 'per_100') {
    // Bijna elk etiket heeft deze kolom (verplicht in de EU); wel melden.
    result.notes.push(`De kop van de kolom was niet te lezen; ingevuld als per 100 ${unit ?? 'g'}.`)
  }

  const take = (value: unknown, name: string, max: number) => {
    const read = printed(value)
    if (!read) return
    if (read.below) {
      result.notes.push(`${name}: op het etiket staat "minder dan ${dutch(read.number)}". Vul zelf in wat je wilt.`)
      return
    }
    const number = factor === 1 ? read.number : Math.round(read.number * factor * 100) / 100
    if (number > max) {
      result.notes.push(`${name}: ${dutch(number)} kan niet kloppen en is niet ingevuld.`)
      return
    }
    return number
  }

  const kcal = take(energyText(data.energy_kcal, 'kcal'), 'Energie (kcal)', 900)
  const kj = take(energyText(data.energy_kj, 'kj'), 'Energie (kJ)', 3800)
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
