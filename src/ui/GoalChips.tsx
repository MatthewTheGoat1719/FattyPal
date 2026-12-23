import type { Goal } from '../domain/goals'
import { MAIN_KEYS, NUTRIENTS, OTHER_KEYS } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'
import { KIND } from './NutrientRow'

/** Doelen als blokjes, in de vaste volgorde van de voedingsstoffen. */
export function GoalChips({ goals }: { goals: Goal[] }) {
  return (
    <dl className="goalchips">
      {[...MAIN_KEYS, ...OTHER_KEYS]
        .flatMap((key) => goals.filter((g) => g.key === key))
        .map((goal) => (
          <div key={goal.key} className={goal.key}>
            <dt>{NUTRIENTS[goal.key].label}</dt>
            <dd>
              {formatAmount(goal.key, goal.value)} <small>{KIND[goal.kind]}</small>
            </dd>
          </div>
        ))}
    </dl>
  )
}
