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
}

/** Alleen de hoofdwaarden; wat eronder valt staat bij "Alle voedingsstoffen". */
const MACROS = [
  ['carbs', 'Koolhydraten'],
  ['protein', 'Eiwit'],
  ['fat', 'Vet'],
] as const

/** Wat je nog kunt eten, of zonder doel wat je at. */
function Energy({ total, goal, open, onToggle }: { total: Total; goal?: Goal; open: boolean; onToggle: () => void }) {
  const eaten = total.amount ?? 0
  const over = goal !== undefined && goal.kind !== 'min' && eaten > goal.value
  const share = goal && goal.value > 0 ? Math.min(eaten / goal.value, 1) : 0
  const left = goal ? Math.abs(goal.value - eaten) : eaten
  return (
    <button className={over ? 'summary left over' : 'summary left'} aria-expanded={open} onClick={onToggle}>
      <small>{!goal ? 'Gegeten' : over ? 'Te veel gegeten' : eaten > goal.value ? 'Boven je doel' : 'Nog te eten'}</small>
      <strong>
        {formatNumber(left, 0)} <span>kcal</span>
      </strong>
      {goal && (
        <>
          <span className="bar">
            <i style={{ width: `${share * 100}%` }} />
          </span>
          <small>
            {formatNumber(eaten, 0)} gegeten van {formatAmount('energy', goal.value)}
          </small>
        </>
      )}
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
  const share = goal && goal.value > 0 ? Math.min(amount / goal.value, 1) : 0
  const over = goal && goal.kind !== 'min' && amount > goal.value

  return (
    <button className={`macro ${nutrient}`} aria-expanded={props.open} onClick={props.onToggle}>
      <span className="name">{props.label}</span>
      <b className={over ? 'over' : undefined}>{totalText(nutrient, total)}</b>
      <span className="bar">
        <i className={over ? 'over' : undefined} style={{ width: `${share * 100}%` }} />
      </span>
      <small>{goal ? `${KIND[goal.kind]} ${formatAmount(nutrient, goal.value)}` : 'geen doel'}</small>
    </button>
  )
}

export function Overview({ entries, totals, goals }: Props) {
  const [open, setOpen] = useState<NutrientKey>()
  const toggle = (key: NutrientKey) => setOpen(open === key ? undefined : key)
  const goalFor = (key: NutrientKey) => goals.find((g) => g.key === key)
  const energy = goalFor('energy')

  return (
    <>
      <div className="card hero">
        <Energy total={totals.energy} goal={energy} open={open === 'energy'} onToggle={() => toggle('energy')} />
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
