import type { NutrientKey } from '../domain/nutrients'
import { formatNumber } from '../lib/number'

const MACROS = [
  ['carbs', 'koolhydraten'],
  ['protein', 'eiwit'],
  ['fat', 'vet'],
] as const

/** Koolhydraten, eiwit en vet in hun eigen kleur; onbekend is een vraagteken. */
export function Macros({ values }: { values: Partial<Record<NutrientKey, { amount?: number; complete: boolean }>> }) {
  return (
    <span className="macrodots">
      {MACROS.map(([key, label]) => {
        const value = values[key]
        return (
          <span key={key} className={key}>
            <span className="sr">{label} </span>
            {value?.amount === undefined ? '?' : `${value.complete ? '' : '≥ '}${formatNumber(value.amount, 0)} g`}
          </span>
        )
      })}
    </span>
  )
}
