import { lazy, Suspense, useState } from 'react'
import { nutrientsFor } from '../domain/calc'
import { baseAmountFor, snapshotOf, unitsFor } from '../domain/log'
import { isSub, MAIN_KEYS, NUTRIENTS, OTHER_KEYS, type NutrientKey } from '../domain/nutrients'
import type { Product } from '../domain/product'
import { recipeToProduct, recipeTotals, servingWeight, type Ingredient } from '../domain/recipe'
import { valueText } from '../lib/amount'
import { formatNumber, parseNumber } from '../lib/number'
import { ProductFormScreen } from './ProductFormScreen'
import { HoldButton } from './HoldButton'
import { ProductList } from './ProductList'
import { ScanWaiting } from './ScanWaiting'
import { ScreenHead } from './ScreenHead'
import { PhotoField, usePhotos } from './photos'

const ScanScreen = lazy(() => import('./ScanScreen'))

interface Props {
  /** Bij het bewerken van een bestaand recept. */
  product?: Product
  products: Product[]
  bls: Product[] | undefined
  used: ReadonlySet<string>
  /** Een nieuw ingrediënt (gescand of ingevoerd) ook als product bewaren. */
  onSaveProduct: (product: Product, photo?: string) => Promise<void>
  onSave: (product: Product, photo: string | undefined) => void
  onDelete: (id: string) => void
  onBack: () => void
}

type Step =
  | { name: 'edit' }
  | { name: 'pick' }
  | { name: 'scan' }
  | { name: 'create'; barcode?: string }
  | { name: 'amount'; food: Product }

const toInput = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','))

export function RecipeScreen({ used, product, products, bls, onSaveProduct, onSave, onDelete, onBack }: Props) {
  const [step, setStep] = useState<Step>({ name: 'edit' })
  const [name, setName] = useState(product?.name ?? '')
  const [ingredients, setIngredients] = useState<Ingredient[]>(product?.recipe?.ingredients ?? [])
  const [weight, setWeight] = useState(toInput(product?.recipe?.finalWeight))
  const [servings, setServings] = useState(toInput(product?.recipe?.servings ?? 1))
  const photos = usePhotos()
  const [photo, setPhoto] = useState(() => product && (photos.get(product.id) ?? product.photo))
  const [changed, setChanged] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  const go = (next: Step) => {
    setStep(next)
    window.scrollTo(0, 0)
  }

  async function keep(food: Product, picture?: string) {
    await onSaveProduct(food, picture)
    go({ name: 'amount', food })
  }

  if (step.name === 'pick') {
    return (
      <ProductList
        used={used}
        title="Kies een ingrediënt"
        products={products}
        bls={bls}
        onBack={() => go({ name: 'edit' })}
        onAdd={() => go({ name: 'create' })}
        onScan={() => go({ name: 'scan' })}
        onOpen={(food) => go({ name: 'amount', food })}
      />
    )
  }
  if (step.name === 'scan') {
    return (
      <Suspense fallback={<ScanWaiting onBack={() => go({ name: 'pick' })} />}>
        <ScanScreen
          products={products}
          onFound={(food) => (food.source === 'off' ? void keep(food) : go({ name: 'amount', food }))}
          onCreate={(barcode) => go({ name: 'create', barcode })}
          onBack={() => go({ name: 'pick' })}
        />
      </Suspense>
    )
  }
  if (step.name === 'create') {
    return (
      <ProductFormScreen
        barcode={step.barcode}
        onCancel={() => go({ name: 'pick' })}
        onSave={(food, picture) => void keep(food, picture)}
        onDelete={() => go({ name: 'pick' })}
      />
    )
  }
  if (step.name === 'amount') {
    return (
      <IngredientAmount
        food={step.food}
        onCancel={() => go({ name: 'pick' })}
        onAdd={(ingredient) => {
          setIngredients([...ingredients, ingredient])
          setChanged(true)
          go({ name: 'edit' })
        }}
      />
    )
  }

  const finalWeight = parseNumber(weight)
  const count = parseNumber(servings)
  const totals = recipeTotals(ingredients)
  const recipe = finalWeight && count ? { ingredients, finalWeight, servings: count } : undefined
  const result = recipe && recipeToProduct('', '', recipe, '')
  const perServing = result && nutrientsFor(result.nutrients, servingWeight(recipe))
  const ingredientGrams = ingredients.every((i) => i.basis === 'g') && ingredients.reduce((s, i) => s + i.amount, 0)

  function submit() {
    const wrong = [
      !name.trim() && 'Vul een naam in.',
      ingredients.length === 0 && 'Voeg minstens één ingrediënt toe.',
      !finalWeight && 'Vul het gewicht van het eindresultaat in.',
      !count && 'Vul het aantal porties in.',
    ].filter((w): w is string => Boolean(w))
    setErrors(wrong)
    if (wrong.length > 0 || !recipe) return
    onSave(recipeToProduct(product?.id ?? crypto.randomUUID(), name.trim(), recipe, new Date().toISOString()), photo)
  }

  const row = (key: NutrientKey) => (
    <tr key={key} className={isSub(key) ? 'sub' : undefined}>
      <th>{NUTRIENTS[key].label}</th>
      <td>{result ? valueText(key, result.nutrients[key]) : '–'}</td>
      <td>{perServing ? valueText(key, perServing[key]) : '–'}</td>
    </tr>
  )
  const table = (keys: NutrientKey[]) => (
    <table className="card">
      <thead>
        <tr>
          <th />
          <td>per 100 g</td>
          <td>per portie</td>
        </tr>
      </thead>
      <tbody>{keys.map(row)}</tbody>
    </table>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <header>
        <button
          type="button"
          onClick={() => {
            if (!changed || confirm('Wijzigingen in dit recept weggooien?')) onBack()
          }}
        >
          Annuleer
        </button>
        <button type="submit" className="primary">
          Bewaar
        </button>
      </header>
      <ScreenHead tone="recipe" title={product ? 'Recept bewerken' : 'Nieuw recept'}>
        <PhotoField
          photo={photo}
          onChange={(next) => {
            setPhoto(next)
            setChanged(true)
          }}
        />
      </ScreenHead>
      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      <div className="card">
        <label>
          Naam
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setChanged(true)
            }}
          />
        </label>
      </div>

      <h3>Ingrediënten</h3>
      <ul className="card list">
        {ingredients.map((ingredient, index) => (
          <li key={index} className="ingredient">
            <span>
              {ingredient.name}
              <small>
                {formatNumber(ingredient.quantity, 2)} {ingredient.unit === 'g' || ingredient.unit === 'ml' ? '' : '× '}
                {ingredient.unit}
                {ingredient.unit !== 'g' && ingredient.unit !== 'ml' && ` (${formatNumber(ingredient.amount)} ${ingredient.basis})`}
              </small>
            </span>
            <button
              type="button"
              aria-label={`Verwijder ${ingredient.name}`}
              onClick={() => {
                setIngredients(ingredients.filter((_, i) => i !== index))
                setChanged(true)
              }}
            >
              ✕
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="blue addrow" onClick={() => go({ name: 'pick' })}>
            + Ingrediënt
          </button>
        </li>
      </ul>

      <h3>Eindresultaat</h3>
      <div className="card">
        <label className="row">
          <span>Gewicht na bereiden (g)</span>
          <input
            inputMode="decimal"
            placeholder="weeg het"
            value={weight}
            onChange={(e) => {
              setWeight(e.target.value)
              setChanged(true)
            }}
          />
        </label>
        <label className="row">
          <span>Aantal porties</span>
          <input
            inputMode="decimal"
            value={servings}
            onChange={(e) => {
              setServings(e.target.value)
              setChanged(true)
            }}
          />
        </label>
        {ingredientGrams !== false && ingredientGrams > 0 && (
          <small>Ingrediënten samen: {formatNumber(ingredientGrams)} g.</small>
        )}
        {recipe && <small>Eén portie is {formatNumber(servingWeight(recipe))} g.</small>}
      </div>

      <h3>Voedingswaarde</h3>
      {table(MAIN_KEYS)}
      <details>
        <summary>Meer voedingsstoffen</summary>
        {table(OTHER_KEYS)}
      </details>
      {Object.values(totals).some((v) => !v.complete) && (
        <p className="muted">"Minstens" betekent: bij een ingrediënt is deze waarde onbekend.</p>
      )}

      {product && (
        <HoldButton question={`Recept "${product.name}" verwijderen?`} onConfirm={() => onDelete(product.id)}>
          Verwijder recept
        </HoldButton>
      )}
    </form>
  )
}

function IngredientAmount({
  food,
  onAdd,
  onCancel,
}: {
  food: Product
  onAdd: (ingredient: Ingredient) => void
  onCancel: () => void
}) {
  const [snapshot] = useState(() => snapshotOf(food))
  const units = unitsFor(snapshot)
  // Ingrediënten weeg je meestal: gram als dat kan.
  const [unit, setUnit] = useState(units.includes('g') ? 'g' : units[0])
  const [text, setText] = useState('')
  const quantity = parseNumber(text)
  const amount = quantity ? baseAmountFor(snapshot, quantity, unit) : undefined
  const energy = amount === undefined ? undefined : nutrientsFor(snapshot.per100, amount).energy

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (quantity && amount !== undefined) onAdd({ ...snapshot, quantity, unit, amount })
      }}
    >
      <header>
        <button type="button" onClick={onCancel}>
          Annuleer
        </button>
        <button type="submit" className="primary" disabled={amount === undefined}>
          Voeg toe
        </button>
      </header>
      <ScreenHead tone="recipe" title={food.name} />
      <div className="card">
        <label className="row">
          <span>Hoeveelheid</span>
          <input autoFocus inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="row">
          <span>Eenheid</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        {amount !== undefined && <small>{valueText('energy', energy)}</small>}
      </div>
    </form>
  )
}
