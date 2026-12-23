import { useDeferredValue, useState } from 'react'
import { Empty } from './Empty'
import { Skeleton } from './Skeleton'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { FoodName } from './FoodName'
import { Icon } from './Icons'
import { Macros } from './Macros'
import { BrandBar, ScreenHead } from './ScreenHead'
import { ShopResults } from './shop'
import { FoodTile, kindStyle } from './photos'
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
  // Typen blijft vlot: zoeken mag een tel achterlopen.
  const wanted = useDeferredValue(query)
  const searching = wanted.trim() !== ''
  const theirs = searching ? searchProducts(shared, wanted, used) : shared
  const found = searching
    ? searchProducts([...(products ?? []), ...(bls ?? [])], wanted, used)
    : searchProducts(products ?? [], '')

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => (
        <li key={p.id} style={kindStyle(p)}>
          <button onClick={() => onOpen(p)}>
            <FoodTile product={p} />
            <span>
              <FoodName name={p.name} used={used.has(p.id)} />
              <small>
                {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], p.sharedBy ? `van ${p.sharedBy}` : SOURCE_LABELS[p.source]].filter(Boolean).join(' · ')}
              </small>
              <Macros values={p.nutrients} />
            </span>
            <small className="per">
              <b>
                {p.nutrients.energy
                  ? `${p.nutrients.energy.complete ? '' : '≥ '}${formatNumber(p.nutrients.energy.amount, 0)}`
                  : '?'}
              </b>
              kcal
              <span>100 {p.basis}</span>
            </small>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      {onBack ? (
        <header>
          <button onClick={onBack}>‹ Terug</button>
        </header>
      ) : (
        <BrandBar />
      )}
      <ScreenHead tone="products" title={title}>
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
            {onAddRecipe && (
              <button className="green" onClick={onAddRecipe}>
                <Icon name="plus" />
                Nieuw recept
              </button>
            )}
            <button className="blue" onClick={onAdd}>
              <Icon name="plus" />
              Nieuw product
            </button>
          </div>
        )}
      </ScreenHead>
      {!query.trim() &&
        shortcuts
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              {list(group.items)}
            </section>
          ))}
      {searching && (bls ? <ShopResults query={wanted} products={products ?? []} used={used} found={found} list={list} /> : <Skeleton kind="foods" rows={5} label="De voedingsdatabase wordt geladen…" />)}
      {!searching && !products && <Skeleton kind="foods" rows={5} />}
      {!searching && found.length > 0 && (
        <>
          <h3>Mijn producten</h3>
          {list(found)}
        </>
      )}
      {theirs.length > 0 && (
        <>
          <h3>Toegevoegd door vrienden</h3>
          {list(theirs.slice(0, 100))}
        </>
      )}
      {!searching && products && found.length === 0 && shortcuts.every((g) => g.items.length === 0) && (
        <Empty title="Nog niets van jezelf">Maak hierboven een product of recept. Daarna staat het hier.</Empty>
      )}
    </>
  )
}
