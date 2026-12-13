import { useState } from 'react'
import { isSub, MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import { SOURCE_LABELS, STATE_LABELS, type PrepState, type Product } from '../domain/product'
import { emptyForm, formFromProduct, productFromForm, type ProductForm } from '../domain/productForm'

import { PhotoField, usePhotos } from './photos'
import { LabelReader } from './LabelReader'
import { CLOUD } from '../cloud/config'
import { LABEL_KEYS, type LabelResult } from '../domain/label'

interface Props {
  product?: Product
  /** Vooraf ingevuld na een scan zonder resultaat. */
  barcode?: string
  /** De foto komt apart mee, niet in het product. */
  onSave: (product: Product, photo: string | undefined) => void
  onDelete: (id: string) => void
  onCancel: () => void
}

export function ProductFormScreen({ product, barcode, onSave, onDelete, onCancel }: Props) {
  const [form, setForm] = useState<ProductForm>(() => (product ? formFromProduct(product) : { ...emptyForm(), barcode: barcode ?? '' }))
  const photos = usePhotos()
  const [photo, setPhoto] = useState(() => product && (photos.get(product.id) ?? product.photo))
  const [errors, setErrors] = useState<string[]>([])
  const [warned, setWarned] = useState<string[]>([])
  // BLS en Open Food Facts komen hier alleen als nieuwe, eigen kopie.
  const existing = product?.source === 'own' ? product : undefined

  const change = (changes: Partial<ProductForm>) => {
    setForm((current) => ({ ...current, ...changes }))
    setWarned([])
  }

  /** Wat van het etiket is gelezen; bij nakijken blijft het bovenaan staan. */
  const [read, setRead] = useState<string[]>()

  function fill({ basis, values, notes }: LabelResult) {
    if (Object.keys(values).length === 0) {
      setRead(notes.length > 0 ? notes : ['Er is niets gelezen. Maak de foto recht en scherp, of typ de waarden over.'])
      return
    }
    if (LABEL_KEYS.some((key) => form.nutrients[key]?.trim()) && !confirm('De ingevulde voedingswaarden vervangen door die van de foto?')) return
    // Wat niet gelezen is wordt leeg, zodat oud en nieuw niet door elkaar staan.
    const nutrients = { ...form.nutrients }
    for (const key of LABEL_KEYS) nutrients[key] = values[key] ?? ''
    change({ nutrients, basis: basis ?? form.basis })
    setRead(['Ingevuld vanaf de foto. Controleer elke waarde met het etiket; lege velden zijn niet gelezen.', ...notes])
  }

  const changePortion = (index: number, changes: Partial<ProductForm['portions'][number]>) =>
    change({ portions: form.portions.map((p, i) => (i === index ? { ...p, ...changes } : p)) })

  function submit() {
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
    onSave(result.product, photo)
  }

  const nutrientField = (key: NutrientKey) => (
    <label key={key} className={isSub(key) ? 'row sub' : 'row'}>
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
        submit()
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
      <h2>{existing ? 'Product bewerken' : 'Nieuw product'}</h2>
      {existing && <p className="muted">Bron: {SOURCE_LABELS[existing.source]}</p>}
      {product && !existing && (
        <p className="muted">Kopie van {SOURCE_LABELS[product.source]}. Na bewaren is de bron eigen invoer.</p>
      )}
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

      <PhotoField photo={photo} onChange={setPhoto} />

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

      {CLOUD && <LabelReader onRead={fill} />}

      <h3>Per 100 {form.basis}</h3>
      <p className="muted">Laat leeg wat niet op het etiket staat. Vul alleen 0 in als er 0 staat.</p>
      {read && (
        <div className="warnings" role="status">
          {read.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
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

      {existing && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (confirm(`"${existing.name}" verwijderen?`)) onDelete(existing.id)
          }}
        >
          Verwijder product
        </button>
      )}
    </form>
  )
}
