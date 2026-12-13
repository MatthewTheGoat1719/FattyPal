import { useEffect, useRef, useState, type PointerEvent, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { clampCrop, cropSide, dragCrop, MAX_ZOOM, startCrop, type Crop, type Size } from '../domain/crop'

export interface Output {
  /** Grootste zijde van het resultaat in pixels. */
  side: number
  /** Langste data-URL die nog mag. */
  maxLength: number
}

/** Profielfoto's staan in de database, productfoto's gaan mee met gedeelde producten. */
export const PROFILE_PHOTO: Output = { side: 320, maxLength: 140_000 }
export const PRODUCT_PHOTO: Output = { side: 240, maxLength: 16_000 }

interface Props {
  file: File
  output: Output
  round?: boolean
  onDone: (photo: string) => void
  onCancel: () => void
  onError: () => void
}

function render(image: HTMLImageElement, size: Size, crop: Crop, output: Output): string {
  const side = cropSide(size, crop.zoom)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(output.side, Math.round(side))
  const context = canvas.getContext('2d')!
  // Doorzichtige delen (PNG) worden in een JPEG anders zwart.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, crop.x - side / 2, crop.y - side / 2, side, side, 0, 0, canvas.width, canvas.height)
  let quality = 0.85
  let photo = canvas.toDataURL('image/jpeg', quality)
  while (photo.length > output.maxLength && quality > 0.25) {
    quality -= 0.1
    photo = canvas.toDataURL('image/jpeg', quality)
  }
  return photo
}

const stop = (e: SyntheticEvent) => e.stopPropagation()

/** Foto verschuiven en inzoomen voordat hij wordt opgeslagen. */
export function CropDialog({ file, output, round, onDone, onCancel, onError }: Props) {
  const [url, setUrl] = useState<string>()
  const [size, setSize] = useState<Size>()
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 })
  const image = useRef<HTMLImageElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())

  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])

  function move(e: PointerEvent<HTMLDivElement>) {
    const last = fingers.current.get(e.pointerId)
    if (!last || !size) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    fingers.current.set(e.pointerId, now)
    const view = e.currentTarget.clientWidth
    if (!other) {
      setCrop((c) => dragCrop(size, c, now.x - last.x, now.y - last.y, view))
      return
    }
    // Twee vingers: knijpen is zoomen.
    const before = Math.hypot(last.x - other.x, last.y - other.y)
    const after = Math.hypot(now.x - other.x, now.y - other.y)
    if (before > 0) setCrop((c) => clampCrop(size, { ...c, zoom: c.zoom * (after / before) }))
  }

  const lift = (e: PointerEvent) => fingers.current.delete(e.pointerId)
  const side = size && cropSide(size, crop.zoom)

  return createPortal(
    // De aanrakingen horen hier: niets erachter mag meeschuiven of dichtgaan.
    <div className="cropper" role="dialog" aria-modal="true" aria-label="Foto bijsnijden" onClick={stop} onTouchStart={stop} onTouchMove={stop} onTouchEnd={stop}>
      <p>Schuif de foto en zoom met twee vingers of met de balk.</p>
      <div
        className={round ? 'cropview circle' : 'cropview'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        {url && (
          <img
            ref={image}
            src={url}
            alt=""
            draggable={false}
            onError={onError}
            onLoad={(e) => {
              const next = { width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight }
              if (!next.width || !next.height) return onError()
              setSize(next)
              setCrop(startCrop(next))
            }}
            style={
              size && side
                ? {
                    width: `${(size.width / side) * 100}%`,
                    height: `${(size.height / side) * 100}%`,
                    left: `${50 - (crop.x / side) * 100}%`,
                    top: `${50 - (crop.y / side) * 100}%`,
                  }
                : { visibility: 'hidden' }
            }
          />
        )}
      </div>
      <input
        type="range"
        aria-label="Inzoomen"
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={crop.zoom}
        onChange={(e) => size && setCrop((c) => clampCrop(size, { ...c, zoom: Number(e.target.value) }))}
      />
      <div className="buttons">
        <button type="button" onClick={onCancel}>
          Annuleer
        </button>
        <button type="button" className="primary" disabled={!size} onClick={() => size && onDone(render(image.current!, size, crop, output))}>
          Gebruik deze foto
        </button>
      </div>
    </div>,
    document.body,
  )
}
