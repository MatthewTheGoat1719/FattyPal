import { useState } from 'react'
import type { Total } from '../domain/calc'
import type { Goal } from '../domain/goals'
import type { LogEntry } from '../domain/log'
import type { NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { Breakdown, NutrientRow, totalText } from './NutrientRow'

interface Props {
  entries: LogEntry[]
  totals: Record<NutrientKey, Total>
  goals: Goal[]
}

/** Onder de ring: elke hoofdwaarde met wat eronder valt ingesprongen. */
const ROWS = [
  ['fat', 'Vet'],
  ['satFat', 'Verzadigd'],
  ['carbs', 'Koolhydraten'],
  ['sugars', 'Suikers'],
  ['fiber', 'Vezels'],
  ['protein', 'Eiwit'],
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

export function Overview({ entries, totals, goals }: Props) {
  const [open, setOpen] = useState(false)
  const goalFor = (key: NutrientKey) => goals.find((g) => g.key === key)
  const energy = goalFor('energy')

  return (
    <>
      <div className="card hero">
        <button className="summary" aria-expanded={open} onClick={() => setOpen(!open)}>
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
        {open && <Breakdown nutrient="energy" entries={entries} />}
      </div>
      <div className="card rows overview">
        {ROWS.map(([key, label]) => (
          <NutrientRow key={key} nutrient={key} label={label} total={totals[key]} goal={goalFor(key)} entries={entries} />
        ))}
      </div>
    </>
  )
}
