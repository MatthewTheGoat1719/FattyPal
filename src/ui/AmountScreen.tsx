import { useLayoutEffect, useRef, useState } from 'react'
import { nutrientsFor } from '../domain/calc'
import { dateLabel } from '../domain/dates'
import { baseAmountFor, MEALS, snapshotOf, unitsFor, type LogEntry, type Meal } from '../domain/log'
import { isSub, MAIN_KEYS, NUTRIENTS } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { valueText } from '../lib/amount'
import { formatNumber, parseNumber } from '../lib/number'
import { Glide } from './Glide'
import { Heart } from './Heart'
import { HoldButton } from './HoldButton'
import { FoodTile, kindStyle, Thumb, usePhotos } from './photos'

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
  /** Kcal van die dag zonder deze regel, en je doel; alleen met een doel. */
  budget?: { eaten: number; goal: number }
}

export function AmountScreen({ target, product, entry, onSave, onDelete, onCancel, onCorrect, previous, favorite, onFavorite, budget }: Props) {
  const [food] = useState(() => entry ?? snapshotOf(product!))
  const units = unitsFor(food)
  // Altijd in gram of ml beginnen; een portie kies je zelf. Alleen een bestaande regel houdt zijn eenheid.
  // De vorige portie staat al ingevuld, omgerekend naar g of ml.
  const start = entry ?? (previous && previous.basis === food.basis ? { quantity: previous.amount, unit: food.basis } : undefined)
  const [unit, setUnit] = useState<string>(start?.unit ?? food.basis)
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

  // Genoeg om de kleur en het plaatje van het soort eten te kiezen, ook bij een oude logregel.
  const like = product ?? ({ id: food.productId, name: food.name, source: food.source } as Product)
  const hasPhoto = Boolean(usePhotos().get(food.productId) ?? product?.photo)
  const quantity = parseNumber(text)
  const amount = quantity ? baseAmountFor(food, quantity, unit) : undefined
  // Zonder hoeveelheid zie je de waarden per 100 g of ml.
  const values = nutrientsFor(food.per100, amount ?? 100)
  const extra = amount === undefined ? undefined : nutrientsFor(food.per100, amount).energy?.amount
  const left = budget && extra !== undefined ? budget.goal - budget.eaten - extra : undefined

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
          <Heart on={favorite} />
        </button>
      </div>
      <div className="card screenhead food amount" style={kindStyle(like)}>
        <Thumb id={food.productId} fallback={product?.photo} big />
        <h2 className="popup-title">
          {!hasPhoto && <FoodTile product={like} />}
          <span>{food.name}</span>
        </h2>
        <p>
          {[
            food.brand,
            product && product.state !== 'na' && STATE_LABELS[product.state],
            product?.sharedBy ? `Toegevoegd door ${product.sharedBy}` : `Bron: ${SOURCE_LABELS[food.source]}`,
            dateLabel(target.date),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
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

      <Glide className="pills meals">
        {Object.entries(MEALS).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={meal === value} onClick={() => setMeal(value as Meal)}>
            {label}
          </button>
        ))}
      </Glide>

      {budget && left !== undefined && extra !== undefined && (
        <div className="card budget">
          <div className="line">
            <b>{formatNumber(extra, 0)} kcal</b>
            <span>{left >= 0 ? `je houdt ${formatNumber(left, 0)} over` : `${formatNumber(-left, 0)} boven je doel`}</span>
          </div>
          <span className="budgetbar">
            <i style={{ width: `${Math.min(100, (budget.eaten / budget.goal) * 100)}%` }} />
            <i className="extra" style={{ width: `${Math.min(100, (extra / budget.goal) * 100)}%` }} />
          </span>
        </div>
      )}

      <div className="card">
        {amount === undefined && <small className="muted">Per 100 {food.basis}</small>}
        {MAIN_KEYS.map((key) => (
          <div key={key} className={key === 'energy' ? 'line energyline' : isSub(key) ? 'line sub' : `line ${key}`}>
            <span>{NUTRIENTS[key].label}</span>
            <span>
              {valueText(key, values[key])}
              {product?.traces?.includes(key) && ' (sporen)'}
            </span>
          </div>
        ))}
      </div>

      {product?.note && <p className="warnings">{product.note}</p>}
      {product && (product.source !== 'own' || (product.sharedBy && !product.recipe)) && (
        <button type="button" className="wide" onClick={() => onCorrect(product)}>
          Klopt iets niet? Aanpassen
        </button>
      )}

      {entry && (
        <HoldButton question={`"${entry.name}" uit deze dag verwijderen?`} onConfirm={() => onDelete(entry.id)}>
          Verwijder uit dagboek
        </HoldButton>
      )}
    </form>
  )
}
