import { clean } from './calc'
import { offToProduct } from './off'
import type { Product } from './product'
import { plain, searchProducts } from './search'
import { variants } from './words'

/** Winkels om op te filteren; de letters staan zo in public/winkel.txt (zie scripts/winkel-convert.mjs). */
export const SHOPS = { a: 'AH', j: 'Jumbo', p: 'Plus', l: 'Lidl', m: 'Makro' } as const
export type ShopKey = keyof typeof SHOPS

/** Kolommen 7 t/m 14, met de namen van Open Food Facts. */
const COLUMNS = ['energy-kcal', 'fat', 'saturated-fat', 'carbohydrates', 'sugars', 'fiber', 'proteins', 'salt']

export interface Shop {
  /** Wanneer de lijst is gemaakt. */
  date: string
  size: number
  /** Zoeken op naam en merk, eventueel binnen één winkel. */
  search: (query: string, filter: ShopKey | undefined, skip: ReadonlySet<string>, used?: ReadonlySet<string>) => Product[]
  byId: (id: string) => Product | undefined
}

const month = new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' })

function toProduct(line: string, now: Date): Product {
  const [code, name, brand, , changed, basis, serving, ...rest] = line.split('\t')
  const nutriments: Record<string, string | number> = {}
  COLUMNS.forEach((column, i) => {
    if (rest[i]) nutriments[`${column}_100g`] = rest[i]
  })
  // Natrium is bij Open Food Facts altijd zout gedeeld door 2,5.
  if (rest[7]) nutriments.sodium_100g = clean(Number(rest[7]) / 2.5)
  for (const pair of rest[8]?.split(';') ?? []) {
    const [key, value] = pair.split('=')
    if (value) nutriments[`${key}_100g`] = value
  }
  const product = offToProduct(
    { product_name: name, brands: brand, quantity: basis ? '1 l' : '', serving_quantity: serving, serving_quantity_unit: basis || 'g', nutriments },
    code,
    '',
  )
  const at = new Date(`${changed}-15T12:00:00`)
  const years = (now.getTime() - at.getTime()) / (365.25 * 86_400_000)
  return {
    ...product,
    sourceVersion: `bijgewerkt ${month.format(at)}`,
    note: years > 3 ? 'Deze gegevens zijn meer dan 3 jaar oud. Controleer het etiket.' : undefined,
  }
}

/** Zoveel treffers worden echt vergeleken; bij meer is de zoekterm te kort om iets te zeggen. */
const LIMIT = 6000

/** De lijst blijft tekst: van 63.000 producten objecten maken kost een telefoon te veel geheugen. */
export function parseShop(text: string, now = new Date()): Shop {
  const [header, ...lines] = text.split('\n')
  const keys = lines.map((line) => {
    const [code, name, brand] = line.split('\t', 3)
    return `${plain(`${name} ${brand}`)} ${code}`
  })
  const index = new Map<string, number>()
  lines.forEach((line, i) => index.set(line.slice(0, line.indexOf('\t')), i))

  return {
    date: header.split('\t')[1] ?? '',
    size: lines.length,
    byId(id) {
      const at = id.startsWith('off:') ? index.get(id.slice(4)) : undefined
      return at === undefined ? undefined : toProduct(lines[at], now)
    },
    search(text, shop, skip, used) {
      let term = plain(text).trim().replace(/\s+/g, ' ')
      let filter = shop
      // "ah pindakaas": de winkel staat niet altijd in de naam.
      const rest = term.replace(/\b(ah|albert heijn)\b/, '').trim().replace(/\s+/g, ' ')
      if (!filter && rest && rest !== term) {
        filter = 'a'
        term = rest
      }
      if (term.length < 2) return []
      const forms = [...new Set([term, term.replaceAll(' ', ''), ...variants(term).map(plain)])].map((form) => form.split(' '))
      const light: { product: Product; shops: string; changed: string }[] = []
      const seen = new Set<string>()
      for (let i = 0; i < keys.length && light.length < LIMIT; i++) {
        if (!forms.some((words) => words.every((word) => keys[i].includes(word)))) continue
        const cells = lines[i].split('\t', 15)
        const [code, name, brand, shops, changed] = cells
        if (filter && !shops.includes(filter)) continue
        if (skip.has(`off:${code}`)) continue
        // Hetzelfde product met dezelfde waarden staat er soms onder meer barcodes in.
        const same = [plain(name), plain(brand), ...cells.slice(7)].join('|')
        if (seen.has(same)) continue
        seen.add(same)
        light.push({ product: { id: `off:${code}`, name, brand, barcode: code } as Product, shops, changed })
      }
      // Past het even goed: eerst wat in een bekende winkel ligt, dan de nieuwste gegevens.
      light.sort((a, b) => Number(!!b.shops) - Number(!!a.shops) || b.changed.localeCompare(a.changed))
      return searchProducts(light.map((l) => l.product), term, used)
        .slice(0, 60)
        .map((p) => toProduct(lines[index.get(p.barcode)!], now))
    },
  }
}
