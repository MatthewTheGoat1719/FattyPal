import { useState } from 'react'
import { today } from '../domain/dates'
import { MEALS, type Meal } from '../domain/log'

interface Props {
  meal: Meal
  onTake: (date: string, meal: Meal) => Promise<void>
}

/** Knop onder een maaltijd van een vriend: kies dag en maaltijd en neem over. */
export function TakeOver({ meal: theirs, onTake }: Props) {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(today)
  const [meal, setMeal] = useState<Meal>(theirs)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')

  async function take() {
    setBusy(true)
    try {
      await onTake(date, meal)
      setOpen(false)
      setResult(`Toegevoegd aan ${MEALS[meal].toLowerCase()}.`)
    } catch {
      setResult('Overnemen is niet gelukt. Er is niets veranderd.')
    }
    setBusy(false)
  }

  return (
    <div className="takeover">
      <button
        type="button"
        className="link"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
          setResult('')
        }}
      >
        Neem over
      </button>
      {result && <small role="status">{result}</small>}
      {open && (
        <>
          <label>
            Dag
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="pills">
            {(Object.keys(MEALS) as Meal[]).map((m) => (
              <button type="button" key={m} aria-pressed={m === meal} onClick={() => setMeal(m)}>
                {MEALS[m]}
              </button>
            ))}
          </div>
          <button type="button" className="primary" disabled={!date || busy} onClick={() => void take()}>
            Zet in mijn dagboek
          </button>
        </>
      )}
    </div>
  )
}
