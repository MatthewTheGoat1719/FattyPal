import { useState } from 'react'
import type { Total } from '../domain/calc'
import type { Goal } from '../domain/goals'
import type { LogEntry } from '../domain/log'
import type { NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { Breakdown, KIND, NutrientRow, totalText } from './NutrientRow'

interface Props {
  entries: LogEntry[]
  totals: Record<NutrientKey, Total>
  goals: Goal[]
}

const MACROS = [
  ['carbs', 'Koolhydraten'],
  ['protein', 'Eiwit'],
  ['fat', 'Vet'],
] as const

const SMALL = [
  ['sugars', 'Suikers'],
  ['satFat', 'Verzadigd vet'],
  ['fiber', 'Vezels'],
  ['salt', 'Zout'],
] as const

function Ring({ eaten, goal }: { eaten: number; goal?: Goal }) {
  const over = goal !== undefined && eaten > goal.value
  const share = goal && goal.value > 0 ? Math.min(eaten / goal.value, 1) : 0
  const length = 2 * Math.PI * 52

  return (
    <span className={over ? 'ring over' : 'ring'}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" className="track" />
        {share > 0 && <circle cx="60" cy="60" r="52" className="progress" strokeDasharray={`${share * length} ${length}`} />}
      </svg>
      <span>
        <strong>{formatNumber(goal ? Math.abs(goal.value - eaten) : eaten, 0)}</strong>
        <small>{!goal ? 'kcal gegeten' : over ? 'kcal te veel' : 'kcal te gaan'}</small>
      </span>
    </span>
  )
}

/** Eén van de drie macro's in de witte kaart. */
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
        <button className="summary" aria-expanded={open === 'energy'} onClick={() => toggle('energy')}>
          <span className="side">
            <b>{totalText('energy', totals.energy).replace(' kcal', '')}</b>
            <small>gegeten</small>
          </span>
          <Ring eaten={totals.energy.amount ?? 0} goal={energy} />
          <span className="side">
            <b>{energy ? formatAmount('energy', energy.value).replace(' kcal', '') : '–'}</b>
            <small>doel</small>
          </span>
        </button>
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
      <div className="card rows">
        {SMALL.map(([key, label]) => (
          <NutrientRow key={key} nutrient={key} label={label} total={totals[key]} goal={goalFor(key)} entries={entries} />
        ))}
      </div>
    </>
  )
}
