import type { Total } from '../domain/calc'
import { goalStatus, type Goal } from '../domain/goals'
import { NUTRIENTS, type NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { totalText } from './NutrientSummary'

interface Props {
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

/** Korter dan "minstens", zodat het in een smalle kolom past. */
const short = (key: NutrientKey, total: Total) => totalText(key, total).replace('minstens ', '≥ ')

const KIND = { min: 'min.', max: 'max.', target: 'doel' } as const

function Ring({ total, goal }: { total: Total; goal?: Goal }) {
  const eaten = total.amount ?? 0
  const status = goal && goalStatus(goal, total)
  const share = goal && goal.value > 0 ? Math.min(eaten / goal.value, 1) : 0
  const length = 2 * Math.PI * 52
  const atLeast = total.incomplete ? '≥ ' : ''

  // Bij een onbekende waarde is "nog over" niet te zeggen: toon dan wat gegeten is.
  let big = total.amount === undefined ? '?' : `${atLeast}${formatNumber(eaten, 0)}`
  let label = 'kcal gegeten'
  if (status?.state === 'remaining') {
    big = formatNumber(status.amount, 0)
    label = 'kcal over'
  } else if (status?.state === 'over') {
    big = `${atLeast}${formatNumber(status.amount, 0)}`
    label = 'kcal erboven'
  }

  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" className="track" />
        {share > 0 && (
          <circle
            cx="60"
            cy="60"
            r="52"
            className={status?.state === 'over' ? 'progress over' : 'progress'}
            strokeDasharray={`${share * length} ${length}`}
          />
        )}
      </svg>
      <div>
        <strong>{big}</strong>
        <span>{label}</span>
      </div>
    </div>
  )
}

export function Overview({ totals, goals }: Props) {
  const goalFor = (key: NutrientKey) => goals.find((g) => g.key === key)
  const over = (key: NutrientKey) => {
    const goal = goalFor(key)
    return goal !== undefined && goalStatus(goal, totals[key]).state === 'over'
  }
  const energy = goalFor('energy')

  return (
    <>
      <div className="energy">
        <Ring total={totals.energy} goal={energy} />
        <dl>
          <dt>Gegeten</dt>
          <dd>{totalText('energy', totals.energy)}</dd>
          <dt>Doel</dt>
          <dd>{energy ? formatAmount('energy', energy.value) : 'geen'}</dd>
          {totals.energy.incomplete > 0 && <dd className="note">{totals.energy.incomplete}× onbekend</dd>}
        </dl>
      </div>

      <div className="macros">
        {MACROS.map(([key, label]) => {
          const goal = goalFor(key)
          const total = totals[key]
          const share = goal && goal.value > 0 ? Math.min((total.amount ?? 0) / goal.value, 1) : 0
          return (
            <div key={key} className={`macro ${key}`}>
              <span>{label}</span>
              <strong>{short(key, total)}</strong>
              <div className="bar">
                <i className={over(key) ? 'over' : undefined} style={{ width: `${share * 100}%` }} />
              </div>
              <small>
                {goal ? `${KIND[goal.kind]} ${formatAmount(key, goal.value)}` : `geen doel (${NUTRIENTS[key].unit})`}
                {total.incomplete > 0 && ` · ${total.incomplete}× onbekend`}
              </small>
            </div>
          )
        })}
      </div>

      <div className="extras">
        {SMALL.map(([key, label]) => {
          const goal = goalFor(key)
          const total = totals[key]
          return (
            <div key={key}>
              <span>{label}</span>
              <strong className={over(key) ? 'over' : undefined}>{totalText(key, total)}</strong>
              <small>
                {[
                  goal && `${KIND[goal.kind]} ${formatAmount(key, goal.value)}`,
                  total.incomplete > 0 && `${total.incomplete}× onbekend`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </div>
          )
        })}
      </div>
    </>
  )
}
