// Leest de export van Open Food Facts rechtstreeks van internet (ruim 1,5 GB) en
// bewaart alleen de Nederlandse regels en de kolommen die FattyPal gebruikt.
// Gebruik: node scripts/winkel-download.mjs <uitvoer.tsv>
import { createWriteStream } from 'node:fs'
import { Readable } from 'node:stream'
import { createGunzip } from 'node:zlib'
import { KEEP } from './winkel-convert.mjs'

const URL = 'https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz'
const target = process.argv[2]
if (!target) throw new Error('Geef het uitvoerbestand op.')

const response = await fetch(URL)
if (!response.ok) throw new Error(`Ophalen mislukt: ${response.status}`)
const out = createWriteStream(target)
const input = Readable.fromWeb(response.body).pipe(createGunzip({ chunkSize: 1 << 20 }))

const NL = Buffer.from('en:netherlands')
let rest = Buffer.alloc(0)
let columns
let read = 0
let kept = 0
for await (const chunk of input) {
  const data = rest.length ? Buffer.concat([rest, chunk]) : chunk
  let from = 0
  for (let end; (end = data.indexOf(10, from)) >= 0; from = end + 1) {
    const line = data.subarray(from, end)
    if (!columns) {
      const names = line.toString().split('\t')
      columns = KEEP.map((name) => {
        const at = names.indexOf(name)
        if (at < 0) throw new Error(`Kolom ontbreekt: ${name}`)
        return at
      })
      out.write(`${KEEP.join('\t')}\n`)
      continue
    }
    if (++read % 500_000 === 0) console.log(`${read} gelezen, ${kept} bewaard`)
    if (line.indexOf(NL) < 0) continue
    const cells = line.toString().split('\t')
    kept++
    out.write(`${columns.map((at) => (cells[at] ?? '').trim()).join('\t')}\n`)
  }
  rest = Buffer.from(data.subarray(from))
}
await new Promise((done) => out.end(done))
console.log(`Klaar: ${read} gelezen, ${kept} bewaard`)
