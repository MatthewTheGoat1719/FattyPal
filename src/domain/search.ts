import type { Product } from './product'

const plain = (text: string) => text.toLocaleLowerCase('nl').normalize('NFD').replace(/\p{M}/gu, '')

/**
 * Alle zoekwoorden moeten voorkomen (accenten tellen niet).
 * Eerst namen die met de zoekterm beginnen, dan hele woorden; korte namen eerst.
 * Wat je eerder at (used) krijgt een duwtje omhoog.
 */
export function searchProducts(products: Product[], query: string, used?: ReadonlySet<string>): Product[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return products
  const scored: { product: Product; score: number; before: number }[] = []
  for (const product of products) {
    const name = plain(product.name)
    const text = `${name} ${plain(`${product.brand} ${product.barcode} ${product.synonym ?? ''}`)}`
    if (!words.every((word) => text.includes(word))) continue
    const nameWords = name.split(/[^a-z0-9]+/)
    let score = 0
    if (name.startsWith(words[0])) score += 3
    if (words.every((word) => nameWords.includes(word))) score += 2
    // Twee punten: genoeg om gelijke treffers te passeren, niet om een veel
    // betere treffer te verdringen.
    const before = used?.has(product.id) ? 1 : 0
    scored.push({ product, score: score + 2 * before, before })
  }
  return scored
    .sort((a, b) => b.score - a.score || b.before - a.before || a.product.name.length - b.product.name.length)
    .map((s) => s.product)
}
