import { describe, expect, it } from 'vitest'
import { nevoToProduct, stateFromName } from './nevo'
import { searchProducts } from './search'

const food = (c: number, n: string, v = {}) => nevoToProduct({ c, n, u: 'g', v }, '9.0')

describe('nevoToProduct', () => {
  it('houdt ontbrekende waarden onbekend en rekent zout uit natrium', () => {
    const product = food(1, 'Aardappelen rauw', { sodium: 2, fat: 0 })
    expect(product.source).toBe('nevo')
    expect(product.nutrients.salt?.amount).toBe(0.005)
    expect(product.nutrients.fat?.amount).toBe(0)
    expect(product.nutrients.iron).toBeUndefined()
    expect(food(2, 'Iets').nutrients.salt).toBeUndefined()
  })

  it('herkent rauw en bereid', () => {
    expect(stateFromName('Aardappelen rauw')).toBe('raw')
    expect(stateFromName('Rijst witte gekookt')).toBe('prepared')
    expect(stateFromName('Appel m schil')).toBe('na')
  })
})

describe('zoeken', () => {
  const all = [food(1, 'Chips aardappel-'), food(2, 'Aardappelen gekookt z schil'), food(3, 'Aardappelen rauw'), food(4, 'Puree crème')]

  it('zet namen die zo beginnen en korte namen eerst', () => {
    expect(searchProducts(all, 'aardappel').map((p) => p.name)).toEqual([
      'Aardappelen rauw',
      'Aardappelen gekookt z schil',
      'Chips aardappel-',
    ])
  })

  it('negeert accenten en woordvolgorde', () => {
    expect(searchProducts(all, 'creme puree')).toHaveLength(1)
    expect(searchProducts(all, 'rauw aardappel')).toHaveLength(1)
  })
})
