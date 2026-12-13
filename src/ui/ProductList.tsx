import { useState } from 'react'
import { searchProducts } from '../db'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { formatNumber } from '../lib/number'

interface Props {
  products: Product[] | undefined
  onAdd: () => void
  onOpen: (product: Product) => void
  title?: string
  onBack?: () => void
}

export function ProductList({ products, onAdd, onOpen, title = 'Producten', onBack }: Props) {
  const [query, setQuery] = useState('')
  const found = products && searchProducts(products, query)

  return (
    <>
      {onBack && (
        <header>
          <button onClick={onBack}>‹ Terug</button>
        </header>
      )}
      <h1>{title}</h1>
      <button className="primary" onClick={onAdd}>
        + Nieuw product
      </button>
      <input
        type="search"
        aria-label="Zoek in je producten"
        placeholder="Zoek in je producten"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {found && found.length === 0 && (
        <p className="muted">
          {products.length === 0 ? 'Nog geen producten. Typ het eerste etiket over.' : 'Niets gevonden.'}
        </p>
      )}
      {found && found.length > 0 && (
        <ul className="card list">
          {found.map((p) => (
            <li key={p.id}>
              <button onClick={() => onOpen(p)}>
                <span>
                  {p.name}
                  <small>
                    {[p.brand, p.state !== 'na' && STATE_LABELS[p.state], SOURCE_LABELS[p.source]]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
                <small>
                  {p.nutrients.energy
                    ? `${formatNumber(p.nutrients.energy.amount, 0)} kcal per 100 ${p.basis}`
                    : 'kcal onbekend'}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!onBack && <p className="muted">Versie {__APP_VERSION__}</p>}
    </>
  )
}
