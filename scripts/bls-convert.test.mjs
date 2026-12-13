import { describe, expect, it } from 'vitest'
import { COLUMNS, convertBls } from './bls-convert.mjs'

const codes = Object.values(COLUMNS)
const header = ['BLS Code', 'Lebensmittelbezeichnung', 'Food name', ...codes.map(([code, unit]) => `${code} Naam [${unit}/100g]`)]
const row = (values) => ['X1', 'Ei', 'Egg', ...codes.map(([code]) => values[code] ?? '-')]
const names = new Map([['X1', 'Ei, rauw']])

describe('convertBls', () => {
  it('rekent µg om naar mg waar de app mg gebruikt', () => {
    const [food] = convertBls([header, row({ CU: '150', VITB6: '80', VITB12: '2' })], names).foods
    expect(food.v).toEqual({ copper: 0.15, vitB6: 0.08, vitB12: 2 })
    expect(food.n).toBe('Ei, rauw')
  })

  it('laat onbekend weg en noemt niet-meetbaar "sporen", nooit 0', () => {
    const [food] = convertBls([header, row({ FAT: '0', FE: 'TR', ZN: '<LOD', K: '<LOD or <LOQ' })], names).foods
    expect(food.v).toEqual({ fat: 0 })
    expect(food.t).toEqual(['potassium', 'iron', 'zinc'])
  })

  it('stopt bij een andere eenheid, onbekende tekst of een ontbrekende naam', () => {
    const wrong = header.map((h) => (h.startsWith('CU ') ? 'CU Naam [mg/100g]' : h))
    expect(() => convertBls([wrong, row({})], names)).toThrow('CU')
    expect(() => convertBls([header, row({ FAT: 'veel' })], names)).toThrow('veel')
    expect(() => convertBls([header, row({})], new Map())).toThrow('X1')
  })
})
