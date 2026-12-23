import { useState, type ReactNode } from 'react'
import { dayTotals, MEALS, type LogEntry, type Meal } from '../domain/log'
import { Icon } from './Icons'
import { Macros } from './Macros'
import { totalText } from './NutrientRow'

/** Eén maaltijd: dicht zie je het totaal, open ook de producten. Elke maaltijd klapt los open. */
export function MealCard({ meal, items, action, children }: { meal: Meal; items: LogEntry[]; action?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const totals = dayTotals(items)
  return (
    <section className={open ? 'card meal open' : 'card meal'}>
      <div className={`mealhead ${meal}`}>
        <Icon name={meal} />
        <button className="mealtoggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="mealname">
            <b>{MEALS[meal]}</b>
            <i className="chevron" aria-hidden="true" />
          </span>
          <span className="mealsum">
            <b>{totalText('energy', totals.energy)}</b>
            {/* In een totaal telt onbekend niet mee en wordt het niet gemarkeerd (versie 1.4). */}
            <Macros
              values={{
                carbs: { amount: totals.carbs.amount, complete: true },
                protein: { amount: totals.protein.amount, complete: true },
                fat: { amount: totals.fat.amount, complete: true },
              }}
            />
          </span>
        </button>
        {action}
      </div>
      {open && <div className="mealbody">{children}</div>}
    </section>
  )
}
