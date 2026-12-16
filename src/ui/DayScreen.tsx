import { useState } from 'react'
import { Skeleton } from './Skeleton'
import { addDays, today } from '../domain/dates'
import type { Drink, DrinkSettings } from '../domain/drinks'
import type { Goal } from '../domain/goals'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { valueText } from '../lib/amount'
import { quantityText } from '../lib/quantity'
import { Swipe } from './Swipe'
import { installed, SYNC_NOTICE, SYNC_NOTICE_KEY } from '../lib/installed'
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
  onNoticed: () => void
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
  const [noticed, setNoticed] = useState(() => localStorage.getItem(SYNC_NOTICE_KEY) === '1')

  const show = (next: string) => {
    setSlide({ to: next, direction: Math.sign(next.localeCompare(date)) })
    props.onDate(next)
  }
  const move = (days: number) => show(addDays(date, days))

  return (
    <Swipe className="day" onStep={move}>
      <div className="top">
        <Logo />
        {date === today() && props.streak > 0 && (
          <p className="streak" title="Dagen achter elkaar gelogd">
            <b>{props.streak}</b> {props.streak === 1 ? 'dag' : 'dagen'}
          </p>
        )}
      </div>
      <DailyPost key={`bericht-${date}`} date={date} session={props.session} />

      <DateNav date={date} logged={props.logged} onDate={show} onStep={move} />


      {props.session.userId && <Reactions key={`reacties-${date}`} userId={props.session.userId} date={date} />}

      {!installed() && !props.session.userId && (
        <div className="warnings">
          <p>
            <strong>De browser en de app op je beginscherm zijn apart.</strong> Log bij Account in op allebei, dan zie je
            overal hetzelfde.
          </p>
        </div>
      )}
      {props.session.userId && !noticed && (
        <div className="warnings">
          <p>{SYNC_NOTICE}</p>
          <button
            onClick={() => {
              localStorage.setItem(SYNC_NOTICE_KEY, '1')
              setNoticed(true)
              props.onNoticed()
            }}
          >
            Begrepen
          </button>
        </div>
      )}
      {props.backupDue && (
        <div className="warnings">
          <p>Het is tijd voor een back-up van je dagboek.</p>
          <button onClick={props.onSettings}>Naar back-up</button>
        </div>
      )}

      {!entries && <Skeleton day rows={4} />}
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
