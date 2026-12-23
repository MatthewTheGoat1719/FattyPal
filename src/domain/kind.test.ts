import { expect, it } from 'vitest'
import { kindOf } from './kind'

const own = (name: string) => kindOf({ id: 'x', name, source: 'own' })
const bls = (code: string, name: string) => kindOf({ id: `bls:${code}`, name, source: 'bls' })

it('gebruikt bij BLS de groep uit de code', () => {
  expect(bls('F110100', 'Appel, rauw')).toBe('fruit')
  expect(bls('M400000', 'Goudse kaas 48+')).toBe('cheese')
  expect(bls('E111100', 'Kippenei, rauw')).toBe('egg')
  expect(bls('E400000', 'Pasta zonder ei, rauw')).toBe('pasta')
})

it('kijkt anders naar de naam, het meest bijzondere woord eerst', () => {
  expect(own('Pindakaas met stukjes')).toBe('nuts')
  expect(own('Tomatensoep')).toBe('soup')
  expect(own('Halfvolle melk')).toBe('dairy')
  expect(own('Iets anders')).toBe('dish')
  expect(kindOf({ id: 'off:1', name: 'Iets anders', source: 'off' })).toBe('store')
})
