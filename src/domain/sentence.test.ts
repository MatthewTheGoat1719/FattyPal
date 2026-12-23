import { describe, expect, it } from 'vitest'
import type { Product } from './product'
import { matchProduct, parseSentence, splitWith, looksLikeSentence } from './sentence'
import { variants } from './words'

const items = (text: string) => parseSentence(text).items

describe('zin ontleden', () => {
  it('splitst op "en" en komma', () => {
    expect(items("1 snoeppaprika en 2 eieren, een banaan")).toEqual([
      { name: 'snoeppaprika', quantity: 1, unit: 'stuk' },
      { name: 'eieren', quantity: 2, unit: 'stuk' },
      { name: 'banaan', quantity: 1, unit: 'stuk' },
    ])
  })

  it('leest gram, kilo en liters, ook met komma en achteraan', () => {
    expect(items('150g kwark + 12,5 gram pindakaas + 0,5 l melk + havermout 40 g')).toEqual([
      { name: 'kwark', quantity: 150, unit: 'g' },
      { name: 'pindakaas', quantity: 12.5, unit: 'g' },
      { name: 'melk', quantity: 500, unit: 'ml' },
      { name: 'havermout', quantity: 40, unit: 'g' },
    ])
  })

  it('leest portiewoorden en telwoorden', () => {
    expect(items('twee sneetjes volkorenbrood en een glas van sap en een halve appel en anderhalf plakje kaas')).toEqual([
      { name: 'volkorenbrood', quantity: 2, unit: 'snee' },
      { name: 'sap', quantity: 1, unit: 'glas' },
      { name: 'appel', quantity: 0.5, unit: 'stuk' },
      { name: 'kaas', quantity: 1.5, unit: 'plak' },
    ])
  })

  it('haalt de omliggende woorden en de maaltijd eraf', () => {
    expect(parseSentence('Ik heb 1 snoeppaprika op')).toEqual({ items: [{ name: 'snoeppaprika', quantity: 1, unit: 'stuk' }] })
    expect(parseSentence('bij de lunch had ik een paar aardbeien').meal).toBe('lunch')
    expect(parseSentence('Als ontbijt 1 ei.')).toEqual({ items: [{ name: 'ei', quantity: 1, unit: 'stuk' }], meal: 'breakfast' })
  })

  it('laat de hoeveelheid leeg als die niet genoemd is', () => {
    expect(items('kwark')).toEqual([{ name: 'kwark', quantity: undefined, unit: undefined }])
    expect(items('een paar aardbeien')).toEqual([{ name: 'aardbeien', quantity: undefined, unit: undefined }])
    expect(items('   ')).toEqual([])
  })
})

const product = (id: string, name: string): Product => ({
  id,
  name,
  brand: '',
  barcode: '',
  source: 'bls',
  basis: 'g',
  state: 'na',
  nutrients: {},
  portions: [],
  updatedAt: '',
})
const products = [product('1', 'Banaan, rauw'), product('2', 'Banaan, gedroogd'), product('3', 'Ei')]
const none = new Set<string>()

describe('product bij een woord', () => {
  it('kent enkelvouden', () => {
    expect(variants('bananen')).toContain('banaan')
    expect(variants('eieren')).toContain('ei')
    expect(variants('boterhammen')).toContain('boterham')
    expect(variants("snoeppaprika's")).toContain('snoeppaprika')
    expect(variants('tomaten')).toContain('tomaat')
  })

  it('kent de vorm zonder buigings-e', () => {
    expect(variants('magere kwark')).toContain('mager kwark')
    expect(variants('halfvolle melk')).toContain('halfvol melk')
    expect(variants('rode paprika')).toContain('rood paprika')
  })

  it('stelt bij een onbekende samenstelling het laatste deel voor, zonder te kiezen', () => {
    const match = matchProduct('snoepbanaan', products, new Map(), new Set(['1', '2']))
    expect(match.product).toBeUndefined()
    expect(match.suggestions.map((p) => p.id)).toEqual(['1', '2'])
  })

  it('kiest niet zelf bij twijfel', () => {
    const match = matchProduct('bananen', products, new Map(), none)
    expect(match.product).toBeUndefined()
    expect(match.suggestions.map((p) => p.id)).toEqual(['1', '2'])
  })

  it('kiest bij een exacte naam, een eerdere keuze of iets wat je al at', () => {
    expect(matchProduct('eieren', products, new Map(), none).product?.id).toBe('3')
    expect(matchProduct('snoeppaprikas', products, new Map([['snoeppaprika', '2']]), none).product?.id).toBe('2')
    expect(matchProduct('banaan', products, new Map(), new Set(['2'])).product?.id).toBe('2')
  })
})

describe('zoals dicteren het schrijft', () => {
  it('kent "Eén" en "één"', () => {
    for (const text of ['Eén banaan.', 'één banaan', 'Ik heb eén banaan op']) {
      expect(items(text)).toEqual([{ name: 'banaan', quantity: 1, unit: 'stuk' }])
    }
  })

  it('splitst "met" alleen als het geheel niets oplevert', () => {
    const list = [product('1', 'Brood'), product('2', 'Kaas'), product('3', 'Kwark met aardbei')]
    const split = (name: string) => splitWith({ name, quantity: 2, unit: 'stuk' }, list, new Map(), none)
    expect(split('boterham met kaas')).toEqual([{ name: 'boterham', quantity: 2, unit: 'stuk' }, { name: 'kaas' }])
    expect(split('kwark met aardbei')).toHaveLength(1)
  })

  it('stelt bij een boterham brood voor, geen ham', () => {
    const list = [product('1', 'Brood'), product('2', 'Ham'), product('3', 'Boterhamworst')]
    const match = matchProduct('boterhammen', list, new Map(), none)
    expect(match.product).toBeUndefined()
    expect(match.suggestions.map((p) => p.id)).toEqual(['1'])
  })
})

describe('zin of zoekwoord', () => {
  it('herkent een zin', () => {
    for (const s of ['2 eieren en 30 g kaas', 'een boterham met kaas', 'kwark 250 g', 'appel, banaan']) expect(looksLikeSentence(s)).toBe(true)
  })
  it('laat een zoekwoord met rust', () => {
    for (const s of ['kwark', 'magere kwark', 'kaas 48+', '30', 'eend']) expect(looksLikeSentence(s)).toBe(false)
  })
})
