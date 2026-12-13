import { useState } from 'react'
import { MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type PrepState, type Product } from '../domain/product'
import { emptyForm, formFromProduct, productFromForm, type ProductForm } from '../domain/productForm'

interface Props {
  product?: Product
  onSave: (product: Product) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onCancel: () => void
}

export function ProductFormScreen({ product, onSave, onDelete, onCancel }: Props) {
  const [form, setForm] = useState<ProductForm>(() => (product ? formFromProduct(product) : emptyForm()))
  const [errors, setErrors] = useState<string[]>([])
  const [warned, setWarned] = useState<string[]>([])

  const change = (changes: Partial<ProductForm>) => {
    setForm((current) => ({ ...current, ...changes }))
    setWarned([])
  }

  const changePortion = (index: number, changes: Partial<ProductForm['portions'][number]>) =>
    change({ portions: form.portions.map((p, i) => (i === index ? { ...p, ...changes } : p)) })

  async function submit() {
    const result = productFromForm(form, product?.id ?? crypto.randomUUID(), new Date().toISOString())
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors([])
    // Eerst tonen; een tweede keer op Bewaren slaat toch op.
    if (result.warnings.length > 0 && warned.join() !== result.warnings.join()) {
      setWarned(result.warnings)
      return
    }
    try {
      await onSave(result.product)
    } catch {
      setErrors(['Opslaan is niet gelukt. Er is niets bewaard.'])
    }
  }

  const nutrientField = (key: NutrientKey) => (
    <label key={key} className="row">
      <span>
        {NUTRIENTS[key].label} ({NUTRIENTS[key].unit})
      </span>
      <input
        inputMode="decimal"
        placeholder="onbekend"
        value={form.nutrients[key] ?? ''}
        onChange={(e) => change({ nutrients: { ...form.nutrients, [key]: e.target.value } })}
      />
    </label>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <header>
        <button type="button" onClick={onCancel}>
          Annuleer
        </button>
        <button type="submit" className="primary">
          Bewaar
        </button>
      </header>
      <h2>{product ? 'Product bewerken' : 'Nieuw product'}</h2>
      {product && <p className="muted">Bron: {SOURCE_LABELS[product.source]}</p>}
      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      {warned.length > 0 && (
        <div className="warnings" role="alert">
          {warned.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
          <p>Controleer het etiket. Klopt het toch, tik dan nog eens op Bewaar.</p>
        </div>
      )}

      <div className="card">
        <label>
          Naam
          <input value={form.name} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label>
          Merk
          <input value={form.brand} onChange={(e) => change({ brand: e.target.value })} />
        </label>
        <label>
          Barcode
          <input inputMode="numeric" value={form.barcode} onChange={(e) => change({ barcode: e.target.value })} />
        </label>
        <label className="row">
          <span>Rauw of bereid</span>
          <select value={form.state} onChange={(e) => change({ state: e.target.value as PrepState })}>
            {Object.entries(STATE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="row">
          <span>Waarden per</span>
          <select value={form.basis} onChange={(e) => change({ basis: e.target.value as 'g' | 'ml' })}>
            <option value="g">100 g</option>
            <option value="ml">100 ml</option>
          </select>
        </label>
        <label className="row">
          <span>Dichtheid (g per ml)</span>
          <input
            inputMode="decimal"
            placeholder="onbekend"
            value={form.density}
            onChange={(e) => change({ density: e.target.value })}
          />
        </label>
      </div>

      <h3>Per 100 {form.basis}</h3>
      <p className="muted">Laat leeg wat niet op het etiket staat. Vul alleen 0 in als er 0 staat.</p>
      <div className="card">{MAIN_KEYS.map(nutrientField)}</div>
      <details>
        <summary>Meer voedingsstoffen</summary>
        <div className="card">{OTHER_KEYS.map(nutrientField)}</div>
      </details>

      <h3>Porties</h3>
      {form.portions.map((portion, index) => (
        <div key={index} className="portion">
          <input
            aria-label="Naam van de portie"
            placeholder="1 snee"
            value={portion.name}
            onChange={(e) => changePortion(index, { name: e.target.value })}
          />
          <input
            aria-label={`Hoeveelheid in ${form.basis}`}
            inputMode="decimal"
            placeholder={form.basis}
            value={portion.amount}
            onChange={(e) => changePortion(index, { amount: e.target.value })}
          />
          <button
            type="button"
            aria-label="Verwijder portie"
            onClick={() => change({ portions: form.portions.filter((_, i) => i !== index) })}
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => change({ portions: [...form.portions, { name: '', amount: '' }] })}>
        + Portie
      </button>

      {product && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (confirm(`"${product.name}" verwijderen?`)) void onDelete(product.id)
          }}
        >
          Verwijder product
        </button>
      )}
    </form>
  )
}
