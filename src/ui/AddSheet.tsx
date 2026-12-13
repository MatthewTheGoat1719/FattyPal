import { useState } from 'react'
import { dateLabel } from '../domain/dates'
import { MEALS, type Meal } from '../domain/log'
import { mealForHour } from '../domain/meals'
import { Icon } from './Icons'

interface Props {
  date: string
  onPick: (meal: Meal) => void
  onScan: (meal: Meal) => void
  onClose: () => void
}

export function AddSheet({ date, onPick, onScan, onClose }: Props) {
  const [meal, setMeal] = useState<Meal>(() => mealForHour(new Date().getHours()))

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Eten toevoegen" onClick={(e) => e.stopPropagation()}>
        <h2>Toevoegen · {dateLabel(date)}</h2>
        <div className="choices">
          {(Object.keys(MEALS) as Meal[]).map((key) => (
            <button key={key} className={key} aria-pressed={key === meal} onClick={() => setMeal(key)}>
              <Icon name={key} />
              {MEALS[key]}
            </button>
          ))}
        </div>
        <button className="primary big" onClick={() => onScan(meal)}>
          <Icon name="scan" /> Scan barcode
        </button>
        <button className="big" onClick={() => onPick(meal)}>
          <Icon name="search" /> Zoek of kies uit recent
        </button>
        <button className="link" onClick={onClose}>
          Annuleer
        </button>
      </div>
    </div>
  )
}
