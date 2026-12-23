import { useDeferredValue, useState } from 'react'
import { Skeleton } from './Skeleton'
import { dateLabel } from '../domain/dates'
import { entryNutrients, type LogEntry, type Meal } from '../domain/log'
import { relog } from '../domain/repeat'
import { looksLikeSentence } from '../domain/sentence'
import { quantityText } from '../lib/quantity'
import type { Nutrients } from '../domain/product'
import { SOURCE_LABELS, STATE_LABELS, type Product } from '../domain/product'
import { searchProducts } from '../domain/search'
import { FoodName } from './FoodName'
import { Thumb } from './photos'
import { formatNumber } from '../lib/number'
import { Glide } from './Glide'
import { Icon } from './Icons'
import { MealMenu } from './MealMenu'

interface Props {
  date: string
  meal: Meal
  onMeal: (meal: Meal) => void
  products: Product[] | undefined
  bls: Product[] | undefined
  /** Toegevoegd door anderen. */
  shared: Product[]
  /** Producten die eerder zijn gegeten. */
  used: ReadonlySet<string>
  favorites: Product[]
  recent: Product[]
  onOpen: (product: Product) => void
  onScan: () => void
  onNew: () => void
  onSentence: (text: string) => void
  /** De vorige keer dat je dit at. */
  previous: (id: string) => LogEntry | undefined
  /** Dezelfde portie als vorige keer, zonder tussenscherm. */
  onQuick: (product: Product) => void
}

const TABS = { recent: 'Recent', favorites: 'Favorieten', own: 'Eigen', friends: 'Vrienden' } as const
const EMPTY = {
  recent: 'Nog niets gegeten. Zoek hierboven of scan een barcode.',
  favorites: 'Nog geen favorieten. Tik bij een product op het hartje.',
  own: 'Nog geen eigen producten.',
  friends: 'Nog niets van vrienden. Hun eigen producten en recepten verschijnen hier.',
}

const MACROS = [
  ['carbs', 'koolhydraten'],
  ['protein', 'eiwit'],
  ['fat', 'vet'],
] as const

/** Koolhydraten, eiwit en vet in hun eigen kleur. */
function Macros({ values }: { values: Nutrients }) {
  return (
    <span className="macrodots">
      {MACROS.map(([key, label]) => (
        <span key={key} className={key}>
          <span className="sr">{label} </span>
          {values[key] ? `${values[key].complete ? '' : '≥ '}${formatNumber(values[key].amount, 0)} g` : '?'}
        </span>
      ))}
    </span>
  )
}

/** Het venster om eten toe te voegen. */
export function AddFood(props: Props) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<keyof typeof TABS>(props.recent.length ? 'recent' : 'own')
  // Typen blijft vlot: zoeken mag een tel achterlopen.
  const wanted = useDeferredValue(query)
  const searching = wanted.trim() !== ''
  const found = searching ? searchProducts([...(props.products ?? []), ...(props.bls ?? [])], wanted, props.used) : []
  const theirs = searching ? searchProducts(props.shared, wanted, props.used) : []
  const lists = { recent: props.recent, favorites: props.favorites, own: props.products ?? [], friends: props.shared }

  /** Wat er met de plusknop bij komt, met de waarden van nu. */
  const again = (p: Product) => {
    const last = props.previous(p.id)
    return last && relog(last, p, { id: '', date: props.date, meal: props.meal, createdAt: '' })
  }
  const isSentence = looksLikeSentence(query)

  const list = (items: Product[]) => (
    <ul className="foods">
      {items.map((p) => {
        const next = again(p)
        const values = next ? entryNutrients(next) : p.nutrients
        const energy = values.energy
        return (
          <li key={p.id} className={next ? 'quickrow' : undefined}>
            <button onClick={() => props.onOpen(p)}>
              <Thumb id={p.id} fallback={p.photo} />
              <span>
                <FoodName name={p.name} used={props.used.has(p.id)} />
                <small>
                  {[p.brand, p.recipe ? 'Recept' : p.state !== 'na' && STATE_LABELS[p.state], p.sharedBy ? `van ${p.sharedBy}` : SOURCE_LABELS[p.source]]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                <Macros values={values} />
              </span>
              <small className="per">
                <b>{energy ? `${energy.complete ? '' : '≥ '}${formatNumber(energy.amount, 0)}` : '?'}</b>
                kcal
                <span>{next ? quantityText(next) : `100 ${p.basis}`}</span>
              </small>
            </button>
            {next && (
              <button className="round" aria-label={`${p.name}, ${quantityText(next)} toevoegen`} onClick={() => props.onQuick(p)}>
                <Icon name="plus" />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )

  return (
    <>
      <div className="addhead">
        <h2>
          Toevoegen
          <small>{dateLabel(props.date)}</small>
        </h2>
        <MealMenu meal={props.meal} onMeal={props.onMeal} />
      </div>

      <form
        className="searchrow"
        onSubmit={(e) => {
          e.preventDefault()
          if (isSentence) props.onSentence(query.trim())
          else (document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Zoek product of typ wat je at"
            placeholder="Zoek of typ wat je at"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </form>
      {!searching && (
        <div className="addways">
          <button type="button" className="scan" onClick={props.onScan}>
            <Icon name="scan" />
            Scan barcode
          </button>
          <button type="button" className="label" onClick={props.onNew}>
            <Icon name="label" />
            Lees etiket
          </button>
        </div>
      )}
      {isSentence && (
        <button type="button" className="wide readsentence" onClick={() => props.onSentence(query.trim())}>
          Lees als zin: “{query.trim()}”
        </button>
      )}

      {searching ? (
        <>
          {theirs.length > 0 && (
            <>
              <h3>Toegevoegd door vrienden</h3>
              {list(theirs.slice(0, 5))}
              {found.length > 0 && <h3>Overig</h3>}
            </>
          )}
          {found.length > 0 && list(found.slice(0, 60))}
          {found.length > 60 && <p className="muted">{found.length - 60} meer. Typ een extra woord.</p>}
          {found.length === 0 && theirs.length === 0 && (props.bls ? <p className="muted">Niets gevonden.</p> : <Skeleton />)}
        </>
      ) : (
        <>
          <Glide className="segments four">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => (
              <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
                {TABS[key]}
              </button>
            ))}
          </Glide>
          {lists[tab].length > 0 ? list(lists[tab]) : <p className="muted">{EMPTY[tab]}</p>}
        </>
      )}

      {searching && (
        <button className="wide" onClick={props.onNew}>
          Staat het er niet bij? Nieuw product
        </button>
      )}
    </>
  )
}
