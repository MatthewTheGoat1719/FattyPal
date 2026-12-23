import { isSub, MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { valueText } from '../lib/amount'
import { Heart } from './Heart'
import { HoldButton } from './HoldButton'
import { FoodTile, kindStyle, PhotoField, Thumb, usePhotos } from './photos'
import { ScreenHead } from './ScreenHead'

interface Props {
  product: Product
  onBack: () => void
  onCopy: () => void
  favorite: boolean
  onFavorite: (id: string, favorite: boolean) => void
  onDelete: (id: string) => void
  onPhoto: (id: string, photo: string | undefined) => void
}

/** Alleen-lezen: aanpassen gaat via een eigen kopie. */
export function ProductView({ product, onBack, onCopy, onDelete, onPhoto, favorite, onFavorite }: Props) {
  const photos = usePhotos()
  const row = (key: NutrientKey) => {
    const value = product.nutrients[key]
    return (
      <div key={key} className={isSub(key) ? 'line sub' : `line ${key}`}>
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
      {product.sharedBy && <Thumb id={product.id} fallback={product.photo} big />}
      <ScreenHead
        tone="food"
        style={kindStyle(product)}
        title={
          <span className="tiletitle">
            {!product.sharedBy && !photos.get(product.id) && <FoodTile product={product} />}
            <span>{product.name}</span>
          </span>
        }
      >
        <p>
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
        <button className="favorite" aria-pressed={favorite} onClick={() => onFavorite(product.id, !favorite)}>
          <Heart on={favorite} />
          {favorite ? 'Favoriet' : 'Maak favoriet'}
        </button>
        {!product.sharedBy && <PhotoField photo={photos.get(product.id)} onChange={(photo) => onPhoto(product.id, photo)} />}
      </ScreenHead>
      {product.note && <p className="warnings">{product.note}</p>}
      <h3>Per 100 {product.basis}</h3>
      <div className="card">{MAIN_KEYS.map(row)}</div>
      <details>
        <summary>Meer voedingsstoffen</summary>
        <div className="card">{OTHER_KEYS.map(row)}</div>
      </details>
      <button className="wide" onClick={onCopy}>
        {product.sharedBy ? 'Kopieer naar mijn producten' : 'Maak eigen kopie om aan te passen'}
      </button>
      {!product.sharedBy && product.source !== 'bls' && (
        <HoldButton question={`"${product.name}" verwijderen?`} onConfirm={() => onDelete(product.id)}>
          Verwijder uit mijn producten
        </HoldButton>
      )}
    </>
  )
}
