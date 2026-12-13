// Gebruik: node scripts/bls-import.mjs pad/naar/BLS_4_0_Daten_2025_DE.xlsx
import { readFileSync, writeFileSync } from 'node:fs'
import { convertBls } from './bls-convert.mjs'
import { readRows } from './xlsx.mjs'

const path = process.argv[2]
if (!path) throw new Error('Geef het pad naar het BLS-Excelbestand op.')
const names = new Map(
  readFileSync(new URL('./bls-namen.tsv', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split('\t')),
)
const data = convertBls(readRows(readFileSync(path)), names)
writeFileSync(new URL('../public/bls.json', import.meta.url), JSON.stringify(data))
console.log(`BLS ${data.version}: ${data.foods.length} producten`)
