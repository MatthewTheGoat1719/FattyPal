// Maakt public/winkel.txt uit de regels die winkel-download.mjs bewaarde.
// Gebruik: node scripts/winkel-import.mjs <invoer.tsv>
import { readFileSync, writeFileSync } from 'node:fs'
import { convert, estimateKey } from './winkel-convert.mjs'

const [header, ...input] = readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean)
const names = header.split('\t')
const reasons = {}
const lines = new Map()
const rows = input.map((text) => {
  const cells = text.split('\t')
  return Object.fromEntries(names.map((name, i) => [name, cells[i] ?? '']))
})
const estimates = new Map()
for (const row of rows) estimates.set(estimateKey(row), (estimates.get(estimateKey(row)) ?? 0) + 1)

for (const row of rows) {
  const key = estimateKey(row)
  const { line, reason } = key && estimates.get(key) > 1 ? { reason: 'alleen een schatting' } : convert(row)
  if (reason) reasons[reason] = (reasons[reason] ?? 0) + 1
  else lines.set(line.slice(0, line.indexOf('\t')), line)
}
// Een mislukte download mag de goede lijst niet vervangen.
if (lines.size < 40_000) throw new Error(`Te weinig producten: ${lines.size}`)
const date = new Date().toISOString().slice(0, 10)
writeFileSync('public/winkel.txt', [`FattyPal winkelproducten\t${date}\tOpen Food Facts, ODbL 1.0`, ...[...lines.values()].sort()].join('\n'))
console.log(`${lines.size} producten bewaard. Niet in de lijst:`, reasons)
