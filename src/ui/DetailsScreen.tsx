import { dateLabel } from '../domain/dates'
import type { Advices } from '../domain/advice'
import type { Goal } from '../domain/goals'
import { dayTotals, type LogEntry } from '../domain/log'
import { NUTRIENT_KEYS } from '../domain/nutrients'
import { NutrientRow } from './NutrientRow'
import { ScreenHead } from './ScreenHead'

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
      <ScreenHead tone="today" title="Alle voedingsstoffen">
        <p>{dateLabel(date)} · tik op een regel om te zien waar het vandaan komt.</p>
      </ScreenHead>
      <div className="card rows">
        {NUTRIENT_KEYS.map((key) => (
          <NutrientRow key={key} nutrient={key} total={totals[key]} goal={goals.find((g) => g.key === key)} advice={advice?.[key]?.value} entries={entries} />
        ))}
      </div>
    </>
  )
}
