import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { blsToProduct, type BlsFood } from './bls'
import { searchProducts } from './search'

const data = JSON.parse(readFileSync('public/bls.json', 'utf8')) as { version: string; foods: BlsFood[] }
const bls = data.foods.map((food) => blsToProduct(food, data.version))
const names = (query: string, used?: Set<string>) => searchProducts(bls, query, used).map((p) => p.name)

describe('zoeken in BLS', () => {
  it('zet het product zelf boven gerechten ermee', () => {
    expect(names('kaas').slice(0, 5).every((name) => !/schotel|knoedel|soufflé|pilav/.test(name))).toBe(true)
    expect(names('melk').slice(0, 6).every((name) => /melk(,| |$)/i.test(name))).toBe(true)
    expect(names('brood')[0]).toMatch(/brood$/i)
  })

  it('vindt gewone namen die BLS anders noemt', () => {
    expect(names('gouda')[0]).toMatch(/^Goudse kaas/)
    expect(names('havermout')[0]).toBe('Havervlokken')
    expect(names('ei')[0]).toBe('Kippenei, rauw')
    expect(names('gekookt ei')[0]).toBe('Kippenei, gekookt')
    expect(names('volkoren brood')[0]).toBe('Volkorenbrood')
    expect(names('spaghetti')[0]).toMatch(/^Pasta/)
  })

  it('vindt bij meervoud ook het enkelvoud', () => {
    expect(names('bananen')).toContain('Banaan, rauw')
  })

  it('zet wat je eerder at bovenaan', () => {
    expect(names('kaas', new Set(['bls:M402400']))[0]).toBe('Goudse kaas min. 30+')
  })
})
