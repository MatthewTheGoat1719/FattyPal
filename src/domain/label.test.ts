import { describe, expect, it } from 'vitest'
import { parseLabel } from './label'

const answer = (values: object) => JSON.stringify({ column: 'per_100', unit: 'g', ...values })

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

  it('gooit niets weg als de kop van de kolom onleesbaar is, maar meldt het', () => {
    const result = parseLabel(answer({ column: 'unknown', unit: null, fat: '3' }))
    expect(result.values).toEqual({ fat: '3' })
    expect(result.basis).toBeUndefined()
    expect(result.notes).toHaveLength(1)
  })

  it('herkent de eenheid ook als "100 ml"', () => {
    const result = parseLabel(answer({ unit: '100 ml', fat: '3' }))
    expect(result).toEqual({ basis: 'ml', values: { fat: '3' }, notes: [] })
  })

  it('rekent een portie met bekend gewicht om naar 100 g', () => {
    const result = parseLabel(answer({ column: 'per_portion', portion_size: '30 g', energy_kcal: '120', fat: '4,5' }))
    expect(result.values).toEqual({ energy: '400', fat: '15' })
    expect(result.basis).toBe('g')
    expect(result.notes).toHaveLength(1)
  })

  it('vult niets in bij een portie zonder gewicht', () => {
    const result = parseLabel(answer({ column: 'per_portion', portion_size: null, fat: '3' }))
    expect(result.values).toEqual({})
    expect(result.notes).toHaveLength(1)
  })

  it('leest gecombineerde energie, duizendtallen en percentages', () => {
    const result = parseLabel(
      answer({ energy_kj: '1.555 kJ / 372 kcal', energy_kcal: '1.555 kJ / 372 kcal', fat: '7,0 g (10 %)', salt: '0,5 g 8%' }),
    )
    expect(result).toEqual({ basis: 'g', values: { energy: '372', fat: '7', salt: '0,5' }, notes: [] })
  })

  it('geeft niets bij een antwoord zonder JSON', () => {
    expect(parseLabel('Sorry, I cannot read this.')).toEqual({ values: {}, notes: [] })
  })
})
