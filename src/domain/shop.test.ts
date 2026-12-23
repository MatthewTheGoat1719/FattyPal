import { describe, expect, it } from 'vitest'
import { parseShop } from './shop'

const text = [
  'FattyPal winkelproducten\t2026-12-23\tOpen Food Facts, ODbL 1.0',
  '8710400000001\tPindakaas\tAlbert Heijn\ta\t2026-06\t\t15\t640\t54\t8\t12\t6\t7\t22\t0.5\tmagnesium=0.17',
  '8710400000002\tPindakaas met stukjes noot\tJumbo\tj\t2021-01\t\t\t640\t54\t\t12\t\t\t22\t\t',
  '8710400000003\tHalfvolle melk\tCampina\t\t2026-06\tml\t200\t47\t1.5\t1\t4.8\t4.8\t0\t3.5\t0.1\t',
].join('\n')
const shop = parseShop(text, new Date('2026-12-23T12:00:00'))
const none = new Set<string>()

describe('winkelproducten', () => {
  it('vindt op naam en merk, het best passende eerst', () => {
    expect(shop.search('pindakaas', undefined, none).map((p) => p.brand)).toEqual(['Albert Heijn', 'Jumbo'])
    expect(shop.search('jumbo pindakaas', undefined, none)).toHaveLength(1)
    expect(shop.search('p', undefined, none)).toEqual([])
  })

  it('filtert op winkel en laat bewaarde producten weg', () => {
    expect(shop.search('pindakaas', 'j', none).map((p) => p.brand)).toEqual(['Jumbo'])
    expect(shop.search('pindakaas', undefined, new Set(['off:8710400000001'])).map((p) => p.brand)).toEqual(['Jumbo'])
  })

  it('snapt "ah" en toont dezelfde regel één keer', () => {
    expect(shop.search('ah pindakaas', undefined, none).map((p) => p.brand)).toEqual(['Albert Heijn'])
    const twice = parseShop(`${text}\n${text.split('\n')[3].replace('0003', '0004')}`)
    expect(twice.size).toBe(4)
    expect(twice.search('melk', undefined, none)).toHaveLength(1)
  })

  it('zet waarden om en laat onbekend onbekend', () => {
    const ah = shop.byId('off:8710400000001')!
    expect(ah).toMatchObject({ source: 'off', basis: 'g', barcode: '8710400000001', sourceVersion: 'bijgewerkt juni 2026', portions: [{ name: '1 portie', amount: 15 }] })
    expect(ah.nutrients.energy?.amount).toBe(640)
    expect(ah.nutrients.magnesium?.amount).toBe(170)
    expect(ah.nutrients.sodium?.amount).toBe(200)
    expect(shop.byId('off:8710400000002')!.nutrients.fiber).toBeUndefined()
    expect(shop.byId('bls:F1')).toBeUndefined()
  })

  it('waarschuwt bij oude gegevens en rekent drank per ml', () => {
    expect(shop.byId('off:8710400000002')!.note).toMatch(/etiket/)
    expect(shop.byId('off:8710400000003')).toMatchObject({ basis: 'ml', note: undefined, portions: [{ name: '1 portie', amount: 200 }] })
  })
})
