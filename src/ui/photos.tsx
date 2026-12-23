import { createContext, useContext, useState, type ChangeEvent, type CSSProperties } from 'react'
import { KINDS, kindOf } from '../domain/kind'
import type { Product } from '../domain/product'
import { CropDialog, PRODUCT_PHOTO } from './CropDialog'

/** Je eigen foto's per product-id. */
export const PhotosContext = createContext<ReadonlyMap<string, string>>(new Map())

export const usePhotos = () => useContext(PhotosContext)

/** Kleine foto bij een product; niets als er geen is. */
export function Thumb({ id, fallback, big }: { id: string; fallback?: string; big?: boolean }) {
  const photo = usePhotos().get(id) ?? fallback
  return photo ? <img className={big ? 'thumb bigthumb' : 'thumb'} src={photo} alt="" /> : null
}

/** De kleur van het soort eten, voor de rij en het vakje. */
export const kindStyle = (product: Product) => ({ '--kind': KINDS[kindOf(product)].color }) as CSSProperties

/** De foto van een product, of anders een gekleurd vakje met wat voor eten het is. */
export function FoodTile({ product }: { product: Product }) {
  const photo = usePhotos().get(product.id) ?? product.photo
  if (photo) return <img className="thumb" src={photo} alt="" />
  return (
    <span className="foodtile" style={kindStyle(product)} aria-hidden="true">
      {KINDS[kindOf(product)].emoji}
    </span>
  )
}

/** Foto kiezen of maken, bijsnijden en weghalen. */
export function PhotoField({ photo, onChange }: { photo?: string; onChange: (photo: string | undefined) => void }) {
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0]
    // Leegmaken, zodat dezelfde foto nog eens kiezen ook werkt.
    e.target.value = ''
    setError('')
    if (chosen) setFile(chosen)
  }

  return (
    <div className="photofield">
      {photo && <img className="thumb bigthumb" src={photo} alt="" />}
      <div className="buttons">
        <label className="filebutton">
          {photo ? 'Andere foto' : 'Foto toevoegen'}
          <input type="file" accept="image/*" onChange={pick} />
        </label>
        {photo && (
          <button type="button" onClick={() => onChange(undefined)}>
            Verwijder foto
          </button>
        )}
      </div>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {file && (
        <CropDialog
          file={file}
          output={PRODUCT_PHOTO}
          onCancel={() => setFile(undefined)}
          onError={() => {
            setFile(undefined)
            setError('Deze foto kan niet worden gelezen.')
          }}
          onDone={(next) => {
            setFile(undefined)
            onChange(next)
          }}
        />
      )}
    </div>
  )
}
