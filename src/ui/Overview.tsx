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

/** Van buiten naar binnen: koolhydraten, eiwit, vet. */
const RADII = [90, 72, 54]

/** Drie ringen voor de macro's (hoe ver je bij je doel bent), met de kcal erin. */
function Rings(props: {
  totals: Record<NutrientKey, Total>
  goals: Goal[]
  open: boolean
  onToggle: () => void
}) {
  const goal = props.goals.find((g) => g.key === 'energy')
  const eaten = props.totals.energy.amount ?? 0
  const over = goal !== undefined && goal.kind !== 'min' && eaten > goal.value
  const label = !goal ? 'kcal gegeten' : over ? 'kcal te veel' : eaten > goal.value ? 'kcal boven doel' : 'kcal te gaan'
  return (
    <button className={over ? 'macrorings over' : 'macrorings'} aria-expanded={props.open} onClick={props.onToggle}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {MACROS.map(([key], index) => {
          const target = props.goals.find((g) => g.key === key)
          const share = target && target.value > 0 ? Math.min((props.totals[key].amount ?? 0) / target.value, 1) : 0
          const length = 2 * Math.PI * RADII[index]
          return (
            <g key={key}>
              <circle cx="100" cy="100" r={RADII[index]} />
              {share > 0 && (
                <circle cx="100" cy="100" r={RADII[index]} className={`value ${key}`} strokeDasharray={`${share * length} ${length}`} />
              )}
            </g>
          )
        })}
      </svg>
      <span>
        <strong>{formatNumber(goal ? Math.abs(goal.value - eaten) : eaten, 0)}</strong>
        <small>{label}</small>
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
      <small>{goal ? `${KIND[goal.kind]} ${formatAmount(nutrient, goal.value)}` : 'geen doel'}</small>
    </button>
  )
}

export function Overview({ entries, totals, goals }: Props) {
  const [open, setOpen] = useState<NutrientKey>()
  const toggle = (key: NutrientKey) => setOpen(open === key ? undefined : key)
  const goalFor = (key: NutrientKey) => goals.find((g) => g.key === key)

  return (
    <>
      <div className="card hero">
        <Rings totals={totals} goals={goals} open={open === 'energy'} onToggle={() => toggle('energy')} />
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
