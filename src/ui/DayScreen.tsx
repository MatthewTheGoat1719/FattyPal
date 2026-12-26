import { useState } from 'react'
import { Handoff } from './Handoff'
import { Skeleton } from './Skeleton'
import { addDays, today } from '../domain/dates'
import type { Drink, DrinkSettings } from '../domain/drinks'
import type { Goal } from '../domain/goals'
import { canPig } from '../domain/pig'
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
import { Flame, Icon } from './Icons'
import { Logo } from './Logo'
import { Macros } from './Macros'
import { MealCard } from './MealCard'
import { Overview } from './Overview'
import { PigCard, Snout } from './PigDay'
import { Reactions } from './Reactions'
import { Thumb } from './photos'

interface Props {
  date: string
  entries: LogEntry[] | undefined
  /** De app is net geopend: er is nog niets geladen. */
  starting: boolean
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
  /** Dagen waarop je een vet varken was. */
  pigs: string[]
  onPig: () => void
  onPigUndo: () => void
}

/** Lege maaltijden na elkaar delen één kaart; de volgorde blijft. */
function mealGroups(entries: LogEntry[]): Meal[][] {
  const groups: Meal[][] = []
  let open: Meal[] | undefined
  for (const meal of Object.keys(MEALS) as Meal[]) {
    if (entries.some((e) => e.meal === meal)) {
      groups.push([meal])
      open = undefined
    } else if (open) open.push(meal)
    else groups.push((open = [meal]))
  }
  return groups
}

export function DayScreen(props: Props) {
  const { date, entries, goals, previousDay } = props
  /** Schuifrichting, alleen voor de dag waar je zelf naartoe ging. */
  const [slide, setSlide] = useState({ to: date, direction: 0 })
  const direction = slide.to === date ? slide.direction : 0
  const totals = entries && dayTotals(entries)
  const pig = props.pigs.includes(date)
  const [noticed, setNoticed] = useState(() => localStorage.getItem(SYNC_NOTICE_KEY) === '1')

  const show = (next: string) => {
    setSlide({ to: next, direction: Math.sign(next.localeCompare(date)) })
    props.onDate(next)
  }
  const move = (days: number) => show(addDays(date, days))

  const add = (meal: Meal) => (
    <button className="round" aria-label={`${MEALS[meal]}: toevoegen`} onClick={() => props.onAdd(meal)}>
      <Icon name="plus" />
    </button>
  )
  const head = (meal: Meal) => (
    <div className={`mealhead ${meal}`}>
      <Icon name={meal} />
      <h3>{MEALS[meal]}</h3>
      {add(meal)}
    </div>
  )

  return (
    <Swipe className={pig ? 'day pigday' : 'day'} onStep={move}>
      <DailyPost
        key={`bericht-${date}`}
        date={date}
        session={props.session}
        left={<Logo />}
        right={
          props.streak > 0 && (
            <p className="flames" title="Dagen achter elkaar gelogd">
              <Flame />
              <b>{props.streak}</b>
              <span className="sr">{props.streak === 1 ? 'dag' : 'dagen'} achter elkaar gelogd</span>
            </p>
          )
        }
      />

      <DateNav
        date={date}
        logged={props.logged}
        pigs={props.pigs}
        onDate={show}
        onStep={move}
      />

      {props.session.userId && <Reactions key={`reacties-${date}`} userId={props.session.userId} date={date} />}

      {!installed() && props.session.userId === null && (
        <p className="note">Niet ingelogd: je dagboek staat alleen in deze browser.</p>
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

      <Handoff loading={!entries} skeleton={<Skeleton kind="day" rows={4} now={props.starting} />}>
      {totals && entries && (
        <div key={date} className={direction > 0 ? 'slide' : direction < 0 ? 'slide previous' : undefined}>
          {pig && <PigCard date={date} onUndo={props.onPigUndo} />}
          <Overview entries={entries} totals={totals} goals={goals} pig={pig} />
          <button className="card allnutrients" onClick={props.onDetails}>
            Alle voedingsstoffen
            <span aria-hidden="true">›</span>
          </button>
          {!pig && canPig(date, today()) && (
            <button className="pigbutton" onClick={props.onPig}>
              <Snout />
              Ik ben een dik varken geweest
            </button>
          )}

          {mealGroups(entries).map((group) => {
            const meal = group[0]
            const items = entries.filter((e) => e.meal === meal)
            if (!items.length)
              return (
                <section key={meal} className="card meal empties">
                  {group.map((empty) => {
                    const before = previousDay.filter((e) => e.meal === empty)
                    return (
                      <div key={empty} className="emptymeal">
                        {head(empty)}
                        {before.length > 0 && (
                          <button className="copychip" onClick={() => props.onCopy(before, empty)}>
                            Zelfde als {date === today() ? 'gisteren' : 'de dag ervoor'}: {before.map((e) => e.name).join(', ')}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </section>
              )
            return (
              <MealCard key={meal} meal={meal} items={items} action={add(meal)}>
                <ul className="list">
                  {items.map((entry) => {
                    const values = entryNutrients(entry)
                    return (
                      <SwipeRow key={entry.id} onDelete={() => props.onDelete(entry)}>
                        <button onClick={() => props.onOpen(entry)}>
                          <Thumb id={entry.productId} />
                          <span>
                            {entry.name}
                            <small>{quantityText(entry)}</small>
                            <Macros values={values} />
                          </span>
                          <small className="kcal">{values.energy ? valueText('energy', values.energy) : 'kcal onbekend'}</small>
                        </button>
                      </SwipeRow>
                    )
                  })}
                </ul>
              </MealCard>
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
      </Handoff>
    </Swipe>
  )
}
