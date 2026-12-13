import { Dexie, type Table } from 'dexie'
import type { Product } from './domain/product'

export class FattyPalDb extends Dexie {
  products!: Table<Product, string>

  constructor() {
    super('fattypal')
    this.version(1).stores({ products: 'id, name, barcode' })
  }
}

export const db = new FattyPalDb()

export async function listProducts(): Promise<Product[]> {
  const products = await db.products.toArray()
  return products.sort((a, b) => a.name.localeCompare(b.name, 'nl'))
}

export function searchProducts(products: Product[], query: string): Product[] {
  const words = query.toLocaleLowerCase('nl').split(/\s+/).filter(Boolean)
  return products.filter((p) => {
    const text = `${p.name} ${p.brand} ${p.barcode}`.toLocaleLowerCase('nl')
    return words.every((word) => text.includes(word))
  })
}
