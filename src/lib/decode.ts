import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import { isValidBarcode } from '../domain/barcode'

/** Waar het wasm-bestand staat; zonder dit haalt de bibliotheek het van een externe server. */
export function setupDecoder(overrides: Parameters<typeof prepareZXingModule>[0]) {
  prepareZXingModule(overrides)
}

export async function decodeBarcode(image: ImageData | Uint8Array | Blob): Promise<string | undefined> {
  const results = await readBarcodes(image, {
    formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
    tryHarder: true,
    maxNumberOfSymbols: 1,
  })
  return results.map((r) => r.text).find(isValidBarcode)
}
