import { useState } from 'react'
import { addDays, today } from '../domain/dates'
import type { Drink, DrinkSettings } from '../domain/drinks'
import type { Goal } from '../domain/goals'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { valueText } from '../lib/amount'
import { quantityText } from '../lib/quantity'
import { Swipe } from './Swipe'
import { SwipeRow } from './SwipeRow'
import { DailyPost } from './DailyPost'
import { DateNav } from './DateNav'
import { Drinks } from './Drinks'
import type { Session } from '../cloud/useSession'
import { Icon } from './Icons'
import { Logo } from './Logo'
import { totalText } from './NutrientRow'
import { Overview } from './Overview'
import { Reactions } from './Reactions'
import { Thumb } from './photos'

/** Draait de app vanaf het beginscherm? */
const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

interface Props {
  date: string
  entries: LogEntry[] | undefined
  goals: Goal[]
  session: Session
  /** Datums van deze week waarop iets is gelogd. */
  logged: string[]
  /** Dagen achter elkaar gelogd, tot en met vandaag. */
  streak: number
  onDate: (date: string) => void
  onAdd: (meal: Meal) => void
  onOpen: (entry: LogEntry) => void
  onDelete: (entry: LogEntry) => void
  onDetails: () => void
  backupDue: boolean
  onSettings: () => void
  /** Regels van de dag ervoor, om een maaltijd te kopiëren. */
  previousDay: LogEntry[]
  onCopy: (items: LogEntry[], meal: Meal) => void
  drinks: Drink[]
  drinkSettings: DrinkSettings
  onDrink: (drink: Drink) => void
  onDeleteDrink: (id: string) => void
}

export function DayScreen(props: Props) {
  const { date, entries, goals, previousDay } = props
  /** Schuifrichting, alleen voor de dag waar je zelf naartoe ging. */
  const [slide, setSlide] = useState({ to: date, direction: 0 })
  const direction = slide.to === date ? slide.direction : 0
  const totals = entries && dayTotals(entries)

  const show = (next: string) => {
    setSlide({ to: next, direction: Math.sign(next.localeCompare(date)) })
    props.onDate(next)
  }
  const move = (days: number) => show(addDays(date, days))

  return (
    <Swipe className="day" onStep={move}>
      <Logo />
      <DailyPost key={`bericht-${date}`} date={date} session={props.session} />

      <DateNav date={date} logged={props.logged} onDate={show} onStep={move} />

      {date === today() && props.streak > 0 && (
        <p className="streak">
          <b>{props.streak}</b> {props.streak === 1 ? 'dag' : 'dagen'} achter elkaar gelogd
        </p>
      )}

      {props.session.userId && <Reactions key={`reacties-${date}`} userId={props.session.userId} date={date} />}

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
          <Overview entries={entries} totals={totals} goals={goals} />
          <button className="card allnutrients" onClick={props.onDetails}>
            Alle voedingsstoffen
            <span aria-hidden="true">›</span>
          </button>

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
                      return (
                        <SwipeRow key={entry.id} onDelete={() => props.onDelete(entry)}>
                          <button onClick={() => props.onOpen(entry)}>
                            <Thumb id={entry.productId} />
                            <span>
                              {entry.name}
                              <small>{quantityText(entry)}</small>
                            </span>
                            <small className="kcal">{energy ? valueText('energy', energy) : 'kcal onbekend'}</small>
                          </button>
                        </SwipeRow>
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
          <Drinks
            date={date}
            drinks={props.drinks}
            settings={props.drinkSettings}
            onAdd={props.onDrink}
            onDelete={props.onDeleteDrink}
          />
        </div>
      )}
    </Swipe>
  )
}
