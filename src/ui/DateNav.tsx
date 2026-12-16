import type { ReactNode } from 'react'
import { dateLabel, today, weekOf } from '../domain/dates'
import { Swipe } from './Swipe'

const weekday = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' })

interface Props {
  date: string
  /** Datums waarop iets is gelogd. */
  logged: string[]
  onDate: (date: string) => void
  onStep: (days: number) => void
  /** Op je eigen dagscherm staan logo en reeks op dezelfde regel. */
  before?: ReactNode
  after?: ReactNode
}

/** Datum met pijlen en de week eronder; hetzelfde voor jou en voor vrienden. */
export function DateNav({ date, logged, onDate, onStep, before, after }: Props) {
  return (
    <>
      <div className={before ? 'datebar mini' : 'datebar'}>
        {before}
        <button aria-label="Vorige dag" onClick={() => onStep(-1)}>
          ‹
        </button>
        <h2>{dateLabel(date)}</h2>
        <button aria-label="Volgende dag" onClick={() => onStep(1)}>
          ›
        </button>
        {after}
      </div>
      <Swipe className="week" onStep={(step) => onStep(step * 7)}>
        {weekOf(date).map((day) => (
          <button
            key={day}
            aria-label={dateLabel(day)}
            aria-current={day === date ? 'date' : undefined}
            className={[day === today() && 'now', logged.includes(day) && 'logged'].filter(Boolean).join(' ')}
            onClick={() => onDate(day)}
          >
            <span>{weekday.format(new Date(`${day}T12:00:00`))}</span>
            <b>{Number(day.slice(8))}</b>
          </button>
        ))}
      </Swipe>
    </>
  )
}
