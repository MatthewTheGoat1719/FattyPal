import { useState } from 'react'
import { Skeleton } from './Skeleton'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { FoodName } from './FoodName'
import { Icon } from './Icons'
import { Thumb } from './photos'
import { formatNumber } from '../lib/number'

interface Props {
  products: Product[] | undefined
  bls: Product[] | undefined
  /** Toegevoegd door anderen. */
  shared?: Product[]
  /** Producten die eerder zijn gegeten. */
  used: ReadonlySet<string>
  onAdd: () => void
  onAddRecipe?: () => void
  onOpen: (product: Product) => void
  title?: string
  onBack?: () => void
  onScan: () => void
  /** Snelkeuzes zolang er niet gezocht wordt. */
  shortcuts?: { title: string; items: Product[] }[]
}

export function ProductList({ shared = [], used, products, bls, onAdd, onOpen, title = 'Producten', onBack, onScan, onAddRecipe, shortcuts = [] }: Props) {
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  const theirs = searching ? searchProducts(shared, query, used) : shared
  const found = searching
    ? searchProducts([...(products ?? []), ...(bls ?? [])], query, used)
    : searchProducts(products ?? [], '')

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => (
        <li key={p.id}>
          <button onClick={() => onOpen(p)}>
            <Thumb id={p.id} fallback={p.photo} />
            <span>
              <FoodName name={p.name} used={used.has(p.id)} />
              <small>
                {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], p.sharedBy ? `van ${p.sharedBy}` : SOURCE_LABELS[p.source]].filter(Boolean).join(' · ')}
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
      {onBack && (
        <header>
          <button onClick={onBack}>‹ Terug</button>
        </header>
      )}
      <h1>{title}</h1>
      <div className="searchrow">
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Zoek product"
            placeholder="Zoek in alle producten"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button type="button" className="primary" aria-label="Scan barcode" onClick={onScan}>
          <Icon name="scan" />
        </button>
      </div>
      {!searching && (
        <div className="buttons newbuttons">
          <button onClick={onAdd}>Nieuw product</button>
          {onAddRecipe && <button onClick={onAddRecipe}>Nieuw recept</button>}
        </div>
      )}
      {!query.trim() &&
        shortcuts
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              {list(group.items)}
            </section>
          ))}
      {found.length > 0 && (
        <>
          <h3>{searching ? 'Gevonden' : 'Mijn producten'}</h3>
          {list(searching ? found.slice(0, 60) : found)}
          {searching && found.length > 60 && <p className="muted">{found.length - 60} meer. Typ een extra woord.</p>}
        </>
      )}
      {theirs.length > 0 && (
        <>
          <h3>Toegevoegd door vrienden</h3>
          {list(theirs.slice(0, 100))}
        </>
      )}
      {!searching && products && found.length === 0 && shortcuts.every((g) => g.items.length === 0) && (
        <p className="muted">Je eigen producten en recepten komen hier te staan.</p>
      )}
      {searching && found.length === 0 && theirs.length === 0 && (bls ? <p className="muted">Niets gevonden.</p> : <Skeleton />)}
    </>
  )
}
