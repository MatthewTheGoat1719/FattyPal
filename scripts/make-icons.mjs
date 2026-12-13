// Tekent de app-iconen (witte F op groen). Opnieuw maken: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const GREEN = [31, 122, 77]
const WHITE = [255, 255, 255]
// Rechthoeken van de letter F als fractie van het icoon: [x0, y0, x1, y1]
const F = [[0.33, 0.24, 0.45, 0.76], [0.33, 0.24, 0.69, 0.36], [0.33, 0.45, 0.62, 0.56]]

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inF = F.some(([a, b, c, d]) => x >= a * size && x < c * size && y >= b * size && y < d * size)
      raw.set(inF ? WHITE : GREEN, y * (size * 3 + 1) + 1 + x * 3)
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(size))
}
