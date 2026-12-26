import { useState } from 'react'
import type { Total } from '../domain/calc'
import type { Goal } from '../domain/goals'
import type { LogEntry } from '../domain/log'
import type { NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { Breakdown, KIND, totalText } from './NutrientRow'

interface Props {
  entries: LogEntry[]
  totals: Record<NutrientKey, Total>
  goals: Goal[]
  /** Varkensdag: dan is er niet gegeten maar opgevreten. */
  pig?: boolean
}

/** Alleen de hoofdwaarden; wat eronder valt staat bij "Alle voedingsstoffen". */
const MACROS = [
  ['carbs', 'Koolhydraten'],
  ['protein', 'Eiwit'],
  ['fat', 'Vet'],
] as const

/** Eén groot getal met een balk: in één keer te lezen. */
function Energy({ total, goal, pig, open, onToggle }: { total: Total; goal?: Goal; pig?: boolean; open: boolean; onToggle: () => void }) {
  const verb = pig ? 'opgevreten' : 'gegeten'
  const eaten = total.amount ?? 0
  const number = (n: number) => formatNumber(n, 0)
  if (!goal) {
    return (
      <button className="energycard" aria-expanded={open} onClick={onToggle}>
        <span className="energymain">
          <strong>{number(eaten)}</strong> kcal {verb}
        </span>
      </button>
    )
  }
  const left = goal.value - eaten
  // Boven een minimum uitkomen is goed.
  const over = left < 0 && goal.kind !== 'min'
  return (
    <button className={over ? 'energycard over' : 'energycard'} aria-expanded={open} onClick={onToggle}>
      <span className="energyrow">
        <span className="energyeaten">
          <b>{number(eaten)}</b> {verb}
        </span>
        <span className="energymain">
          <strong>{number(Math.abs(left))}</strong> kcal {left >= 0 ? 'over' : over ? 'te veel' : 'boven doel'}
        </span>
      </span>
      <span className="energybar">
        <i style={{ width: `${goal.value > 0 ? Math.min(100, (eaten / goal.value) * 100) : 0}%` }} />
      </span>
      <span className="energyfoot">
        {KIND[goal.kind]} {number(goal.value)} kcal
      </span>
    </button>
  )
}

/** Eén van de drie macro's, elk in een eigen vakje. */
function Macro(props: {
  nutrient: NutrientKey
  label: string
  total: Total
  goal?: Goal
  open: boolean
  onToggle: () => void
}) {
  const { nutrient, goal, total } = props
  const amount = total.amount ?? 0
  const over = goal && goal.kind !== 'min' && amount > goal.value

  return (
    <button className={`macro ${nutrient}`} aria-expanded={props.open} onClick={props.onToggle}>
      <span className="name">{props.label}</span>
      <b className={over ? 'over' : undefined}>{totalText(nutrient, total)}</b>
      {goal && goal.value > 0 && (
        <span className="macrobar">
          <i style={{ width: `${Math.min(100, (amount / goal.value) * 100)}%` }} />
        </span>
      )}
      <small>{goal ? `${KIND[goal.kind]} ${formatAmount(nutrient, goal.value)}` : 'geen doel'}</small>
    </button>
  )
}

export function Overview({ entries, totals, goals, pig }: Props) {
  const [open, setOpen] = useState<NutrientKey>()
  const toggle = (key: NutrientKey) => setOpen(open === key ? undefined : key)
  const goalFor = (key: NutrientKey) => goals.find((g) => g.key === key)

  return (
    <>
      <div className="card hero">
        <Energy total={totals.energy} goal={goalFor('energy')} pig={pig} open={open === 'energy'} onToggle={() => toggle('energy')} />
        {open === 'energy' && <Breakdown nutrient="energy" entries={entries} />}
        <div className="trio">
          {MACROS.map(([key, label]) => (
            <Macro
              key={key}
              nutrient={key}
              label={label}
              total={totals[key]}
              goal={goalFor(key)}
              open={open === key}
              onToggle={() => toggle(key)}
            />
          ))}
        </div>
        {open && open !== 'energy' && <Breakdown key={open} nutrient={open} entries={entries} />}
      </div>
    </>
  )
}
