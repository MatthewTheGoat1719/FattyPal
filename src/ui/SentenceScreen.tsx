import { useState } from 'react'
import { nutrientsFor, portionsToBaseAmount } from '../domain/calc'
import { dateLabel } from '../domain/dates'
import { baseAmountFor, MEALS, snapshotOf, type LogEntry, type Meal } from '../domain/log'
import { SOURCE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { matchProduct, parseSentence, splitWith, type SentenceItem } from '../domain/sentence'
import { variants } from '../domain/words'
import { valueText } from '../lib/amount'
import { formatNumber, parseNumber } from '../lib/number'
import { ScreenHead } from './ScreenHead'

export interface Learned {
  phrases: { word: string; productId: string }[]
  weights: { id: string; grams: number }[]
}

interface Props {
  text: string
  target: { date: string; meal: Meal }
  products: Product[]
  used: ReadonlySet<string>
  /** Eerder gekozen producten per woord, en eerder gewogen stuks. */
  phrases: ReadonlyMap<string, string>
  weights: ReadonlyMap<string, number>
  onSave: (entries: LogEntry[], learned: Learned) => void
  onBack: () => void
}

interface Row {
  item: SentenceItem
  product?: Product
  suggestions: Product[]
  /** Ingevuld getal: gram of ml, per stuk of in totaal. */
  typed: string
  search: string
}

/** Wat er nog ontbreekt en wat eruit komt voor één onderdeel. */
function resolve(row: Row, weights: ReadonlyMap<string, number>) {
  const { item, product } = row
  if (!product) return {}
  const food = snapshotOf(product)
  const typed = parseNumber(row.typed)
  const given = typed !== undefined && typed > 0 ? typed : undefined
  const { quantity, unit } = item

  if (quantity !== undefined && unit !== undefined && unit !== 'g' && unit !== 'ml') {
    // Stuks of porties: het gewicht van één komt van het product of van je weegschaal.
    const portion = food.portions.find((p) => [unit, `1 ${unit}`].includes(p.name.toLowerCase()))
    const remembered = weights.get(`${product.id}|${unit}`)
    const one = portion?.amount ?? remembered ?? given
    const ask = portion || remembered !== undefined ? undefined : `Hoeveel ${food.basis} is 1 ${unit}?`
    if (one === undefined) return { ask }
    const name = portion?.name ?? unit
    const amount = portionsToBaseAmount(quantity, one)
    const portions = portion ? food.portions : [...food.portions.filter((p) => p.name !== name), { name, amount: one }]
    return {
      ask,
      each: one,
      weight: ask ? { id: `${product.id}|${unit}`, grams: one } : undefined,
      log: { ...food, portions, quantity, unit: name, amount },
    }
  }

  const direct = quantity !== undefined && unit !== undefined ? baseAmountFor(food, quantity, unit) : undefined
  if (direct !== undefined) return { log: { ...food, quantity: quantity!, unit: unit!, amount: direct } }
  const ask = `Hoeveel ${food.basis}?`
  return given === undefined ? { ask } : { ask, log: { ...food, quantity: given, unit: food.basis, amount: given } }
}

/** Controleren wat er uit je zin is gehaald; pas na bevestigen wordt het gelogd. */
export function SentenceScreen(props: Props) {
  const [parsed] = useState(() => parseSentence(props.text))
  const [meal, setMeal] = useState<Meal>(parsed.meal ?? props.target.meal)
  const [rows, setRows] = useState<Row[]>(() =>
    parsed.items.flatMap((item) => splitWith(item, props.products, props.phrases, props.used)).map((item) => ({
      item,
      ...matchProduct(item.name, props.products, props.phrases, props.used),
      typed: '',
      search: '',
    })),
  )
  const change = (index: number, next: Partial<Row>) =>
    setRows((all) => all.map((row, i) => (i === index ? { ...row, ...next } : row)))

  const results = rows.map((row) => resolve(row, props.weights))
  const ready = rows.length > 0 && results.every((r) => r.log)

  function save() {
    if (!ready) return
    const start = Date.now()
    const entries = results.map((r, i) => ({
      ...r.log!,
      id: crypto.randomUUID(),
      date: props.target.date,
      meal,
      createdAt: new Date(start + i).toISOString(),
    }))
    props.onSave(entries, {
      phrases: rows.flatMap((row) => variants(row.item.name).map((word) => ({ word, productId: row.product!.id }))),
      weights: results.flatMap((r) => (r.weight ? [r.weight] : [])),
    })
  }

  return (
    <>
      <div className="amount-top">
        <button type="button" className="link" onClick={props.onBack}>
          ‹ Terug
        </button>
      </div>
      <ScreenHead tone="today" title="Klopt dit?">
        <p>
          "{props.text}" · {dateLabel(props.target.date)}
        </p>
      </ScreenHead>
      {rows.length === 0 && <p className="card">Ik haal hier niets uit. Probeer bijvoorbeeld "2 eieren en 30 g kaas".</p>}

      {rows.map((row, index) => {
        const result = results[index]
        const found = row.search.trim() ? searchProducts(props.products, row.search, props.used).slice(0, 6) : row.suggestions
        const energy = result.log && nutrientsFor(result.log.per100, result.log.amount).energy
        const { quantity, unit } = row.item
        return (
          <section key={index} className="card sentenceitem">
            <div className="sentencehead">
              <strong>
                {quantity !== undefined && `${formatNumber(quantity, 2)} ${unit === 'stuk' ? '×' : unit} `}
                {row.item.name}
              </strong>
              <button type="button" className="link" onClick={() => setRows(rows.filter((_, i) => i !== index))}>
                Weg
              </button>
            </div>

            {row.product ? (
              <div className="sentencehead">
                <span>
                  {row.product.name}
                  <small>{[row.product.brand, SOURCE_LABELS[row.product.source]].filter(Boolean).join(' · ')}</small>
                </span>
                <button type="button" className="link" onClick={() => change(index, { product: undefined, typed: '' })}>
                  Ander product
                </button>
              </div>
            ) : (
              <>
                <small>Welk product bedoel je?</small>
                <input
                  type="search"
                  aria-label={`Zoek product voor ${row.item.name}`}
                  placeholder="Zoek zelf"
                  value={row.search}
                  onChange={(e) => change(index, { search: e.target.value })}
                />
                <ul className="list">
                  {found.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => change(index, { product: p, search: '' })}>
                        <span>
                          {p.name}
                          <small>{[p.brand, SOURCE_LABELS[p.source]].filter(Boolean).join(' · ')}</small>
                        </span>
                        <small className="kcal">
                          {p.nutrients.energy ? `${formatNumber(p.nutrients.energy.amount, 0)} kcal/100 ${p.basis}` : '?'}
                        </small>
                      </button>
                    </li>
                  ))}
                </ul>
                {found.length === 0 && <small>Niets gevonden. Zoek op een ander woord.</small>}
              </>
            )}

            {result.ask && (
              <label>
                {result.ask}
                <input inputMode="decimal" value={row.typed} onChange={(e) => change(index, { typed: e.target.value })} />
              </label>
            )}
            {result.log && (
              <small>
                {result.each !== undefined && `${formatNumber(result.log.quantity, 2)} × ${formatNumber(result.each, 2)} = `}
                {formatNumber(result.log.amount, 2)} {result.log.basis} ·{' '}
                {energy ? valueText('energy', energy) : 'kcal onbekend'}
              </small>
            )}
          </section>
        )
      })}

      {rows.length > 0 && (
        <>
          <div className="pills meals">
            {Object.entries(MEALS).map(([value, label]) => (
              <button type="button" key={value} aria-pressed={meal === value} onClick={() => setMeal(value as Meal)}>
                {label}
              </button>
            ))}
          </div>
          {!ready && (
            <p className="muted center" role="status">
              Nog invullen bij: {rows.filter((_, i) => !results[i].log).map((row) => row.item.name).join(', ')}
            </p>
          )}
          <div className="savebar">
            <button type="button" className="primary big" disabled={!ready} onClick={save}>
              Voeg {rows.length} toe aan {MEALS[meal].toLowerCase()}
            </button>
          </div>
        </>
      )}
    </>
  )
}
