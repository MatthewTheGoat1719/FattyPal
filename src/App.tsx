import { Fragment, lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { db, latestEntries, listEntries, listFavorites, listProducts, loggedDates, saveGoals } from './db'
import { addDays, today, weekOf } from './domain/dates'
import { nevoToProduct, type NevoFood } from './domain/nevo'
import type { Goal } from './domain/goals'
import type { LogEntry, Meal } from './domain/log'
import type { Product } from './domain/product'
import { backupDue, LAST_BACKUP_KEY } from './domain/reminder'
import { recentEntries, relog } from './domain/repeat'
import { AddSheet } from './ui/AddSheet'
import { AmountScreen } from './ui/AmountScreen'
import { DayScreen } from './ui/DayScreen'
import { DetailsScreen } from './ui/DetailsScreen'
import { GoalsScreen } from './ui/GoalsScreen'
import { Icon, type IconName } from './ui/Icons'
import { ProductFormScreen } from './ui/ProductFormScreen'
import { ProductList } from './ui/ProductList'
import { ProductView } from './ui/ProductView'
import { RecipeScreen } from './ui/RecipeScreen'
import { SettingsScreen } from './ui/SettingsScreen'

// Pas laden bij het scannen; de barcodelezer is groot.
const ScanScreen = lazy(() => import('./ui/ScanScreen'))

const TABS = { day: 'Vandaag', products: 'Producten', goals: 'Doelen', settings: 'Meer' } as const
type Tab = keyof typeof TABS
const TAB_ICONS: Record<Tab, IconName> = { day: 'today', products: 'food', goals: 'goals', settings: 'more' }

interface Target {
  date: string
  meal: Meal
}

type Screen =
  | { name: Tab }
  | { name: 'details' }
  | { name: 'productForm'; product?: Product; target?: Target; barcode?: string }
  | { name: 'scan'; target?: Target }
  | { name: 'view'; product: Product }
  | { name: 'recipe'; product?: Product }
  | { name: 'pick'; target: Target }
  | { name: 'amount'; target: Target; product?: Product; entry?: LogEntry; previous?: LogEntry }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'day' })
  // null = vandaag, zodat de app na middernacht vanzelf meeschuift.
  const [pickedDate, setPickedDate] = useState<string | null>(null)
  const [now, setNow] = useState(today)
  const date = pickedDate ?? now
  const [products, setProducts] = useState<Product[]>()
  const [day, setDay] = useState<{ date: string; entries: LogEntry[]; before: LogEntry[] }>()
  const [history, setHistory] = useState<LogEntry[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [goals, setGoals] = useState<Goal[]>()
  const [nevo, setNevo] = useState<Product[]>()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [note, setNote] = useState<{ date: string; text: string }>()
  const [logged, setLogged] = useState<string[]>([])
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let current = true
    Promise.all([
      listProducts(),
      listEntries(date),
      listEntries(addDays(date, -1)),
      db.goals.toArray(),
      latestEntries(),
      listFavorites(),
      db.notes.get(date),
      loggedDates(weekOf(date)[0], weekOf(date)[6]),
    ])
      .then(([p, entries, before, g, latest, f, n, days]) => {
        if (!current) return
        setProducts(p)
        setDay({ date, entries, before })
        setGoals(g)
        setHistory(latest)
        setFavorites(f)
        setNote({ date, text: n?.text ?? '' })
        setLogged(days)
      })
      .catch(() => setError('De opslag op dit toestel kan niet worden gelezen.'))
    return () => {
      current = false
    }
  }, [date, version])

  useEffect(() => {
    // Vraag iOS om de opgeslagen gegevens niet zomaar op te ruimen.
    void navigator.storage?.persist?.()
    const wake = () => setNow(today())
    document.addEventListener('visibilitychange', wake)
    return () => document.removeEventListener('visibilitychange', wake)
  }, [])

  useEffect(() => {
    fetch('/nevo.json')
      .then((response) => response.json())
      .then((data: { version: string; foods: NevoFood[] }) =>
        setNevo(data.foods.map((food) => nevoToProduct(food, data.version))),
      )
      .catch(() => setError('NEVO kon niet worden geladen. Open de app een keer met internet.'))
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const go = (next: Screen) => {
    setError('')
    setScreen(next)
  }

  /** Voert een wijziging uit; bij een fout blijft het scherm staan. */
  async function store(action: () => Promise<unknown>, next: Screen) {
    try {
      await action()
    } catch {
      setError('Opslaan is niet gelukt. Er is niets veranderd.')
      return
    }
    reload()
    go(next)
  }

  const entries = day?.date === date ? day.entries : undefined

  const view = (product: Product) =>
    go({ name: product.recipe ? 'recipe' : product.source === 'own' ? 'productForm' : 'view', product })

  // Nieuw id: het product van de bron zelf blijft ongewijzigd.
  const copyOf = (product: Product): Product => ({ ...product, id: crypto.randomUUID() })

  const findProduct = (id: string) => products?.find((p) => p.id === id) ?? nevo?.find((p) => p.id === id)
  const recent = recentEntries(history)
  const previousOf = (id: string) => recent.find((e) => e.productId === id)

  async function toggleFavorite(id: string, favorite: boolean) {
    try {
      await (favorite ? db.favorites.put({ id }) : db.favorites.delete(id))
      reload()
    } catch {
      setError('Opslaan is niet gelukt. Er is niets veranderd.')
    }
  }

  function copyMeal(items: LogEntry[], meal: Meal) {
    const start = Date.now()
    // Elke regel een milliseconde later, zodat de volgorde gelijk blijft.
    const copies = items.map((item, i) =>
      relog(item, findProduct(item.productId), {
        id: crypto.randomUUID(),
        date,
        meal,
        createdAt: new Date(start + i).toISOString(),
      }),
    )
    void store(() => db.entries.bulkAdd(copies), { name: 'day' })
  }

  function content() {
    switch (screen.name) {
      case 'day':
        return (
          <DayScreen
            date={date}
            entries={entries}
            note={note?.date === date ? note.text : ''}
            logged={logged}
            onNote={(text) =>
              void store(() => (text ? db.notes.put({ date, text }) : db.notes.delete(date)), { name: 'day' })
            }
            goals={goals ?? []}
            onDate={(next) => setPickedDate(next === today() ? null : next)}
            onAdd={(meal) => go({ name: 'pick', target: { date, meal } })}
            onOpen={(entry) => go({ name: 'amount', target: entry, entry })}
            onDetails={() => go({ name: 'details' })}
            previousDay={day?.date === date ? day.before : []}
            onCopy={copyMeal}
            backupDue={backupDue(
              localStorage.getItem(LAST_BACKUP_KEY),
              history.map((e) => e.date).sort()[0],
              now,
            )}
            onSettings={() => go({ name: 'settings' })}
            onGoals={() => go({ name: 'goals' })}
          />
        )
      case 'details':
        return (
          <DetailsScreen date={date} entries={entries ?? []} goals={goals ?? []} onBack={() => go({ name: 'day' })} />
        )
      case 'products':
        return (
          <ProductList
            products={products}
            nevo={nevo}
            onAdd={() => go({ name: 'productForm' })}
            onAddRecipe={() => go({ name: 'recipe' })}
            onOpen={view}
            onScan={() => go({ name: 'scan' })}
          />
        )
      case 'goals':
        return goals ? <GoalsScreen goals={goals} onSave={(next) => store(() => saveGoals(next), { name: 'day' })} /> : null
      case 'settings':
        return <SettingsScreen onRestored={reload} />
      case 'pick': {
        const { target } = screen
        return (
          <ProductList
            title="Kies een product"
            products={products}
            nevo={nevo}
            onBack={() => go({ name: 'day' })}
            onAdd={() => go({ name: 'productForm', target })}
            onOpen={(product) => go({ name: 'amount', target, product, previous: previousOf(product.id) })}
            shortcuts={[
              {
                title: 'Favorieten',
                items: favorites.map(findProduct).filter((p): p is Product => Boolean(p)),
              },
              {
                title: 'Recent gegeten',
                // Is het product verwijderd, dan staat het hier niet meer.
                items: recent.map((e) => findProduct(e.productId)).filter((p): p is Product => Boolean(p)),
              },
            ]}
            onScan={() => go({ name: 'scan', target })}
          />
        )
      }
      case 'amount': {
        const { entry, product, target, previous } = screen
        const id = entry?.productId ?? product!.id
        return (
          <AmountScreen
            previous={previous ?? previousOf(id)}
            favorite={favorites.includes(id)}
            onFavorite={toggleFavorite}
            target={target}
            product={product}
            entry={entry}
            onCancel={() => go(entry ? { name: 'day' } : { name: 'pick', target })}
            onSave={(next) => store(() => db.entries.put(next), { name: 'day' })}
            onDelete={(id) => store(() => db.entries.delete(id), { name: 'day' })}
            onCorrect={(source) => go({ name: 'productForm', product: copyOf(source), target })}
          />
        )
      }
      case 'recipe':
        return (
          <RecipeScreen
            product={screen.product}
            products={products ?? []}
            nevo={nevo}
            onSaveProduct={async (product) => {
              await db.products.put(product)
              reload()
            }}
            onSave={(product) => store(() => db.products.put(product), { name: 'products' })}
            onDelete={(id) => store(() => db.products.delete(id), { name: 'products' })}
            onBack={() => go({ name: 'products' })}
          />
        )
      case 'view':
        return (
          <ProductView
            product={screen.product}
            favorite={favorites.includes(screen.product.id)}
            onFavorite={toggleFavorite}
            onBack={() => go({ name: 'products' })}
            onCopy={() => go({ name: 'productForm', product: copyOf(screen.product) })}
            onDelete={(id) => store(() => db.products.delete(id), { name: 'products' })}
          />
        )
      case 'scan': {
        const { target } = screen
        const found = (product: Product) => {
          const next: Screen = target
            ? { name: 'amount', target, product }
            : { name: product.recipe ? 'recipe' : product.source === 'own' ? 'productForm' : 'view', product }
          // Gegevens van Open Food Facts bewaren, zodat ze ook zonder internet werken.
          if (product.source === 'off') void store(() => db.products.put(product), next)
          else go(next)
        }
        return (
          <Suspense fallback={<p>Camera starten…</p>}>
            <ScanScreen
              products={products ?? []}
              onFound={found}
              onCreate={(barcode) => go({ name: 'productForm', target, barcode })}
              onBack={() => go(target ? { name: 'pick', target } : { name: 'products' })}
            />
          </Suspense>
        )
      }
      case 'productForm': {
        const { target, product, barcode } = screen
        const back: Screen = target ? { name: 'pick', target } : { name: 'products' }
        return (
          <ProductFormScreen
            product={product}
            barcode={barcode}
            onCancel={() => go(back)}
            onSave={(next) =>
              store(() => db.products.put(next), target ? { name: 'amount', target, product: next } : back)
            }
            onDelete={(id) => store(() => db.products.delete(id), back)}
          />
        )
      }
    }
  }

  const tabs = screen.name in TABS

  return (
    <main className={tabs ? 'with-tabs' : undefined}>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {content()}
      {tabs && (
        <nav>
          {(Object.keys(TABS) as Tab[]).map((tab, index) => (
            <Fragment key={tab}>
              {index === 2 && (
                <button className="add" aria-label="Eten toevoegen" onClick={() => setAdding(true)}>
                  <Icon name="plus" />
                </button>
              )}
              <button aria-current={screen.name === tab ? 'page' : undefined} onClick={() => go({ name: tab })}>
                <Icon name={TAB_ICONS[tab]} />
                {TABS[tab]}
              </button>
            </Fragment>
          ))}
        </nav>
      )}
      {adding && (
        <AddSheet
          date={date}
          onClose={() => setAdding(false)}
          onPick={(meal) => {
            setAdding(false)
            go({ name: 'pick', target: { date, meal } })
          }}
          onScan={(meal) => {
            setAdding(false)
            go({ name: 'scan', target: { date, meal } })
          }}
        />
      )}
    </main>
  )
}
