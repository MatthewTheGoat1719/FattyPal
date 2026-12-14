import { useState } from 'react'
import { breakdown } from '../domain/breakdown'
import type { Total } from '../domain/calc'
import type { Goal } from '../domain/goals'
import { MEALS, type LogEntry } from '../domain/log'
import { isSub, NUTRIENTS, type NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'

export const totalText = (key: NutrientKey, total: Total) =>
  total.amount === undefined ? '–' : formatAmount(key, total.amount)

export const KIND = { min: 'min.', max: 'max.', target: 'doel' } as const

/** Per maaltijd en per product hoeveel van deze ene voedingsstof. */
export function Breakdown({ nutrient, entries }: { nutrient: NutrientKey; entries: LogEntry[] }) {
  const meals = breakdown(entries, nutrient)
  const value = (amount: number | undefined) => (amount === undefined ? 'onbekend' : formatAmount(nutrient, amount))

  return (
    <div className="breakdown">
      {meals.length === 0 && <p className="muted">Nog niets gegeten.</p>}
      {meals.map((share) => (
        <div key={share.meal} className={share.meal}>
          <h4>
            <span>{MEALS[share.meal]}</span>
            <span>{value(share.total)}</span>
          </h4>
          <ul>
            {share.items.map((item) => (
              <li key={item.id}>
                <span>{item.name}</span>
                <span className={item.amount === undefined ? 'muted' : undefined}>{value(item.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

interface Props {
  nutrient: NutrientKey
  total: Total
  goal?: Goal
  entries: LogEntry[]
  label?: string
  /** Aanbevolen hoeveelheid; alleen ter informatie als je zelf geen doel hebt. */
  advice?: number
}

/** Eén voedingsstof; een tik klapt eronder uit waar hij vandaan komt. */
export function NutrientRow({ nutrient, total, goal, entries, label, advice }: Props) {
  const [open, setOpen] = useState(false)
  const amount = total.amount ?? 0
  const reference = goal?.value ?? advice
  const share = reference !== undefined && reference > 0 ? Math.min(amount / reference, 1) : 0
  // Boven een minimum uitkomen is goed; boven een maximum of streefwaarde niet.
  const over = goal && goal.kind !== 'min' && amount > goal.value

  return (
    <div className={`row ${nutrient}${isSub(nutrient) ? ' sub' : ''}`}>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="name">{label ?? NUTRIENTS[nutrient].label}</span>
        <span className={over ? 'value over' : 'value'}>
          <b>{totalText(nutrient, total)}</b>
          {goal && (
            <small>
              {KIND[goal.kind]} {formatAmount(nutrient, goal.value)}
            </small>
          )}
          {!goal && advice !== undefined && <small>advies {formatAmount(nutrient, advice)}</small>}
        </span>
        {reference !== undefined && reference > 0 && (
          <span className="bar">
            <i className={over ? 'over' : undefined} style={{ width: `${share * 100}%` }} />
          </span>
        )}
      </button>
      {open && <Breakdown nutrient={nutrient} entries={entries} />}
    </div>
  )
}
