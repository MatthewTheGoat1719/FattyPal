// Gebruik: node scripts/nevo-import.mjs pad/naar/NEVO2025_v9.0.csv
import { readFileSync, writeFileSync } from 'node:fs'
import { convertNevo } from './nevo-convert.mjs'

const path = process.argv[2]
if (!path) throw new Error('Geef het pad naar het NEVO-CSV-bestand op.')
const data = convertNevo(readFileSync(path, 'utf8'))
writeFileSync(new URL('../public/nevo.json', import.meta.url), JSON.stringify(data))
console.log(`${data.version}: ${data.foods.length} producten`)
