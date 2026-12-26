import { useEffect, useRef, useState } from 'react'
import { Empty, Failed } from './Empty'
import { Skeleton } from './Skeleton'
import { isDrink, isEntry, isGoal } from '../backup'
import { loadCards, type Card } from '../cloud/cards'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'
import { addDays, today } from '../domain/dates'
import { drinkTotals, type Drink } from '../domain/drinks'
import type { Goal } from '../domain/goals'
import type { Product } from '../domain/product'
import { weekSummary } from '../domain/week'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { formatAmount, valueText } from '../lib/amount'
import { formatNumber } from '../lib/number'
import { ReactTo } from './Reactions'
import { quantityText } from '../lib/quantity'
import { Avatar } from './Avatar'
import { DateNav } from './DateNav'
import { DetailsScreen } from './DetailsScreen'
import { GoalChips } from './GoalChips'
import { Icon } from './Icons'
import { Macros } from './Macros'
import { MealCard } from './MealCard'
import { Overview } from './Overview'
import { PigCard } from './PigDay'
import { Swipe } from './Swipe'
import { TakeOver } from './TakeOver'
import { Thumb } from './photos'

interface Data {
  date: string
  shares: boolean
  sharesGoals: boolean
  entries: LogEntry[]
  goals: Goal[]
  drinks: Drink[]
  pigs: string[]
}

interface Props {
  id: string
  /** Je eigen account, om te kunnen reageren. */
  userId: string | undefined
  username: string
  /** Dag om mee te openen, bijvoorbeeld na een melding. */
  startDate?: string
  /** Gedeelde producten en recepten van iedereen; hier gefilterd op deze vriend. */
  shared: Product[]
  onProduct: (product: Product) => void
  onBack: () => void
  /** Zet deze regels in je eigen dagboek. */
  onTake: (items: LogEntry[], date: string, meal: Meal) => Promise<void>
}

/** Het profiel van een vriend: alleen kijken. */
export function FriendDay({ id, userId, username, startDate, shared, onProduct, onBack, onTake }: Props) {
  const [date, setDate] = useState(startDate ?? today)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  /** Telt op bij opnieuw proberen. */
  const [round, setRound] = useState(0)
  const [card, setCard] = useState<Card>()
  const [recent, setRecent] = useState<LogEntry[]>()
  const [details, setDetails] = useState(false)
  const theirs = shared.filter((p) => p.sharedBy === username)

  useEffect(() => {
    let current = true
    void loadCards([id]).then(({ byId }) => current && setCard(byId[id]))
    // Zonder toegang komt er niets terug; dan blijft het weekoverzicht weg.
    void supabase()
      .from('entries')
      .select('data')
      .eq('user_id', id)
      .gte('date', addDays(today(), -6))
      .then(({ data }) => current && setRecent((data ?? []).map((row) => row.data as LogEntry).filter(isEntry)))
    return () => {
      current = false
    }
  }, [id, round])
  const week = recent?.length ? weekSummary(recent, today()) : undefined

  useEffect(() => {
    let current = true
    setError('')
    void Promise.all([
      supabase().rpc('can_view', { owner: id }),
      supabase().rpc('can_view_goals', { owner: id }),
      supabase().from('entries').select('data').eq('user_id', id).eq('date', date),
      supabase().from('shared_goals').select('data').eq('user_id', id).maybeSingle(),
      supabase().from('drinks').select('data').eq('user_id', id).eq('date', date),
      supabase().from('pigs').select('date').eq('user_id', id),
    ]).then(([access, goalAccess, entries, goals, drinks, pigs]) => {
      if (!current) return
      const failed = access.error ?? goalAccess.error ?? entries.error ?? goals.error
      if (failed) return setError(authMessage(failed.message))
      setData({
        date,
        shares: access.data === true,
        sharesGoals: goalAccess.data === true,
        // Gegevens van een ander: alleen overnemen wat de juiste vorm heeft.
        entries: (entries.data ?? [])
          .map((row) => row.data as LogEntry)
          .filter(isEntry)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        goals: Array.isArray(goals.data?.data) ? (goals.data.data as Goal[]).filter(isGoal) : [],
        // Een fout hier (tabel nog niet aangemaakt) houdt de rest niet tegen.
        drinks: (drinks.data ?? []).map((row) => row.data as Drink).filter(isDrink),
        pigs: (pigs.data ?? []).map((row) => String(row.date)),
      })
    })
    return () => {
      current = false
    }
  }, [id, date, round])

  // Na een melding meteen bij die dag, niet bovenaan het profiel. Pas als alles erboven er staat.
  const dayTop = useRef<HTMLDivElement>(null)
  const jumped = useRef(!startDate)
  const complete = Boolean(data && recent)
  useEffect(() => {
    if (!complete || jumped.current) return
    jumped.current = true
    dayTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [complete])

  const move = (days: number) => setDate(addDays(date, days))
  const day = data?.date === date ? data : undefined
  const pig = data?.pigs.includes(date) ?? false

  if (details && day) {
    return <DetailsScreen date={date} entries={day.entries} goals={day.goals} onBack={() => setDetails(false)} />
  }

  return (
    <Swipe className={pig ? 'day pigday' : 'day'} onStep={move}>
      <header>
        <button onClick={onBack}>‹ Vrienden</button>
      </header>
      <div className="card screenhead friends profilehead">
        <Avatar photo={card?.photo} name={username} big />
        <h1 className="friendname">{username}</h1>
        {card?.bio && <p className="muted">{card.bio}</p>}
      </div>

      {!recent && !error && (
        <>
          <h3>Laatste 7 dagen</h3>
          <Skeleton kind="stats" />
        </>
      )}
      {week && week.logged > 0 && (
        <>
          <h3>Laatste 7 dagen</h3>
          <div className="card weekstats">
            <span>
              <b>{week.logged} / 7</b>
              <small>dagen gelogd</small>
            </span>
            <span>
              <b>{week.energy === undefined ? '–' : formatAmount('energy', week.energy)}</b>
              <small>gem. per gelogde dag</small>
            </span>
            <span>
              <b>{week.protein === undefined ? '–' : formatAmount('protein', week.protein)}</b>
              <small>eiwit per gelogde dag</small>
            </span>
          </div>
        </>
      )}
      {day?.sharesGoals && day.goals.length > 0 && (
        <>
          <h3>Doelen per dag</h3>
          <div className="card">
            <GoalChips goals={day.goals} />
          </div>
        </>
      )}
      {theirs.length > 0 && (
        <details className="theirs">
          <summary>Producten en recepten ({theirs.length})</summary>
          <ul className="card list">
            {theirs.map((p) => (
              <li key={p.id}>
                <button onClick={() => onProduct(p)}>
                  {p.photo && <img className="thumb" src={p.photo} alt="" />}
                  <span>
                    {p.name}
                    <small>{p.recipe ? 'Recept' : p.brand || 'Product'}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div ref={dayTop} className="daytop" />
      <DateNav date={date} logged={(recent ?? []).map((e) => e.date)} pigs={data?.pigs ?? []} onDate={setDate} onStep={move} />

      {error && <Failed reason={error} onRetry={() => setRound(round + 1)} />}
      {!error && !day && <Skeleton kind="day" rows={3} net />}
      {day && pig && <PigCard date={date} name={username} />}
      {day && !day.shares && <Empty title="Dit dagboek is privé">{username} deelt het dagboek niet met jou.</Empty>}
      {day?.shares && userId && <ReactTo key={`${id}-${date}`} owner={id} userId={userId} date={date} />}
      {day?.shares && (
        <div key={date} className="slide">
          <Overview entries={day.entries} totals={dayTotals(day.entries)} goals={day.goals} pig={pig} />
          <button className="card allnutrients" onClick={() => setDetails(true)}>
            Alle voedingsstoffen
            <span aria-hidden="true">›</span>
          </button>
          {(Object.keys(MEALS) as Meal[]).map((meal) => {
            const items = day.entries.filter((e) => e.meal === meal)
            if (!items.length)
              return (
                <section key={meal} className="card meal">
                  <div className={`mealhead ${meal}`}>
                    <Icon name={meal} />
                    <h3>
                      {MEALS[meal]}
                      <small>niets gelogd</small>
                    </h3>
                  </div>
                </section>
              )
            return (
              <MealCard key={meal} meal={meal} items={items}>
                  <ul className="list">
                    {items.map((entry) => {
                      const values = entryNutrients(entry)
                      return (
                        <li key={entry.id}>
                          <div className="readonly">
                            <Thumb id={entry.productId} fallback={theirs.find((p) => p.id === entry.productId)?.photo} />
                            <span>
                              {entry.name}
                              <small>{quantityText(entry)}</small>
                              <Macros values={values} />
                            </span>
                            <small className="kcal">{values.energy ? valueText('energy', values.energy) : 'kcal onbekend'}</small>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                <TakeOver meal={meal} onTake={(to, as) => onTake(items, to, as)} />
              </MealCard>
            )
          })}
          {day.drinks.length > 0 && <FriendDrinks drinks={day.drinks} />}
        </div>
      )}
    </Swipe>
  )
}

function FriendDrinks({ drinks }: { drinks: Drink[] }) {
  const { water, cups, caffeine } = drinkTotals(drinks)
  return (
    <section className="card drinks">
      <div className="drinkhead">
        <h3>Water</h3>
        <b>{formatNumber(water)} ml</b>
      </div>
      <div className="drinkhead">
        <h3>Koffie</h3>
        <span>
          <b>{cups} ×</b>
          {cups > 0 && <small> ± {formatNumber(Math.round(caffeine))} mg cafeïne (schatting)</small>}
        </span>
      </div>
    </section>
  )
}
