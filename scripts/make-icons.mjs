// Tekent de app-iconen (rood bord met zwart blad op zwart). Opnieuw maken: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const BLACK = [0, 0, 0]
const RED = [229, 37, 42]

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

// Zelfde vorm als in src/ui/Logo.tsx (vlak van 48 bij 48).
const bezier = (a, b, c, d) =>
  Array.from({ length: 24 }, (_, i) => {
    const t = i / 24
    const u = 1 - t
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])
  })
const LEAF = [...bezier([17, 31], [17, 21], [24, 16], [33, 16]), ...bezier([33, 16], [33, 26], [27, 32], [17, 31])]
const VEIN = bezier([17, 31], [21, 26], [25, 23], [29, 21])

function inside(x, y) {
  let hit = false
  for (let i = 0, j = LEAF.length - 1; i < LEAF.length; j = i++) {
    const [ax, ay] = LEAF[i]
    const [bx, by] = LEAF[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}

function colour(x, y) {
  const r = Math.hypot(x - 24, y - 24.5)
  if (r > 18) return BLACK
  if (inside(x, y)) return VEIN.some(([vx, vy]) => Math.hypot(x - vx, y - vy) < 0.9) ? RED : BLACK
  return Math.abs(r - 13.5) < 0.6 ? BLACK : RED
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  const n = 3 // 3x3 monsters per pixel voor gladde randen
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0]
      for (let i = 0; i < n * n; i++) {
        const c = colour(((x + ((i % n) + 0.5) / n) * 48) / size, ((y + (Math.floor(i / n) + 0.5) / n) * 48) / size)
        for (let k = 0; k < 3; k++) sum[k] += c[k]
      }
      raw.set(sum.map((v) => Math.round(v / (n * n))), y * (size * 3 + 1) + 1 + x * 3)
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
