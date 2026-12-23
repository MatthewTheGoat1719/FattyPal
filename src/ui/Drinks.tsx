import { useState, type FormEvent } from 'react'
import {
  COFFEES,
  drinkTotals,
  estimateCaffeine,
  isCaffeine,
  isVolume,
  type Drink,
  type DrinkSettings,
} from '../domain/drinks'
import { formatNumber, parseNumber } from '../lib/number'
import { Icon } from './Icons'

interface Props {
  date: string
  drinks: Drink[]
  settings: DrinkSettings
  onAdd: (drink: Drink) => void
  onDelete: (id: string) => void
}

/** Water en koffie van één dag. */
export function Drinks({ date, drinks, settings, onAdd, onDelete }: Props) {
  const [form, setForm] = useState<'water' | 'coffee'>()
  const [ml, setMl] = useState('')
  const [mg, setMg] = useState('')
  const totals = drinkTotals(drinks)

  const add = (kind: Drink['kind'], volume: number, caffeine?: number, name?: string) =>
    onAdd({ id: crypto.randomUUID(), date, createdAt: new Date().toISOString(), kind, ml: volume, caffeine, name })

  const toggle = (next: 'water' | 'coffee') => {
    setForm(form === next ? undefined : next)
    setMl('')
    setMg('')
  }

  const volume = parseNumber(ml)
  const given = parseNumber(mg)
  const estimate = volume === undefined ? undefined : estimateCaffeine(volume)
  const caffeine = mg.trim() === '' ? estimate : given
  const valid =
    volume !== undefined && isVolume(volume) && (form === 'water' || (caffeine !== undefined && isCaffeine(caffeine)))

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    add(form!, volume, form === 'coffee' ? caffeine : undefined)
    setForm(undefined)
  }

  const own = (kind: 'water' | 'coffee') =>
    form === kind && (
      <form className="own" onSubmit={submit}>
        <label>
          ml
          <input inputMode="decimal" autoFocus value={ml} onChange={(e) => setMl(e.target.value)} />
        </label>
        {kind === 'coffee' && (
          <label>
            mg cafeïne
            <input
              inputMode="decimal"
              placeholder={estimate === undefined ? 'schatting' : `± ${formatNumber(Math.round(estimate))}`}
              value={mg}
              onChange={(e) => setMg(e.target.value)}
            />
          </label>
        )}
        <button type="submit" className="primary" disabled={!valid}>
          Voeg toe
        </button>
      </form>
    )

  return (
    <section className="card drinks">
      <div className="drinkhead">
        <h3>Water</h3>
        <span>
          <b>{formatNumber(totals.water)} ml</b>
          {settings.goal !== undefined && <small> van {formatNumber(settings.goal)} ml</small>}
        </span>
      </div>
      {settings.goal !== undefined && (
        <span className="waterbar">
          <i style={{ width: `${Math.min(100, (totals.water / settings.goal) * 100)}%` }} />
        </span>
      )}
      <div className="drinkbuttons water">
        <button type="button" className="pour" onClick={() => add('water', settings.glass)}>
          <Icon name="glass" />
          Glas {formatNumber(settings.glass)} ml
          <Icon name="plus" />
        </button>
        <button type="button" aria-expanded={form === 'water'} onClick={() => toggle('water')}>
          Anders
        </button>
      </div>
      {own('water')}

      <div className="drinkhead">
        <h3>Koffie</h3>
        <span>
          <b>{totals.cups} ×</b>
          {totals.cups > 0 && <small> ± {formatNumber(Math.round(totals.caffeine))} mg cafeïne (schatting)</small>}
        </span>
      </div>
      <div className="drinkbuttons coffee">
        {COFFEES.map((c) => (
          <button type="button" key={c.name} className="pour" onClick={() => add('coffee', c.ml, c.caffeine, c.name)}>
            {c.name}
            <Icon name="plus" />
          </button>
        ))}
        <button type="button" aria-expanded={form === 'coffee'} onClick={() => toggle('coffee')}>
          Anders
        </button>
      </div>
      {own('coffee')}

      {drinks.length > 0 && (
        <details>
          <summary>Wat ik dronk ({drinks.length})</summary>
          <ul className="list">
            {drinks.map((d) => (
              <li key={d.id} className="drinkrow">
                <span>
                  {d.kind === 'water' ? 'Water' : (d.name ?? 'Koffie')}
                  <small>
                    {formatNumber(d.ml)} ml
                    {d.caffeine !== undefined && ` · ± ${formatNumber(Math.round(d.caffeine))} mg cafeïne`}
                  </small>
                </span>
                <button type="button" className="link" onClick={() => onDelete(d.id)}>
                  Verwijder
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
