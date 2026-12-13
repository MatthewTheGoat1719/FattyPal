/** Uitsnede van een foto: hoever ingezoomd en welk punt van de foto in het midden staat. */
export interface Crop {
  zoom: number
  /** Middelpunt in pixels van de foto. */
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export const MAX_ZOOM = 6

/** Zijde van het vierkant dat uit de foto komt. */
export const cropSide = (image: Size, zoom: number) => Math.min(image.width, image.height) / zoom

/** Houdt de zoom binnen de grenzen en het vierkant binnen de foto. */
export function clampCrop(image: Size, crop: Crop): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom))
  const half = cropSide(image, zoom) / 2
  return {
    zoom,
    x: Math.min(image.width - half, Math.max(half, crop.x)),
    y: Math.min(image.height - half, Math.max(half, crop.y)),
  }
}

export const startCrop = (image: Size): Crop => ({ zoom: 1, x: image.width / 2, y: image.height / 2 })

/** Verschuiven met de vinger; `view` is de breedte van het venster op het scherm. */
export function dragCrop(image: Size, crop: Crop, dx: number, dy: number, view: number): Crop {
  const scale = cropSide(image, crop.zoom) / view
  return clampCrop(image, { ...crop, x: crop.x - dx * scale, y: crop.y - dy * scale })
}
