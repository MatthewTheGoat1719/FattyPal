import { describe, expect, it } from 'vitest'
import { isValidBarcode, sameBarcode } from './barcode'
import { fetchOffProduct, offToProduct, type OffProduct } from './off'

const nutella: OffProduct = {
  product_name: 'Nutella',
  brands: 'Ferrero',
  nutrition_data_per: '100g',
  nutriments: {
    'energy-kcal_100g': 539,
    proteins_100g: 6.3,
    fiber_100g: 0,
    salt_100g: 0.107,
    sodium_100g: 0.0428,
    sodium_modifier: '~',
    iron_100g: 0.0021,
    iron_value: 2.1,
    iron_unit: 'mg',
    'vitamin-d_100g': 0.00000425,
  },
}
const map = (data: OffProduct) => offToProduct(data, '3017620422003', '2026-12-13')

describe('offToProduct', () => {
  it('rekent gram om naar mg en µg; ontbrekend blijft onbekend', () => {
    const { nutrients } = map(nutella)
    expect(nutrients.energy?.amount).toBe(539)
    expect(nutrients.sodium?.amount).toBe(42.8)
    expect(nutrients.iron?.amount).toBe(2.1)
    expect(nutrients.vitD?.amount).toBe(4.25)
    expect(nutrients.fiber?.amount).toBe(0)
    expect(nutrients.fat).toBeUndefined()
  })

  it('rekent kJ om als kcal ontbreekt', () => {
    expect(map({ nutriments: { energy_100g: 418.4 } }).nutrients.energy?.amount).toBe(100)
    expect(map({}).nutrients).toEqual({})
  })

  it('neemt onmogelijke energie niet over (kJ in het kcal-veld)', () => {
    const product = map({ nutriments: { 'energy-kcal_100g': 1870, fat_100g: 14 } })
    expect(product.nutrients.energy).toBeUndefined()
    expect(product.nutrients.fat?.amount).toBe(14)
    expect(product.note).toContain('Energie')
  })

  it('neemt "minder dan" en tegenstrijdige waarden niet over, en meldt dat', () => {
    const product = map({
      nutrition_data_per: '100g',
      nutriments: { fat_100g: 0.5, fat_modifier: '<', iron_100g: 2.1, iron_value: 2.1, iron_unit: 'mg' },
    })
    expect(product.nutrients).toEqual({})
    expect(product.note).toContain('Vet')
    expect(product.note).toContain('IJzer')
  })

  it('herkent dranken en porties', () => {
    const drink = map({ quantity: '1,5 l', serving_quantity: '200', serving_quantity_unit: 'ml' })
    expect(drink.basis).toBe('ml')
    expect(drink.portions).toEqual([{ name: '1 portie', amount: 200 }])
    expect(map({ quantity: '400 g' }).basis).toBe('g')
  })
})

describe('fetchOffProduct', () => {
  const answer = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status })

  it('onderscheidt gevonden, onbekend en storing', async () => {
    const get = (f: () => Promise<Response>) => fetchOffProduct('3017620422003', 'x', f)
    expect((await get(answer(200, { product: nutella }))).status).toBe('found')
    expect((await get(answer(404, {}))).status).toBe('missing')
    expect((await get(answer(503, {}))).status).toBe('error')
    expect((await get(async () => Promise.reject(new Error('offline')))).status).toBe('error')
  })
})

describe('barcode', () => {
  it('controleert het controlecijfer', () => {
    expect(isValidBarcode('3017620422003')).toBe(true)
    expect(isValidBarcode('96385074')).toBe(true)
    expect(isValidBarcode('036000291452')).toBe(true)
    expect(isValidBarcode('3017620422004')).toBe(false)
    expect(isValidBarcode('12345')).toBe(false)
  })

  it('ziet UPC-A en EAN-13 met voorloopnul als hetzelfde', () => {
    expect(sameBarcode('036000291452', '0036000291452')).toBe(true)
    expect(sameBarcode('', '')).toBe(false)
  })
})
