import { dateLabel } from '../domain/dates'
import type { Advices } from '../domain/advice'
import type { Goal } from '../domain/goals'
import { dayTotals, type LogEntry } from '../domain/log'
import { NUTRIENT_KEYS } from '../domain/nutrients'
import { NutrientRow } from './NutrientRow'

interface Props {
  date: string
  entries: LogEntry[]
  goals: Goal[]
  /** Alleen bij je eigen dag. */
  advice?: Advices
  onBack: () => void
}

export function DetailsScreen({ date, entries, goals, advice, onBack }: Props) {
  const totals = dayTotals(entries)
  return (
    <>
      <header>
        <button onClick={onBack}>‹ Terug</button>
      </header>
      <h2>Alle voedingsstoffen · {dateLabel(date)}</h2>
      <p className="muted">Tik op een regel om te zien waar het vandaan komt.</p>
      <div className="card rows">
        {NUTRIENT_KEYS.map((key) => (
          <NutrientRow key={key} nutrient={key} total={totals[key]} goal={goals.find((g) => g.key === key)} advice={advice?.[key]?.value} entries={entries} />
        ))}
      </div>
    </>
  )
}
