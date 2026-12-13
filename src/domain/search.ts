import type { Product } from './product'

const plain = (text: string) => text.toLocaleLowerCase('nl').normalize('NFD').replace(/\p{M}/gu, '')

/**
 * Alle zoekwoorden moeten voorkomen (accenten tellen niet).
 * Eerst namen die met de zoekterm beginnen, dan hele woorden; korte namen eerst.
 */
export function searchProducts(products: Product[], query: string): Product[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return products
  const scored: { product: Product; score: number }[] = []
  for (const product of products) {
    const name = plain(product.name)
    const text = `${name} ${plain(`${product.brand} ${product.barcode} ${product.synonym ?? ''}`)}`
    if (!words.every((word) => text.includes(word))) continue
    const nameWords = name.split(/[^a-z0-9]+/)
    let score = 0
    if (name.startsWith(words[0])) score += 3
    if (words.every((word) => nameWords.includes(word))) score += 2
    scored.push({ product, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.product.name.length - b.product.name.length)
    .map((s) => s.product)
}
