import { useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { addDays, dateLabel, today, weekOf } from '../domain/dates'
import { swipeDirection } from '../domain/gestures'
import type { Goal } from '../domain/goals'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { NEVO_REFERENCE } from '../domain/nevo'
import { valueText } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { DailyPost } from './DailyPost'
import type { Session } from '../cloud/useSession'
import { Icon } from './Icons'
import { Logo } from './Logo'
import { totalText } from './NutrientSummary'
import { Overview } from './Overview'

/** Draait de app vanaf het beginscherm? */
const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** Roept onStep aan bij een horizontale veeg. */
function Swipe({
  onStep,
  className,
  children,
}: {
  onStep: (step: -1 | 1) => void
  className?: string
  children: ReactNode
}) {
  const start = useRef<{ x: number; y: number }>(undefined)

  return (
    <div
      className={className}
      onTouchStart={(e: TouchEvent) => {
        e.stopPropagation()
        const { clientX: x, clientY: y } = e.touches[0]
        const typing = (e.target as Element).closest('input, textarea, select')
        // De randen zijn van iOS (terugvegen).
        const edge = x < 24 || x > window.innerWidth - 24
        start.current = e.touches.length > 1 || typing || edge ? undefined : { x, y }
      }}
      onTouchEnd={(e: TouchEvent) => {
        e.stopPropagation()
        if (!start.current) return
        const { clientX, clientY } = e.changedTouches[0]
        const step = swipeDirection(clientX - start.current.x, clientY - start.current.y)
        start.current = undefined
        if (step) onStep(step)
      }}
    >
      {children}
    </div>
  )
}

interface Props {
  date: string
  entries: LogEntry[] | undefined
  goals: Goal[]
  session: Session
  /** Datums van deze week waarop iets is gelogd. */
  logged: string[]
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

const weekday = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' })

export function DayScreen(props: Props) {
  const { date, entries, goals, previousDay } = props
  const [direction, setDirection] = useState(0)
  const totals = entries && dayTotals(entries)

  const show = (next: string) => {
    setDirection(Math.sign(next.localeCompare(date)))
    props.onDate(next)
  }
  const move = (days: number) => show(addDays(date, days))

  return (
    <Swipe className="day" onStep={move}>
      <Logo />
      <DailyPost key={`bericht-${date}`} date={date} session={props.session} />

      <div className="datebar">
        <button aria-label="Vorige dag" onClick={() => move(-1)}>
          ‹
        </button>
        <h2>{dateLabel(date)}</h2>
        <button aria-label="Volgende dag" onClick={() => move(1)}>
          ›
        </button>
      </div>
      <Swipe className="week" onStep={(step) => move(step * 7)}>
        {weekOf(date).map((day) => (
          <button
            key={day}
            aria-label={dateLabel(day)}
            aria-current={day === date ? 'date' : undefined}
            className={[day === today() && 'now', props.logged.includes(day) && 'logged'].filter(Boolean).join(' ')}
            onClick={() => show(day)}
          >
            <span>{weekday.format(new Date(`${day}T12:00:00`))}</span>
            <b>{Number(day.slice(8))}</b>
          </button>
        ))}
      </Swipe>

      {!installed() && (
        <div className="warnings">
          <p>
            <strong>Zet FattyPal eerst op je beginscherm.</strong> Tik in Safari op de deelknop (soms achter •••) en kies
            "Zet op beginscherm". Wat je hier in de browser invoert, staat niet in de app.
          </p>
        </div>
      )}
      {props.backupDue && (
        <div className="warnings">
          <p>Het is tijd voor een back-up van je dagboek.</p>
          <button onClick={props.onSettings}>Naar back-up</button>
        </div>
      )}

      {totals && entries && (
        <div key={date} className={direction > 0 ? 'slide' : direction < 0 ? 'slide previous' : undefined}>
          <div className="card">
            <Overview totals={totals} goals={goals} />
            <div className="line">
              <button className="link" onClick={props.onDetails}>
                Alle voedingsstoffen
              </button>
              {goals.length === 0 && (
                <button className="link" onClick={props.onGoals}>
                  Stel je doelen in
                </button>
              )}
            </div>
          </div>

          {(Object.keys(MEALS) as Meal[]).map((meal) => {
            const items = entries.filter((e) => e.meal === meal)
            const before = previousDay.filter((e) => e.meal === meal)
            return (
              <section key={meal} className="card meal">
                <div className={`mealhead ${meal}`}>
                  <Icon name={meal} />
                  <h3>
                    {MEALS[meal]}
                    <small>{items.length ? totalText('energy', dayTotals(items).energy) : 'nog niets'}</small>
                  </h3>
                  <button className="round" aria-label={`${MEALS[meal]}: toevoegen`} onClick={() => props.onAdd(meal)}>
                    <Icon name="plus" />
                  </button>
                </div>
                {items.length > 0 && (
                  <ul className="list">
                    {items.map((entry) => {
                      const energy = entryNutrients(entry).energy
                      const isUnit = entry.unit === 'g' || entry.unit === 'ml'
                      return (
                        <li key={entry.id}>
                          <button onClick={() => props.onOpen(entry)}>
                            <span>
                              {entry.name}
                              <small>
                                {isUnit
                                  ? `${formatNumber(entry.quantity)} ${entry.unit}`
                                  : `${formatNumber(entry.quantity, 2)} × ${entry.unit} (${formatNumber(entry.amount)} ${entry.basis})`}
                              </small>
                            </span>
                            <small className="kcal">{energy ? valueText('energy', energy) : 'kcal onbekend'}</small>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {items.length === 0 && before.length > 0 && (
                  <button className="link copy" onClick={() => props.onCopy(before, meal)}>
                    Kopieer van {date === today() ? 'gisteren' : 'de dag ervoor'}
                    <small>{before.map((e) => e.name).join(', ')}</small>
                  </button>
                )}
              </section>
            )
          })}
          <p className="muted reference">{NEVO_REFERENCE}</p>
        </div>
      )}
    </Swipe>
  )
}
