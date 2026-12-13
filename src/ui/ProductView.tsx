import { NEVO_REFERENCE } from '../domain/nevo'
import { OFF_REFERENCE } from '../domain/off'
import { MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { valueText } from '../lib/amount'

interface Props {
  product: Product
  onBack: () => void
  onCopy: () => void
  favorite: boolean
  onFavorite: (id: string, favorite: boolean) => void
  onDelete: (id: string) => void
}

/** Alleen-lezen: aanpassen gaat via een eigen kopie. */
export function ProductView({ product, onBack, onCopy, onDelete, favorite, onFavorite }: Props) {
  const row = (key: NutrientKey) => {
    const value = product.nutrients[key]
    return (
      <div key={key} className="line">
        <span>{NUTRIENTS[key].label}</span>
        <span>
          {valueText(key, value)}
          {product.traces?.includes(key) && ' (sporen)'}
        </span>
      </div>
    )
  }

  return (
    <>
      <header>
        <button onClick={onBack}>‹ Terug</button>
      </header>
      <h2>{product.name}</h2>
      <p className="muted">
        {[
          product.brand,
          product.state !== 'na' && STATE_LABELS[product.state],
          product.sharedBy ? `Toegevoegd door ${product.sharedBy}` : `Bron: ${SOURCE_LABELS[product.source]}`,
          product.source === 'off' && product.sourceVersion,
          product.barcode,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <button aria-pressed={favorite} onClick={() => onFavorite(product.id, !favorite)}>
        {favorite ? '★ Favoriet' : '☆ Maak favoriet'}
      </button>
      {product.note && <p className="warnings">{product.note}</p>}
      <h3>Per 100 {product.basis}</h3>
      <div className="card">{MAIN_KEYS.map(row)}</div>
      <details>
        <summary>Meer voedingsstoffen</summary>
        <div className="card">{OTHER_KEYS.map(row)}</div>
      </details>
      <button className="primary" onClick={onCopy}>
        {product.sharedBy ? 'Kopieer naar mijn producten' : 'Maak eigen kopie om aan te passen'}
      </button>
      {product.sharedBy ? null : product.source === 'nevo' ? (
        <p className="muted">Zout is berekend uit natrium (× 2,5). {NEVO_REFERENCE}</p>
      ) : (
        <>
          <p className="muted">Vrijwilligers vullen Open Food Facts in: vergelijk met het etiket. {OFF_REFERENCE}</p>
          <button className="danger" onClick={() => onDelete(product.id)}>
            Verwijder uit mijn producten
          </button>
        </>
      )}
    </>
  )
}
