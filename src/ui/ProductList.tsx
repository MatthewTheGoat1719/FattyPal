import { useState } from 'react'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { formatNumber } from '../lib/number'

interface Props {
  products: Product[] | undefined
  nevo: Product[] | undefined
  onAdd: () => void
  onAddRecipe?: () => void
  onOpen: (product: Product) => void
  title?: string
  onBack?: () => void
  onScan: () => void
  /** Snelkeuzes zolang er niet gezocht wordt. */
  shortcuts?: { title: string; items: Product[] }[]
}

export function ProductList({ products, nevo, onAdd, onOpen, title = 'Producten', onBack, onScan, onAddRecipe, shortcuts = [] }: Props) {
  const [query, setQuery] = useState('')
  const found = products && searchProducts(products, query)
  const foundNevo = query.trim() && nevo ? searchProducts(nevo, query) : []

  const list = (items: Product[]) => (
    <ul className="card list">
      {items.map((p) => (
        <li key={p.id}>
          <button onClick={() => onOpen(p)}>
            <span>
              {p.name}
              <small>
                {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], SOURCE_LABELS[p.source]].filter(Boolean).join(' · ')}
              </small>
            </span>
            <small className="kcal">
              {p.nutrients.energy
                ? `${p.nutrients.energy.complete ? '' : '≥ '}${formatNumber(p.nutrients.energy.amount, 0)} kcal per 100 ${p.basis}`
                : 'kcal onbekend'}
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
      <div className="buttons">
        <button className="primary" onClick={onScan}>
          Scan barcode
        </button>
        <button onClick={onAdd}>+ Nieuw product</button>
        {onAddRecipe && <button onClick={onAddRecipe}>+ Nieuw recept</button>}
      </div>
      <input
        type="search"
        aria-label="Zoek product"
        placeholder="Zoek in je producten en NEVO"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!query.trim() &&
        shortcuts
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              {list(group.items)}
            </section>
          ))}
      {found && found.length > 0 && (
        <>
          <h3>Mijn producten</h3>
          {list(found)}
        </>
      )}
      {foundNevo.length > 0 && (
        <>
          <h3>NEVO</h3>
          {list(foundNevo.slice(0, 50))}
          {foundNevo.length > 50 && <p className="muted">{foundNevo.length - 50} meer. Typ een extra woord.</p>}
        </>
      )}
      {!query.trim() && found && found.length === 0 && shortcuts.every((g) => g.items.length === 0) && (
        <p className="muted">Typ om in NEVO te zoeken, of voeg zelf een product toe.</p>
      )}
      {query.trim() && found && found.length === 0 && foundNevo.length === 0 && (
        <p className="muted">{nevo ? 'Niets gevonden.' : 'NEVO is nog niet geladen.'}</p>
      )}
      {!onBack && <p className="muted">Versie {__APP_VERSION__}</p>}
    </>
  )
}
