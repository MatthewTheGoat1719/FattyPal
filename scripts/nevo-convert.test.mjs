import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { convertNevo, NEVO_CODES } from './nevo-convert.mjs'

const codes = Object.values(NEVO_CODES)
const head = ['NEVO-versie/NEVO-version', 'NEVO-code', 'Voedingsmiddelnaam', 'Synoniem', 'Hoeveelheid', 'Bevat sporen van', ...codes.map((c) => `${c} (x)`)]
const line = (values) => head.map((h) => `"${values[h.replace(' (x)', '')] ?? ''}"`).join('|')

describe('convertNevo', () => {
  const csv = [
    head.join('|'),
    line({ 'NEVO-versie/NEVO-version': 'NEVO 9.0', 'NEVO-code': '7', Voedingsmiddelnaam: 'Melk', Hoeveelheid: 'per 100ml', 'Bevat sporen van': 'FE', PROT: '3,4', FAT: '0', FE: '0' }),
  ].join('\r\n')

  it('leest kommagetallen; leeg is onbekend en 0 blijft 0', () => {
    const [food] = convertNevo(csv).foods
    expect(food).toEqual({ c: 7, n: 'Melk', u: 'ml', v: { protein: 3.4, fat: 0, iron: 0 }, t: ['iron'] })
  })

  it('stopt bij iets onverwachts in plaats van te gokken', () => {
    expect(() => convertNevo(csv.replace('3,4', '<1'))).toThrow()
    expect(() => convertNevo(csv.replace('per 100ml', 'per stuk'))).toThrow()
  })
})

describe('public/nevo.json', () => {
  const data = JSON.parse(readFileSync(new URL('../public/nevo.json', import.meta.url), 'utf8'))

  it('bevat alle producten van versie 9.0', () => {
    expect(data.version).toContain('9.0')
    expect(data.foods).toHaveLength(2328)
  })

  it('komt overeen met het bronbestand voor aardappelen rauw', () => {
    const food = data.foods.find((f) => f.c === 1)
    expect(food.n).toBe('Aardappelen rauw')
    expect(food.v).toMatchObject({ energy: 88, protein: 2, fiber: 1.8, sodium: 2, potassium: 450, iron: 0.5 })
  })
})
