import type { Product } from './product'
import { variants } from './words'

/** Kleine letters zonder accenten; "Lay's" is ook te vinden als "lays". */
export const plain = (text: string) => text.toLocaleLowerCase('nl').normalize('NFD').replace(/[\p{M}'’‘`´]/gu, '')

/** Namen die iedereen gebruikt, maar die zo niet in BLS staan. */
const ALIASES: Record<string, string> = {
  gouda: 'goudse kaas',
  havermout: 'havervlokken',
  spaghetti: 'pasta',
  macaroni: 'pasta',
  penne: 'pasta',
  ei: 'kippenei',
  eieren: 'kippenei',
  'gekookt ei': 'kippenei gekookt',
}

/** Het product zelf, zonder bereiding of toevoeging: "Goudse kaas 48+" -> "goudse kaas". */
const headOf = (name: string) => name.split(/,| \(| met | in | zonder | min\. | \d/)[0].trim()

/** Gerechten (X, Y), gebak (D) en snoep (S) in BLS; wie "kaas" zoekt, wil eerst kaas. */
const isDish = (product: Product) => /^bls:[XYDS]/.test(product.id)

/** Hoe goed past de naam bij de zoekterm? undefined = helemaal niet. */
function scoreOf(product: Product, name: string, text: string, term: string): number | undefined {
  const words = term.split(/\s+/).filter(Boolean)
  if (!words.every((word) => text.includes(word))) return undefined
  const head = headOf(name)
  // Een koppelteken hoort bij het woord: "kaas-knoedels" is geen kaas.
  const nameWords = name.split(/[^a-z0-9-]+/)
  let score = 0
  if (head === term) score += 5
  else if (head.endsWith(` ${term}`)) score += 4
  else if (term.length > 3 && head.endsWith(term)) score += 3
  if (name.startsWith(words[0])) score += nameWords[0] === words[0] ? 3 : 1
  if (words.every((word) => nameWords.includes(word))) score += 2
  if (isDish(product)) score -= 4
  return score
}

/**
 * Alle zoekwoorden moeten voorkomen (accenten tellen niet).
 * Eerst wat het product ís (goudse kaas), dan wat ermee begint (kaassoufflé), dan
 * gerechten; korte namen eerst. Meervoud vindt ook het enkelvoud.
 * Wat je eerder at (used) krijgt een duwtje omhoog.
 */
export function searchProducts(products: Product[], query: string, used?: ReadonlySet<string>): Product[] {
  const term = plain(query).trim().replace(/\s+/g, ' ')
  if (!term) return products
  const others = variants(term).map(plain).filter((form) => form !== term)
  const alias = ALIASES[term]
  const joined = term.replaceAll(' ', '')
  const scored: { product: Product; score: number; before: number }[] = []
  for (const product of products) {
    const name = plain(product.name)
    const text = `${name} ${plain(`${product.brand} ${product.barcode} ${product.synonym ?? ''}`)}`
    const head = headOf(name)
    const scores = [scoreOf(product, name, text, term)]
    if (alias) scores.push(scoreOf(product, name, text, alias))
    // "volkoren brood" is ook volkorenbrood.
    if (joined !== term && head === joined) scores.push(scoreOf(product, name, text, joined))
    // Het enkelvoud alleen als het product zo heet: "noten" zoekt niet op "not".
    for (const form of others) {
      if (head === form || head.endsWith(` ${form}`)) scores.push(scoreOf(product, name, text, form))
    }
    const found = scores.filter((s) => s !== undefined)
    if (!found.length) continue
    const before = used?.has(product.id) ? 1 : 0
    scored.push({ product, score: Math.max(...found) + 4 * before, before })
  }
  return scored
    .sort((a, b) => b.score - a.score || b.before - a.before || a.product.name.length - b.product.name.length)
    .map((s) => s.product)
}
