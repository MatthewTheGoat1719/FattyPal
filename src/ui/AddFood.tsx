import { useDeferredValue, useState } from 'react'
import { Skeleton } from './Skeleton'
import { dateLabel } from '../domain/dates'
import { entryNutrients, MEALS, type LogEntry, type Meal } from '../domain/log'
import { relog } from '../domain/repeat'
import { looksLikeSentence } from '../domain/sentence'
import { valueText } from '../lib/amount'
import { quantityText } from '../lib/quantity'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { FoodName } from './FoodName'
import { Thumb } from './photos'
import { formatNumber } from '../lib/number'
import { Icon } from './Icons'

interface Props {
  date: string
  meal: Meal
  onMeal: (meal: Meal) => void
  products: Product[] | undefined
  bls: Product[] | undefined
  /** Toegevoegd door anderen. */
  shared: Product[]
  /** Producten die eerder zijn gegeten. */
  used: ReadonlySet<string>
  favorites: Product[]
  recent: Product[]
  onOpen: (product: Product) => void
  onScan: () => void
  onNew: () => void
  onSentence: (text: string) => void
  /** De vorige keer dat je dit at. */
  previous: (id: string) => LogEntry | undefined
  /** Dezelfde portie als vorige keer, zonder tussenscherm. */
  onQuick: (product: Product) => void
}

const TABS = { recent: 'Recent', favorites: 'Favorieten', own: 'Eigen', friends: 'Vrienden' } as const
const EMPTY = {
  recent: 'Nog niets gegeten. Zoek hierboven of scan een barcode.',
  favorites: 'Nog geen favorieten. Tik bij een product op de ster.',
  own: 'Nog geen eigen producten.',
  friends: 'Nog niets van vrienden. Hun eigen producten en recepten verschijnen hier.',
}

/** Het venster om eten toe te voegen. */
export function AddFood(props: Props) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<keyof typeof TABS>(props.recent.length ? 'recent' : 'own')
  // Typen blijft vlot: zoeken mag een tel achterlopen.
  const wanted = useDeferredValue(query)
  const searching = wanted.trim() !== ''
  const found = searching ? searchProducts([...(props.products ?? []), ...(props.bls ?? [])], wanted, props.used) : []
  const theirs = searching ? searchProducts(props.shared, wanted, props.used) : []
  const lists = { recent: props.recent, favorites: props.favorites, own: props.products ?? [], friends: props.shared }

  /** Wat er met de plusknop bij komt, met de waarden van nu. */
  const again = (p: Product) => {
    const last = props.previous(p.id)
    return last && relog(last, p, { id: '', date: props.date, meal: props.meal, createdAt: '' })
  }
  const isSentence = looksLikeSentence(query)

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => {
        const next = again(p)
        const energy = next && entryNutrients(next).energy
        return (
          <li key={p.id} className={next ? 'quickrow' : undefined}>
            <button onClick={() => props.onOpen(p)}>
              <Thumb id={p.id} fallback={p.photo} />
              <span>
                <FoodName name={p.name} used={props.used.has(p.id)} />
                <small>
                  {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], p.sharedBy ? `van ${p.sharedBy}` : SOURCE_LABELS[p.source]]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                {next && (
                  <small className="last">
                    vorige keer {quantityText(next)} · {energy ? valueText('energy', energy) : 'kcal onbekend'}
                  </small>
                )}
              </span>
              {!next && (
                <small className="per">
                  <b>
                    {p.nutrients.energy
                      ? `${p.nutrients.energy.complete ? '' : '≥ '}${formatNumber(p.nutrients.energy.amount, 0)}`
                      : '?'}
                  </b>
                  kcal/100 {p.basis}
                </small>
              )}
            </button>
            {next && (
              <button className="round" aria-label={`${p.name}, ${quantityText(next)} toevoegen`} onClick={() => props.onQuick(p)}>
                <Icon name="plus" />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )

  return (
    <>
      <h2 className="popup-title">Toevoegen · {dateLabel(props.date)}</h2>
      <label className="mealpick">
        Voegt toe aan
        <select value={props.meal} onChange={(e) => props.onMeal(e.target.value as Meal)}>
          {(Object.keys(MEALS) as Meal[]).map((key) => (
            <option key={key} value={key}>
              {MEALS[key]}
            </option>
          ))}
        </select>
      </label>

      <form
        className="searchrow"
        onSubmit={(e) => {
          e.preventDefault()
          if (isSentence) props.onSentence(query.trim())
          else (document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Zoek product of typ wat je at"
            placeholder="Zoek of typ wat je at"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button type="button" className="primary" aria-label="Scan barcode" onClick={props.onScan}>
          <Icon name="scan" />
        </button>
      </form>
      {isSentence && (
        <button type="button" className="wide readsentence" onClick={() => props.onSentence(query.trim())}>
          Lees als zin: “{query.trim()}”
        </button>
      )}

      {searching ? (
        <>
          {theirs.length > 0 && (
            <>
              <h3>Toegevoegd door vrienden</h3>
              {list(theirs.slice(0, 5))}
              {found.length > 0 && <h3>Overig</h3>}
            </>
          )}
          {found.length > 0 && list(found.slice(0, 60))}
          {found.length > 60 && <p className="muted">{found.length - 60} meer. Typ een extra woord.</p>}
          {found.length === 0 && theirs.length === 0 && (props.bls ? <p className="muted">Niets gevonden.</p> : <Skeleton />)}
        </>
      ) : (
        <>
          <div className="segments four">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => (
              <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
                {TABS[key]}
              </button>
            ))}
          </div>
          {lists[tab].length > 0 ? list(lists[tab]) : <p className="muted">{EMPTY[tab]}</p>}
        </>
      )}

      <button className="wide" onClick={props.onNew}>
        + Nieuw product van een etiket
      </button>
    </>
  )
}
