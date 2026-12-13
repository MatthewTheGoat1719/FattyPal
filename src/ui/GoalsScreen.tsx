import { useState } from 'react'
import { defaultKind, GOAL_KINDS, type Goal, type GoalKind } from '../domain/goals'
import { isSub, MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { parseNumber } from '../lib/number'

interface Props {
  goals: Goal[]
  onSave: (goals: Goal[]) => void
}

type Rows = Partial<Record<NutrientKey, { kind?: GoalKind; value?: string }>>

export function GoalsScreen({ goals, onSave }: Props) {
  const [rows, setRows] = useState<Rows>(() =>
    Object.fromEntries(goals.map((g) => [g.key, { kind: g.kind, value: String(g.value).replace('.', ',') }])),
  )
  const [errors, setErrors] = useState<string[]>([])

  function submit() {
    const next: Goal[] = []
    const wrong: string[] = []
    for (const key of [...MAIN_KEYS, ...OTHER_KEYS]) {
      const text = rows[key]?.value?.trim()
      if (!text) continue
      const value = parseNumber(text)
      if (value === undefined) wrong.push(`${NUTRIENTS[key].label}: "${text}" is geen getal.`)
      else next.push({ key, kind: rows[key]?.kind ?? defaultKind(key), value })
    }
    setErrors(wrong)
    if (wrong.length === 0) onSave(next)
  }

  const row = (key: NutrientKey) => (
    <div key={key} className={isSub(key) ? 'goal sub' : 'goal'}>
      <span>
        {NUTRIENTS[key].label} ({NUTRIENTS[key].unit})
      </span>
      <select
        aria-label={`Soort doel voor ${NUTRIENTS[key].label}`}
        value={rows[key]?.kind ?? defaultKind(key)}
        onChange={(e) => setRows({ ...rows, [key]: { ...rows[key], kind: e.target.value as GoalKind } })}
      >
        {Object.entries(GOAL_KINDS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input
        aria-label={`Doel voor ${NUTRIENTS[key].label}`}
        inputMode="decimal"
        placeholder="geen"
        value={rows[key]?.value ?? ''}
        onChange={(e) => setRows({ ...rows, [key]: { ...rows[key], value: e.target.value } })}
      />
    </div>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <header>
        <h2>Doelen per dag</h2>
        <button type="submit" className="primary">
          Bewaar
        </button>
      </header>
      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <div className="card">{MAIN_KEYS.map(row)}</div>
      <details>
        <summary>Meer voedingsstoffen</summary>
        <div className="card">{OTHER_KEYS.map(row)}</div>
      </details>
    </form>
  )
}
