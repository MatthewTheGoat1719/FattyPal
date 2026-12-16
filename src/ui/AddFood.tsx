import { useDeferredValue, useState } from 'react'
import { Skeleton } from './Skeleton'
import { dateLabel } from '../domain/dates'
import { MEALS, type Meal } from '../domain/log'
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
  const [sentence, setSentence] = useState('')
  const [tab, setTab] = useState<keyof typeof TABS>(props.recent.length ? 'recent' : 'own')
  // Typen blijft vlot: zoeken mag een tel achterlopen.
  const wanted = useDeferredValue(query)
  const searching = wanted.trim() !== ''
  const found = searching ? searchProducts([...(props.products ?? []), ...(props.bls ?? [])], wanted, props.used) : []
  const theirs = searching ? searchProducts(props.shared, wanted, props.used) : []
  const lists = { recent: props.recent, favorites: props.favorites, own: props.products ?? [], friends: props.shared }

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => (
        <li key={p.id}>
          <button onClick={() => props.onOpen(p)}>
            <Thumb id={p.id} fallback={p.photo} />
            <span>
              <FoodName name={p.name} used={props.used.has(p.id)} />
              <small>
                {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], p.sharedBy ? `van ${p.sharedBy}` : SOURCE_LABELS[p.source]]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </span>
            <small className="per">
              <b>
                {p.nutrients.energy
                  ? `${p.nutrients.energy.complete ? '' : '≥ '}${formatNumber(p.nutrients.energy.amount, 0)}`
                  : '?'}
              </b>
              kcal/100 {p.basis}
            </small>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <h2 className="popup-title">Toevoegen · {dateLabel(props.date)}</h2>
      <div className="choices">
        {(Object.keys(MEALS) as Meal[]).map((key) => (
          <button key={key} className={key} aria-pressed={key === props.meal} onClick={() => props.onMeal(key)}>
            <Icon name={key} />
            {MEALS[key]}
          </button>
        ))}
      </div>

      <div className="searchrow">
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Zoek product"
            placeholder="Zoek eten of drinken"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button className="primary" aria-label="Scan barcode" onClick={props.onScan}>
          <Icon name="scan" />
        </button>
      </div>

      {!searching && (
        <form
          className="sentencerow"
          onSubmit={(e) => {
            e.preventDefault()
            if (sentence.trim()) props.onSentence(sentence.trim())
          }}
        >
          <input
            aria-label="Typ of spreek in wat je at"
            placeholder="Of typ/spreek: 2 eieren en 30 g kaas"
            enterKeyHint="go"
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
          />
          <button type="submit" className="primary" disabled={!sentence.trim()}>
            Lees
          </button>
        </form>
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
