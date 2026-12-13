import { dateLabel } from '../domain/dates'
import type { Goal } from '../domain/goals'
import { dayTotals, type LogEntry } from '../domain/log'
import { NEVO_REFERENCE } from '../domain/nevo'
import { NUTRIENT_KEYS } from '../domain/nutrients'
import { NutrientSummary } from './NutrientSummary'

interface Props {
  date: string
  entries: LogEntry[]
  goals: Goal[]
  onBack: () => void
}

export function DetailsScreen({ date, entries, goals, onBack }: Props) {
  const totals = dayTotals(entries)
  return (
    <>
      <header>
        <button onClick={onBack}>‹ Terug</button>
      </header>
      <h2>Alle voedingsstoffen · {dateLabel(date)}</h2>
      <div className="card">
        {NUTRIENT_KEYS.map((key) => {
          const unknown = entries.filter((e) => !e.per100[key]?.complete).map((e) => e.name)
          return (
            <div key={key}>
              <NutrientSummary nutrient={key} total={totals[key]} goal={goals.find((g) => g.key === key)} />
              {unknown.length > 0 && (
                <details>
                  <summary>
                    <small>Bij welke producten onbekend?</small>
                  </summary>
                  <small>{[...new Set(unknown)].join(', ')}</small>
                </details>
              )}
            </div>
          )
        })}
      </div>
      <p className="muted">{NEVO_REFERENCE}</p>
    </>
  )
}
