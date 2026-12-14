import { useLayoutEffect, useRef, useState } from 'react'
import { nutrientsFor } from '../domain/calc'
import { dateLabel } from '../domain/dates'
import { baseAmountFor, MEALS, snapshotOf, unitsFor, type LogEntry, type Meal } from '../domain/log'
import { isSub, MAIN_KEYS, NUTRIENTS } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { valueText } from '../lib/amount'
import { formatNumber, parseNumber } from '../lib/number'
import { Thumb } from './photos'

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
  // Altijd in gram of ml beginnen; een portie kies je zelf. Alleen een bestaande regel houdt zijn eenheid.
  const start = entry ?? (previous && previous.unit === food.basis ? previous : undefined)
  const [unit, setUnit] = useState(start?.unit ?? food.basis)
  const isUnit = unit === 'g' || unit === 'ml'
  const [text, setText] = useState(() => (start ? String(start.quantity).replace('.', ',') : isUnit ? '' : '1'))
  const [meal, setMeal] = useState(target.meal)
  const field = useRef<HTMLInputElement>(null)

  // Bij een nieuwe regel meteen het toetsenbord, met de vorige hoeveelheid
  // geselecteerd zodat typen die vervangt. Aanpassen opent het niet vanzelf.
  useLayoutEffect(() => {
    if (entry) return
    field.current?.focus()
    field.current?.select()
  }, [entry])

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
      <div className="amount-top">
        <button type="button" className="link" onClick={onCancel}>
          ‹ Terug
        </button>
        <button
          type="button"
          className="star"
          aria-pressed={favorite}
          aria-label={favorite ? 'Favoriet verwijderen' : 'Maak favoriet'}
          onClick={() => onFavorite(food.productId, !favorite)}
        >
          {favorite ? '★' : '☆'}
        </button>
      </div>
      <Thumb id={food.productId} fallback={product?.photo} big />
      <h2 className="popup-title">{food.name}</h2>
      <p className="muted center">
        {[
          food.brand,
          product && product.state !== 'na' && STATE_LABELS[product.state],
          product?.sharedBy ? `Toegevoegd door ${product.sharedBy}` : `Bron: ${SOURCE_LABELS[food.source]}`,
          dateLabel(target.date),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <div className="card amount">
        <div className="bignumber">
          <input
            ref={field}
            aria-label="Hoeveelheid"
            inputMode="decimal"
            placeholder="0"
            value={text}
            // Even breed als wat er staat, zodat getal en eenheid samen in het midden staan.
            style={{ width: `${Math.max(text.length, 1) + 0.5}ch` }}
            onChange={(e) => setText(e.target.value)}
          />
          <span>{isUnit ? unit : '×'}</span>
          <button
            type="submit"
            className="quickadd"
            disabled={amount === undefined}
            // Het toetsenbord laten staan, anders verschuift de knop onder je vinger.
            onPointerDown={(e) => e.preventDefault()}
          >
            {entry ? 'Bewaar' : 'Voeg toe'}
          </button>
        </div>
        {units.length > 1 && (
          <div className="pills">
            {units.map((u) => (
              <button
                type="button"
                key={u}
                aria-pressed={u === unit}
                onClick={() => {
                  setUnit(u)
                  setText(u === 'g' || u === 'ml' ? '' : '1')
                }}
              >
                {u}
              </button>
            ))}
          </div>
        )}
        <div className="pills quick">
          {(isUnit ? [50, 100, 150, 200, 250] : [0.5, 1, 2, 3]).map((n) => (
            <button type="button" key={n} onClick={() => setText(String(n).replace('.', ','))}>
              {formatNumber(n)}
            </button>
          ))}
        </div>
        {!isUnit && amount !== undefined && (
          <small>
            Dat is {formatNumber(amount, 2)} {food.basis}.
          </small>
        )}
        {text.trim() !== '' && !quantity && <small className="invalid">Vul een getal boven 0 in.</small>}
      </div>

      <div className="pills meals">
        {Object.entries(MEALS).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={meal === value} onClick={() => setMeal(value as Meal)}>
            {label}
          </button>
        ))}
      </div>

      <div className="card">
        {MAIN_KEYS.map((key) => (
          <div key={key} className={key === 'energy' ? 'line energyline' : isSub(key) ? 'line sub' : 'line'}>
            <span>{NUTRIENTS[key].label}</span>
            <span>
              {!values ? '–' : valueText(key, values[key])}
              {product?.traces?.includes(key) && ' (sporen)'}
            </span>
          </div>
        ))}
      </div>

      <div className="savebar">
        <button type="submit" className="primary big" disabled={amount === undefined}>
          {entry ? 'Bewaar' : `Voeg toe aan ${MEALS[meal].toLowerCase()}`}
        </button>
      </div>

      {product?.note && <p className="warnings">{product.note}</p>}
      {product && (product.source !== 'own' || (product.sharedBy && !product.recipe)) && (
        <button type="button" className="wide" onClick={() => onCorrect(product)}>
          Klopt iets niet? Aanpassen
        </button>
      )}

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
