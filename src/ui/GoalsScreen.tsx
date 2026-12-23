import { useState } from 'react'
import type { Advices } from '../domain/advice'
import { isVolume, type DrinkSettings } from '../domain/drinks'
import { defaultKind, GOAL_KINDS, type Goal, type GoalKind } from '../domain/goals'
import { isSub, MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { formatNumber, parseNumber } from '../lib/number'
import { ScreenHead } from './ScreenHead'

interface Props {
  goals: Goal[]
  drinks: DrinkSettings
  advice: Advices
  onSave: (goals: Goal[], drinks: DrinkSettings) => void
  onBack: () => void
}

type Rows = Partial<Record<NutrientKey, { kind?: GoalKind; value?: string }>>

export function GoalsScreen({ goals, drinks, advice, onSave, onBack }: Props) {
  const [glass, setGlass] = useState(() => String(drinks.glass).replace('.', ','))
  const [water, setWater] = useState(() => (drinks.goal === undefined ? '' : String(drinks.goal).replace('.', ',')))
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
    const size = parseNumber(glass.trim())
    const goal = water.trim() ? parseNumber(water.trim()) : undefined
    if (size === undefined || !isVolume(size)) wrong.push('Glas: vul een aantal ml tussen 1 en 5000 in.')
    if (water.trim() && (goal === undefined || !isVolume(goal))) wrong.push('Waterdoel: vul een aantal ml tussen 1 en 5000 in.')
    setErrors(wrong)
    if (wrong.length === 0) onSave(next, { glass: size!, goal })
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
        placeholder={advice[key] ? `advies ${formatNumber(advice[key].value)}` : 'geen'}
        value={rows[key]?.value ?? ''}
        onChange={(e) => setRows({ ...rows, [key]: { ...rows[key], value: e.target.value } })}
      />
      {advice[key]?.note && <small className="advicenote">{advice[key].note}</small>}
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
        <button type="button" onClick={onBack}>
          ‹ Terug
        </button>
        <button type="submit" className="primary">
          Bewaar
        </button>
      </header>
      <ScreenHead tone="goals" title="Doelen per dag">
        <p>Laat leeg waar je geen doel voor wilt.</p>
      </ScreenHead>
      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <div className="card">{MAIN_KEYS.map(row)}</div>
      <div className="card">
        <label>
          Water per dag (ml)
          <input inputMode="decimal" placeholder="geen" value={water} onChange={(e) => setWater(e.target.value)} />
        </label>
        <label>
          Mijn glas (ml)
          <input inputMode="decimal" value={glass} onChange={(e) => setGlass(e.target.value)} />
        </label>
      </div>
      <details>
        <summary>Meer voedingsstoffen</summary>
        <p className="muted">
          {Object.keys(advice).length
            ? 'Leeg laten is het advies volgen (EFSA, voor je leeftijd en geslacht). Vul je iets in, dan geldt jouw doel.'
            : 'Voor advieswaarden: vul bij Account je geslacht en geboortedatum in (vanaf 18 jaar).'}
        </p>
        <div className="card">{OTHER_KEYS.map(row)}</div>
      </details>
    </form>
  )
}
