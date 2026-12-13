import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { beforeAll, describe, expect, it } from 'vitest'
import { prepareZXingModule as prepareWriter, writeBarcode } from 'zxing-wasm/writer'
import { decodeBarcode, setupDecoder } from './decode'

const wasm = (path: string) => ({
  overrides: { wasmBinary: new Uint8Array(readFileSync(createRequire(import.meta.url).resolve(path))).buffer },
})

beforeAll(() => {
  setupDecoder(wasm('zxing-wasm/reader/zxing_reader.wasm'))
  prepareWriter(wasm('zxing-wasm/writer/zxing_writer.wasm'))
})

describe('decodeBarcode', () => {
  it('leest een EAN-13-afbeelding', async () => {
    const { image } = await writeBarcode('3017620422003', { format: 'EAN13', scale: 3 })
    expect(await decodeBarcode(image!)).toBe('3017620422003')
  })
})
