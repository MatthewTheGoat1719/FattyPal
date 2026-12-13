import { useEffect, useState } from 'react'
import { isEntry, isGoal } from '../backup'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'
import { addDays, dateLabel, today } from '../domain/dates'
import type { Goal } from '../domain/goals'
import { dayTotals, entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { valueText } from '../lib/amount'
import { quantityText } from '../lib/quantity'
import { GoalChips } from './GoalChips'
import { Icon } from './Icons'
import { totalText } from './NutrientRow'
import { Overview } from './Overview'
import { Swipe } from './Swipe'

interface Data {
  date: string
  shares: boolean
  sharesGoals: boolean
  entries: LogEntry[]
  goals: Goal[]
}

/** De dag van een vriend: alleen kijken. */
export function FriendDay({ id, username, onBack }: { id: string; username: string; onBack: () => void }) {
  const [date, setDate] = useState(today)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    setError('')
    void Promise.all([
      supabase().rpc('can_view', { owner: id }),
      supabase().rpc('can_view_goals', { owner: id }),
      supabase().from('entries').select('data').eq('user_id', id).eq('date', date),
      supabase().from('shared_goals').select('data').eq('user_id', id).maybeSingle(),
    ]).then(([access, goalAccess, entries, goals]) => {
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
      })
    })
    return () => {
      current = false
    }
  }, [id, date])

  const move = (days: number) => setDate(addDays(date, days))
  const day = data?.date === date ? data : undefined

  return (
    <Swipe className="day" onStep={move}>
      <header>
        <button onClick={onBack}>‹ Vrienden</button>
      </header>
      <h1 className="friendname">{username}</h1>
      <div className="datebar">
        <button aria-label="Vorige dag" onClick={() => move(-1)}>
          ‹
        </button>
        <h2>{dateLabel(date)}</h2>
        <button aria-label="Volgende dag" onClick={() => move(1)}>
          ›
        </button>
      </div>

      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {!error && !day && <p className="muted">Laden…</p>}
      {day && !day.shares && <p className="card">{username} deelt het dagboek niet met jou.</p>}
      {day && !day.shares && day.sharesGoals && (
        <>
          <h3>Doelen per dag</h3>
          <div className="card">
            {day.goals.length === 0 && <p className="muted">Nog geen doelen ingesteld.</p>}
            <GoalChips goals={day.goals} />
          </div>
        </>
      )}
      {day?.shares && (
        <div key={date} className="slide">
          <Overview entries={day.entries} totals={dayTotals(day.entries)} goals={day.goals} />
          {(Object.keys(MEALS) as Meal[]).map((meal) => {
            const items = day.entries.filter((e) => e.meal === meal)
            return (
              <section key={meal} className="card meal">
                <div className={`mealhead ${meal}`}>
                  <Icon name={meal} />
                  <h3>
                    {MEALS[meal]}
                    <small>{items.length ? totalText('energy', dayTotals(items).energy) : 'niets gelogd'}</small>
                  </h3>
                </div>
                {items.length > 0 && (
                  <ul className="list">
                    {items.map((entry) => {
                      const energy = entryNutrients(entry).energy
                      return (
                        <li key={entry.id}>
                          <div className="readonly">
                            <span>
                              {entry.name}
                              <small>{quantityText(entry)}</small>
                            </span>
                            <small className="kcal">{energy ? valueText('energy', energy) : 'kcal onbekend'}</small>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </Swipe>
  )
}
