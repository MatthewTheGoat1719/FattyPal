import { useDeferredValue, useState } from 'react'
import { dateLabel } from '../domain/dates'
import { MEALS, type Meal } from '../domain/log'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { formatNumber } from '../lib/number'
import { Icon } from './Icons'

interface Props {
  date: string
  meal: Meal
  onMeal: (meal: Meal) => void
  products: Product[] | undefined
  nevo: Product[] | undefined
  favorites: Product[]
  recent: Product[]
  onOpen: (product: Product) => void
  onScan: () => void
  onNew: () => void
}

const TABS = { recent: 'Recent', favorites: 'Favorieten', own: 'Mijn producten' } as const
const EMPTY = {
  recent: 'Nog niets gegeten. Zoek hierboven of scan een barcode.',
  favorites: 'Nog geen favorieten. Tik bij een product op de ster.',
  own: 'Nog geen eigen producten.',
}

/** Het venster om eten toe te voegen. */
export function AddFood(props: Props) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<keyof typeof TABS>(props.recent.length ? 'recent' : 'own')
  // Typen blijft vlot: zoeken mag een tel achterlopen.
  const wanted = useDeferredValue(query)
  const searching = wanted.trim() !== ''
  const mine = searching && props.products ? searchProducts(props.products, wanted) : []
  const nevo = searching && props.nevo ? searchProducts(props.nevo, wanted) : []
  const lists = { recent: props.recent, favorites: props.favorites, own: props.products ?? [] }

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => (
        <li key={p.id}>
          <button onClick={() => props.onOpen(p)}>
            <span>
              {p.name}
              <small>
                {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], SOURCE_LABELS[p.source]]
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

      {searching ? (
        <>
          {mine.length > 0 && (
            <>
              <h3>Mijn producten</h3>
              {list(mine)}
            </>
          )}
          {nevo.length > 0 && (
            <>
              <h3>NEVO</h3>
              {list(nevo.slice(0, 50))}
              {nevo.length > 50 && <p className="muted">{nevo.length - 50} meer. Typ een extra woord.</p>}
            </>
          )}
          {mine.length === 0 && nevo.length === 0 && (
            <p className="muted">{props.nevo ? 'Niets gevonden.' : 'NEVO is nog niet geladen.'}</p>
          )}
        </>
      ) : (
        <>
          <div className="segments">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => (
              <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
                {TABS[key]}
              </button>
            ))}
          </div>
          {lists[tab].length > 0 ? list(lists[tab]) : <p className="muted">{EMPTY[tab]}</p>}
        </>
      )}

      <button className="link" onClick={props.onNew}>
        + Nieuw product van een etiket
      </button>
    </>
  )
}
