import { describe, expect, it } from 'vitest'
import { emptyForm, formFromProduct, productFromForm, type ProductForm } from './productForm'

const form = (changes: Partial<ProductForm>): ProductForm => ({ ...emptyForm(), name: 'Kwark', ...changes })
const save = (changes: Partial<ProductForm>) => productFromForm(form(changes), 'id1', '2026-12-13T12:00:00Z')

function product(changes: Partial<ProductForm>) {
  const result = save(changes)
  if (!result.ok) throw new Error(result.errors.join(' '))
  return result
}

describe('productFromForm', () => {
  it('leest kommagetallen; leeg is onbekend en 0 is 0', () => {
    const { nutrients } = product({ nutrients: { protein: '8,5', sugars: '0', fiber: '' } }).product
    expect(nutrients.protein?.amount).toBe(8.5)
    expect(nutrients.sugars?.amount).toBe(0)
    expect(nutrients.fiber).toBeUndefined()
    expect(nutrients.salt).toBeUndefined()
  })

  it('weigert ongeldige invoer in plaats van er 0 van te maken', () => {
    expect(save({ nutrients: { fat: '<0,5' } }).ok).toBe(false)
    expect(save({ name: ' ' }).ok).toBe(false)
    expect(save({ density: '0' }).ok).toBe(false)
    expect(save({ portions: [{ name: 'snee', amount: '' }] }).ok).toBe(false)
  })

  it('vult zout of natrium aan', () => {
    expect(product({ nutrients: { sodium: '400' } }).product.nutrients.salt?.amount).toBe(1)
    expect(product({ nutrients: { salt: '1,2' } }).product.nutrients.sodium?.amount).toBe(480)
  })

  it('waarschuwt bij onmogelijke waarden', () => {
    expect(product({ nutrients: { carbs: '3', sugars: '4' } }).warnings).toHaveLength(1)
    expect(product({ nutrients: { energy: '1500' } }).warnings).toHaveLength(1)
    expect(product({ nutrients: { carbs: '4', sugars: '3' } }).warnings).toHaveLength(0)
  })

  it('geeft bij opnieuw bewerken dezelfde waarden terug', () => {
    const first = product({
      density: '1,03',
      nutrients: { protein: '8,25', salt: '0,1' },
      portions: [{ name: 'schaaltje', amount: '150,5' }],
    }).product
    expect(product(formFromProduct(first)).product).toEqual(first)
  })

  it('past natrium aan als zout later wordt gecorrigeerd', () => {
    const first = product({ nutrients: { salt: '1,2' } }).product
    const edit = formFromProduct(first)
    edit.nutrients.salt = '2'
    expect(product(edit).product.nutrients.sodium?.amount).toBe(800)
  })
})
