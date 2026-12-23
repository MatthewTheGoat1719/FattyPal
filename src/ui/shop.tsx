import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '../domain/product'
import { SHOPS, type Shop, type ShopKey } from '../domain/shop'
import { Empty } from './Empty'
import { Skeleton } from './Skeleton'

/** Winkelproducten uit Open Food Facts; undefined zolang ze nog laden, null als dat niet lukte. */
export const ShopContext = createContext<Shop | null | undefined>(undefined)

/** Zo veel basisproducten blijven staan als er ook winkelproducten zijn. */
const FEW = 5

/** Zoekresultaten: eerst basis en eigen producten, dan uit de winkel, met een keuze per winkel. */
export function ShopResults({
  query,
  products,
  used,
  found,
  list,
}: {
  query: string
  /** Al bewaarde producten staan bij de andere resultaten. */
  products: Product[]
  used: ReadonlySet<string>
  /** Gevonden in BLS en eigen producten. */
  found: Product[]
  list: (items: Product[]) => ReactNode
}) {
  const shop = useContext(ShopContext)
  const [filter, setFilter] = useState<ShopKey>()
  const [all, setAll] = useState('')
  const inShop = useMemo(
    () => shop?.search(query, filter, new Set(products.map((p) => p.id)), used) ?? [],
    [shop, query, filter, products, used],
  )
  const waiting = shop === undefined
  // Ook tijdens het laden maar een paar, anders springt de lijst straks weg.
  const few = (waiting || inShop.length > 0) && all !== query

  return (
    <>
      <div className="shopfilter" role="group" aria-label="Winkel">
        {([undefined, ...Object.keys(SHOPS)] as (ShopKey | undefined)[]).map((key) => (
          <button type="button" key={key ?? 'alles'} className={key ?? 'alles'} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {key ? SHOPS[key] : 'Alles'}
          </button>
        ))}
      </div>
      {!filter && found.length > 0 && (
        <>
          {(waiting || inShop.length > 0) && <h3>Basis en eigen</h3>}
          {list(found.slice(0, few ? FEW : 60))}
          {few && found.length > FEW && (
            <button type="button" className="link more" onClick={() => setAll(query)}>
              Toon alle {found.length}
            </button>
          )}
          {!few && found.length > 60 && <p className="muted">{found.length - 60} meer. Typ een extra woord.</p>}
        </>
      )}
      {inShop.length > 0 && (
        <>
          <h3>{filter ? SHOPS[filter] : 'Uit de winkel'}</h3>
          {list(inShop)}
          {inShop.length === 60 && <p className="muted">Er zijn er meer. Typ een extra woord of merk.</p>}
        </>
      )}
      {waiting && (
        <>
          <h3>{filter ? SHOPS[filter] : 'Uit de winkel'}</h3>
          <Skeleton kind="foods" rows={3} label="Winkelproducten laden…" net />
        </>
      )}
      {shop && !inShop.length && (filter || !found.length) && (
        <Empty title="Niets gevonden">Scan de barcode of voeg het product toe.</Empty>
      )}
      {shop === null && (
        <Empty title="Geen winkelproducten">De lijst kon niet worden geladen. Open de app opnieuw met internet; basis en eigen producten werken wel.</Empty>
      )}
    </>
  )
}
