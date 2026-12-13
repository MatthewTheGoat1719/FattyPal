import type { Total } from '../domain/calc'
import { GOAL_KINDS, goalStatus, type Goal } from '../domain/goals'
import { NUTRIENTS, type NutrientKey } from '../domain/nutrients'
import { formatAmount } from '../lib/amount'

export function totalText(key: NutrientKey, total: Total): string {
  if (total.amount === undefined) return 'onbekend'
  return `${total.incomplete > 0 ? 'minstens ' : ''}${formatAmount(key, total.amount)}`
}

function statusText(key: NutrientKey, goal: Goal, total: Total): string {
  const status = goalStatus(goal, total)
  switch (status.state) {
    case 'reached':
      return goal.kind === 'max' ? 'op het maximum' : 'gehaald'
    case 'remaining':
      return `nog ${formatAmount(key, status.amount)}`
    case 'over':
      return `${formatAmount(key, status.amount)} erboven`
    case 'uncertain':
      return 'nog onzeker'
  }
}

interface Props {
  nutrient: NutrientKey
  total: Total
  goal?: Goal
}

export function NutrientSummary({ nutrient, total, goal }: Props) {
  const over = goal && goalStatus(goal, total).state === 'over'
  return (
    <div className="nutrient">
      <div className="line">
        <span>{NUTRIENTS[nutrient].label}</span>
        <strong>{totalText(nutrient, total)}</strong>
      </div>
      {goal && goal.value > 0 && (
        <progress className={over ? 'over' : undefined} max={goal.value} value={Math.min(total.amount ?? 0, goal.value)} />
      )}
      {(goal || total.incomplete > 0) && (
        <small className="line">
          <span>{goal && `${GOAL_KINDS[goal.kind]} ${formatAmount(nutrient, goal.value)}`}</span>
          <span>
            {[goal && statusText(nutrient, goal, total), total.incomplete > 0 && `${total.incomplete}× onbekend`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </small>
      )}
    </div>
  )
}
