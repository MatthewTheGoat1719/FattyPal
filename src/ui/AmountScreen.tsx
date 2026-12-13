import { useState } from 'react'
import { nutrientsFor } from '../domain/calc'
import { dateLabel } from '../domain/dates'
import { baseAmountFor, MEALS, snapshotOf, unitsFor, type LogEntry, type Meal } from '../domain/log'
import { OFF_REFERENCE } from '../domain/off'
import { MAIN_KEYS, NUTRIENTS } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { valueText } from '../lib/amount'
import { formatNumber, parseNumber } from '../lib/number'

interface Props {
  target: { date: string; meal: Meal }
  /** Bij een nieuwe regel. */
  product?: Product
  /** Bij het aanpassen van een bestaande regel: de waarden van toen blijven gelden. */
  entry?: LogEntry
  onSave: (entry: LogEntry) => void
  onDelete: (id: string) => void
  onCancel: () => void
  /** De vorige keer, om direct te kunnen herhalen. */
  previous?: LogEntry
  favorite: boolean
  onFavorite: (id: string, favorite: boolean) => void
  /** Waarden kloppen niet: eerst een eigen kopie aanpassen. */
  onCorrect: (product: Product) => void
}

export function AmountScreen({ target, product, entry, onSave, onDelete, onCancel, onCorrect, previous, favorite, onFavorite }: Props) {
  const [food] = useState(() => entry ?? snapshotOf(product!))
  const units = unitsFor(food)
  const start = entry ?? (previous && units.includes(previous.unit) ? previous : undefined)
  const [unit, setUnit] = useState(start?.unit ?? units[0])
  const isUnit = unit === 'g' || unit === 'ml'
  const [text, setText] = useState(() => (start ? String(start.quantity).replace('.', ',') : isUnit ? '' : '1'))
  const [meal, setMeal] = useState(target.meal)

  const quantity = parseNumber(text)
  const amount = quantity ? baseAmountFor(food, quantity, unit) : undefined
  const values = amount === undefined ? undefined : nutrientsFor(food.per100, amount)

  function submit() {
    if (!quantity || amount === undefined) return
    onSave({
      ...food,
      id: entry?.id ?? crypto.randomUUID(),
      createdAt: entry?.createdAt ?? new Date().toISOString(),
      date: target.date,
      meal,
      quantity,
      unit,
      amount,
    })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <header>
        <button type="button" onClick={onCancel}>
          Annuleer
        </button>
        <button type="submit" className="primary" disabled={amount === undefined}>
          Bewaar
        </button>
      </header>
      <h2>{food.name}</h2>
      <p className="muted">
        {[
          food.brand,
          product && product.state !== 'na' && STATE_LABELS[product.state],
          `Bron: ${SOURCE_LABELS[food.source]}`,
          dateLabel(target.date),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <button type="button" aria-pressed={favorite} onClick={() => onFavorite(food.productId, !favorite)}>
        {favorite ? '★ Favoriet' : '☆ Maak favoriet'}
      </button>

      <div className="card">
        <label className="row">
          <span>Hoeveelheid</span>
          <input autoFocus={!start} inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="row">
          <span>Eenheid</span>
          <select
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value)
              setText(e.target.value === 'g' || e.target.value === 'ml' ? '' : '1')
            }}
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="row">
          <span>Maaltijd</span>
          <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {Object.entries(MEALS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {!isUnit && amount !== undefined && (
          <small>
            Dat is {formatNumber(amount, 2)} {food.basis}.
          </small>
        )}
        {text.trim() !== '' && !quantity && <small className="invalid">Vul een getal boven 0 in.</small>}
      </div>

      <h3>Voedingswaarde</h3>
      <div className="card">
        {MAIN_KEYS.map((key) => (
          <div key={key} className="line">
            <span>{NUTRIENTS[key].label}</span>
            <span>
              {!values ? '–' : valueText(key, values[key])}
              {product?.traces?.includes(key) && ' (sporen)'}
            </span>
          </div>
        ))}
      </div>

      {food.source === 'off' && (
        <p className="muted">Vrijwilligers vullen Open Food Facts in: vergelijk met het etiket. {OFF_REFERENCE}</p>
      )}
      {product?.note && <p className="warnings">{product.note}</p>}
      {product && product.source !== 'own' && (
        <button type="button" onClick={() => onCorrect(product)}>
          Klopt iets niet? Aanpassen
        </button>
      )}
      {food.source === 'nevo' && <p className="muted">Zout is berekend uit natrium (× 2,5).</p>}

      {entry && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (confirm(`"${entry.name}" uit deze dag verwijderen?`)) onDelete(entry.id)
          }}
        >
          Verwijder uit dagboek
        </button>
      )}
    </form>
  )
}
