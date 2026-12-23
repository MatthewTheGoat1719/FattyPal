import { describe, expect, it } from 'vitest'
import { convert, decode, KEEP, problem, withoutEstimates } from './winkel-convert.mjs'

const row = (over = {}) => ({
  ...Object.fromEntries(KEEP.map((name) => [name, ''])),
  code: '8710400000001', product_name: 'Pindakaas', brands: 'Albert Heijn, albert heijn', quantity: '350 g', last_modified_t: '1766448000',
  serving_size: '15 g', serving_quantity: '15', 'energy-kcal_100g': '640', 'energy-kj_100g': '2650', fat_100g: '54', 'saturated-fat_100g': '8',
  carbohydrates_100g: '12', sugars_100g: '6', fiber_100g: '7', proteins_100g: '22', salt_100g: '0.5', magnesium_100g: '0.17', ...over,
})

describe('winkellijst', () => {
  it('zet een kloppend product om', () => {
    expect(convert(row()).line.split('\t')).toEqual([
      '8710400000001', 'Pindakaas', 'albert heijn', 'a', '2025-12', '', '15', '640', '54', '8', '12', '6', '7', '22', '0.5', 'magnesium=0.17',
    ])
  })

  it('laat onbekend leeg en telt drank per ml', () => {
    const cells = convert(row({ quantity: '1 l', serving_size: '15 g', fiber_100g: '' })).line.split('\t')
    expect(cells[5]).toBe('ml')
    // Een portie in gram past niet bij ml.
    expect(cells[6]).toBe('')
    expect(cells[12]).toBe('')
  })

  it('weigert waarden die niet kunnen kloppen', () => {
    const good = { kcal: 640, fat: 54, carbs: 12, protein: 22, fiber: 7 }
    expect(problem(good)).toBeUndefined()
    expect(problem({ ...good, kcal: undefined })).toBe('onvolledig')
    expect(problem({ ...good, kcal: 2650 })).toBe('kcal boven 900')
    expect(problem({ ...good, kcal: 150 })).toBe('kcal past niet bij de waarden')
    expect(problem({ ...good, sugars: 20 })).toBe('suikers boven koolhydraten')
    expect(problem({ ...good, satFat: 60 })).toBe('verzadigd boven vet')
    expect(problem({ kcal: 500, fat: 30, carbs: 60, protein: 40 })).toBe('samen meer dan 100 g')
  })

  it('laat alcohol, zoetstof en water toe', () => {
    expect(problem({ kcal: 43, fat: 0, carbs: 3.3, protein: 0.4, alcohol: 5 })).toBeUndefined()
    expect(problem({ kcal: 240, fat: 0, carbs: 99, protein: 0, polyols: 99 })).toBeUndefined()
    expect(problem({ kcal: 0, fat: 0, carbs: 0, protein: 0 })).toBeUndefined()
  })

  it('laat schattingen van Open Food Facts weg', () => {
    const guess = { starch_100g: '0.1', selenium_100g: '0.00001', copper_100g: '0.0001', states_tags: 'en:nutrition-facts-completed' }
    // Etiket met een schatting erbij: de etiketwaarden blijven, de rest is onbekend.
    const label = withoutEstimates(row({ ...guess, fiber_100g: '2.19035' }))
    expect(label).toMatchObject({ fat_100g: '54', salt_100g: '0.5', fiber_100g: '', magnesium_100g: '' })
    expect(withoutEstimates(row({ ...guess, fiber_100g: '0' })).fiber_100g).toBe('')
    expect(withoutEstimates(row({ ...guess, salt_100g: '0.345' })).salt_100g).toBe('')
    // Geen etiket ingevuld: niets is zeker.
    expect(convert(row({ ...guess, states_tags: 'en:nutrition-facts-to-be-completed' })).reason).toBe('onvolledig')
    expect(convert(row({ ...guess, fat_100g: '54.1234', proteins_100g: '22.5678' })).reason).toBe('onvolledig')
    expect(withoutEstimates(row())).toEqual(row())
  })

  it('leest HTML-codes in namen', () => {
    expect(decode('M&amp;M\\&#039;s  &quot;mini&quot;')).toBe('M&M\'s "mini"')
  })
})
