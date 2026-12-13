import { describe, expect, it } from 'vitest'
import { blsToProduct, stateFromName } from './bls'
import { searchProducts } from './search'

const food = (c: string, n: string, v = {}) => blsToProduct({ c, n, v }, '4.0')

describe('blsToProduct', () => {
  it('houdt ontbrekende waarden onbekend', () => {
    const product = food('1', 'Aardappel, rauw', { salt: 0.01, fat: 0 })
    expect(product.id).toBe('bls:1')
    expect(product.source).toBe('bls')
    expect(product.nutrients.salt?.amount).toBe(0.01)
    expect(product.nutrients.fat?.amount).toBe(0)
    expect(product.nutrients.iron).toBeUndefined()
  })

  it('herkent rauw en bereid', () => {
    expect(stateFromName('Aardappel, rauw')).toBe('raw')
    expect(stateFromName('Rijst, gekookt')).toBe('prepared')
    expect(stateFromName('Zalm, uit de oven')).toBe('prepared')
    expect(stateFromName('Appel, met schil')).toBe('na')
  })
})

describe('zoeken', () => {
  const all = [food('1', 'Chips aardappel-'), food('2', 'Aardappelen gekookt z schil'), food('3', 'Aardappelen rauw'), food('4', 'Puree crème')]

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
