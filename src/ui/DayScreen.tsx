import { addDays, dateLabel, today } from '../domain/dates'
import type { Goal } from '../domain/goals'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { NEVO_REFERENCE } from '../domain/nevo'
import { MAIN_KEYS } from '../domain/nutrients'
import { valueText } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { NutrientSummary, totalText } from './NutrientSummary'

/** Draait de app vanaf het beginscherm? */
const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

interface Props {
  date: string
  entries: LogEntry[] | undefined
  goals: Goal[]
  onDate: (date: string) => void
  onAdd: (meal: Meal) => void
  onOpen: (entry: LogEntry) => void
  onDetails: () => void
  backupDue: boolean
  onSettings: () => void
  onGoals: () => void
  /** Regels van de dag ervoor, om een maaltijd te kopiëren. */
  previousDay: LogEntry[]
  onCopy: (items: LogEntry[], meal: Meal) => void
}

export function DayScreen({ date, entries, goals, onDate, onAdd, onOpen, onDetails, previousDay, onCopy, backupDue, onSettings, onGoals }: Props) {
  const totals = entries && dayTotals(entries)

  return (
    <>
      <header>
        <button aria-label="Vorige dag" onClick={() => onDate(addDays(date, -1))}>
          ‹
        </button>
        <h2>{dateLabel(date)}</h2>
        <button aria-label="Volgende dag" onClick={() => onDate(addDays(date, 1))}>
          ›
        </button>
      </header>

      {!installed() && (
        <div className="warnings">
          <p>
            <strong>Zet FattyPal eerst op je beginscherm.</strong> Tik in Safari op de deelknop (soms achter •••) en kies
            "Zet op beginscherm". Wat je hier in de browser invoert, staat niet in de app.
          </p>
        </div>
      )}
      {backupDue && (
        <div className="warnings">
          <p>Het is tijd voor een back-up van je dagboek.</p>
          <button onClick={onSettings}>Naar back-up</button>
        </div>
      )}

      {totals && (
        <div className="card">
          {goals.length === 0 && (
            <button className="link" onClick={onGoals}>
              Stel je dagdoelen in
            </button>
          )}
          {MAIN_KEYS.map((key) => (
            <NutrientSummary key={key} nutrient={key} total={totals[key]} goal={goals.find((g) => g.key === key)} />
          ))}
          <button className="link" onClick={onDetails}>
            Alle voedingsstoffen
          </button>
        </div>
      )}

      {entries &&
        (Object.keys(MEALS) as Meal[]).map((meal) => {
          const items = entries.filter((e) => e.meal === meal)
          const before = previousDay.filter((e) => e.meal === meal)
          return (
            <section key={meal}>
              <h3 className="line">
                {MEALS[meal]}
                {items.length > 0 && <small>{totalText('energy', dayTotals(items).energy)}</small>}
              </h3>
              <ul className="card list">
                {items.map((entry) => {
                  const energy = entryNutrients(entry).energy
                  const isUnit = entry.unit === 'g' || entry.unit === 'ml'
                  return (
                    <li key={entry.id}>
                      <button onClick={() => onOpen(entry)}>
                        <span>
                          {entry.name}
                          <small>
                            {isUnit
                              ? `${formatNumber(entry.quantity)} ${entry.unit}`
                              : `${formatNumber(entry.quantity, 2)} × ${entry.unit} (${formatNumber(entry.amount)} ${entry.basis})`}
                          </small>
                        </span>
                        <small>{energy ? valueText('energy', energy) : 'kcal onbekend'}</small>
                      </button>
                    </li>
                  )
                })}
                <li>
                  <button className="link" onClick={() => onAdd(meal)}>
                    + Toevoegen
                  </button>
                </li>
                {items.length === 0 && before.length > 0 && (
                  <li>
                    <button className="link" onClick={() => onCopy(before, meal)}>
                      <span>
                        Kopieer van {date === today() ? 'gisteren' : 'de dag ervoor'}
                        <small>{before.map((e) => e.name).join(', ')}</small>
                      </span>
                    </button>
                  </li>
                )}
              </ul>
            </section>
          )
        })}
      <p className="muted">{NEVO_REFERENCE}</p>
    </>
  )
}
