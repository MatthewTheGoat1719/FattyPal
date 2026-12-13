import { describe, expect, it } from 'vitest'
import { parseLabel } from './label'

const answer = (values: object) => JSON.stringify({ per_100: 'g', ...values })

describe('parseLabel', () => {
  it('neemt de waarden over met een komma, ook uit tekst eromheen', () => {
    const text = `\`\`\`json\n${answer({ energy_kj: '1555 kJ', energy_kcal: '372', fat: '7,0 g', protein: '13.5', salt: '0', fibre: null })}\n\`\`\``
    expect(parseLabel(text)).toEqual({
      basis: 'g',
      values: { energy: '372', fat: '7', protein: '13,5', salt: '0' },
      notes: [],
    })
  })

  it('laat onleesbaar en ontbrekend leeg, nooit 0', () => {
    const { values } = parseLabel(answer({ fat: 'ca. 3', sugars: '', salt: null }))
    expect(values).toEqual({})
  })

  it('vult "minder dan" en onmogelijke waarden niet in, maar meldt ze', () => {
    const { values, notes } = parseLabel(answer({ salt: '<0,1', protein: '130' }))
    expect(values).toEqual({})
    expect(notes).toHaveLength(2)
  })

  it('rekent alleen kJ om naar kcal', () => {
    const result = parseLabel(answer({ energy_kj: '1000' }))
    expect(result.values.energy).toBe('239')
    expect(result.notes).toEqual(['Energie is omgerekend uit kJ.'])
  })

  it('waarschuwt als kcal en kJ niet kloppen', () => {
    expect(parseLabel(answer({ energy_kj: '1555', energy_kcal: '172' })).notes).toHaveLength(1)
  })

  it('vult niets in zonder kolom per 100', () => {
    const result = parseLabel(JSON.stringify({ per_100: null, fat: '3' }))
    expect(result.values).toEqual({})
    expect(result.basis).toBeUndefined()
    expect(result.notes).toHaveLength(1)
  })

  it('geeft niets bij een antwoord zonder JSON', () => {
    expect(parseLabel('Sorry, I cannot read this.')).toEqual({ values: {}, notes: [] })
  })
})
