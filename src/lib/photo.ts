import { decodeBarcode } from './decode'

/** Leest de barcode van een foto; eerst klein (snel), dan scherper. */
export async function decodePhoto(file: File): Promise<string | undefined> {
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const longest = Math.max(image.width, image.height)
  try {
    for (const size of [1400, 2600, 700]) {
      const scale = Math.min(1, size / longest)
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const code = await decodeBarcode(context.getImageData(0, 0, canvas.width, canvas.height))
      if (code) return code
    }
    return undefined
  } finally {
    image.close()
  }
}
