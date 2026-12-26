import { dateLabel, dateTitle, today, weekOf } from '../domain/dates'
import { Swipe } from './Swipe'

const weekday = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' })

interface Props {
  date: string
  /** Datums waarop iets is gelogd. */
  logged: string[]
  /** Datums met een varken erop. */
  pigs: string[]
  onDate: (date: string) => void
  onStep: (days: number) => void
}

/** Datum met pijlen en de week eronder; hetzelfde voor jou en voor vrienden. */
export function DateNav({ date, logged, pigs, onDate, onStep }: Props) {
  const title = dateTitle(date)
  return (
    <>
      <div className="datebar">
        <button aria-label="Vorige dag" onClick={() => onStep(-1)}>
          ‹
        </button>
        <h2>
          {title.day}
          <small>{title.month}</small>
        </h2>
        <button aria-label="Volgende dag" onClick={() => onStep(1)}>
          ›
        </button>
      </div>
      <Swipe className="week" onStep={(step) => onStep(step * 7)}>
        {weekOf(date).map((day) => (
          <button
            key={day}
            aria-label={pigs.includes(day) ? `${dateLabel(day)}, varkensdag` : dateLabel(day)}
            aria-current={day === date ? 'date' : undefined}
            className={[day === today() && 'now', logged.includes(day) && 'logged', pigs.includes(day) && 'pig'].filter(Boolean).join(' ')}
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
