import type { Total } from './calc'
import type { NutrientKey } from './nutrients'

export const GOAL_KINDS = { min: 'minimaal', max: 'maximaal', target: 'streef' } as const
export type GoalKind = keyof typeof GOAL_KINDS

export interface Goal {
  key: NutrientKey
  kind: GoalKind
  value: number
}

export function defaultKind(key: NutrientKey): GoalKind {
  if (['satFat', 'sugars', 'salt', 'sodium'].includes(key)) return 'max'
  if (['energy', 'carbs', 'fat'].includes(key)) return 'target'
  return 'min'
}

export type GoalStatus =
  | { state: 'reached' }
  | { state: 'remaining'; amount: number }
  | { state: 'over'; amount: number }
  /** Door onbekende waarden is niet te zeggen hoe het ervoor staat. */
  | { state: 'uncertain' }

/**
 * Bij een onvolledig totaal is de bekende som alleen een ondergrens:
 * "gehaald" of "erboven" staat dan vast, "nog zoveel over" niet.
 */
export function goalStatus(goal: Goal, total: Total): GoalStatus {
  const amount = total.amount ?? 0
  // toFixed haalt kommaruis weg die na aftrekken als piepklein verschil overblijft.
  const difference = Number((amount - goal.value).toFixed(9))
  if (goal.kind === 'min' && difference >= 0) return { state: 'reached' }
  if (goal.kind !== 'min' && difference > 0) return { state: 'over', amount: difference }
  if (total.incomplete > 0) return { state: 'uncertain' }
  if (difference === 0) return { state: 'reached' }
  return { state: 'remaining', amount: -difference }
}
