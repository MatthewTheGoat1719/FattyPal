import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Failed } from './ui/Empty'
import { Skeleton } from './ui/Skeleton'
import { db, latestEntries, listEntries, listFavorites, listProducts, listPhotos, savePhoto, loggedDates, saveGoals, getBody, listWeights, saveBody, usedProductIds, listDrinks, getDrinkSettings, saveDrinkSettings, entryDates, listPhrases, listUnitWeights, pigDates } from './db'
import { addDays, today, weekOf } from './domain/dates'
import { blsToProduct, type BlsFood } from './domain/bls'
import { parseShop, type Shop } from './domain/shop'
import { ShopContext } from './ui/shop'
import type { Goal } from './domain/goals'
import { DEFAULT_SETTINGS, type Drink, type DrinkSettings } from './domain/drinks'
import { dayTotals, type LogEntry, type Meal } from './domain/log'
import type { Product } from './domain/product'
import { backupDue, LAST_BACKUP_KEY } from './domain/reminder'
import { recentEntries, relog, takeOver } from './domain/repeat'
import { streak } from './domain/streak'
import { adviceFor } from './domain/advice'
import { AddFood } from './ui/AddFood'
import { mealForHour } from './domain/meals'
import { AmountScreen } from './ui/AmountScreen'
import { DayScreen } from './ui/DayScreen'
import { DetailsScreen } from './ui/DetailsScreen'
import { GoalsScreen } from './ui/GoalsScreen'
import { Glide } from './ui/Glide'
import { MagneticButton } from './ui/MagneticButton'
import { Icon, type IconName } from './ui/Icons'
import { ProductFormScreen } from './ui/ProductFormScreen'
import { ProductList } from './ui/ProductList'
import { PigConfirm } from './ui/PigDay'
import { Popup } from './ui/Popup'
import { PushPrompt } from './ui/PushPrompt'
import { PhotosContext } from './ui/photos'
import { ProductView } from './ui/ProductView'
import { FriendsScreen } from './ui/FriendsScreen'
import { supabase } from './cloud/client'
import { useSession } from './cloud/useSession'
import { onTap, type TapTarget } from './lib/tapped'
import { OTHER_ACCOUNT, useSync } from './cloud/useSync'
import { forgetVault } from './cloud/vault'
import { FriendDay } from './ui/FriendDay'
import { RecipeScreen } from './ui/RecipeScreen'
import { ScanWaiting } from './ui/ScanWaiting'
import { SentenceScreen } from './ui/SentenceScreen'
import { AccountScreen } from './ui/AccountScreen'
import { WeightScreen } from './ui/WeightScreen'
import { Toast, type Notice } from './ui/Toast'
import type { Body, Weight } from './domain/body'

// Pas laden bij het scannen; de barcodelezer is groot.
const ScanScreen = lazy(() => import('./ui/ScanScreen'))

const TABS = { day: 'Vandaag', products: 'Producten', friends: 'Vrienden', account: 'Account' } as const
type Tab = keyof typeof TABS
const TAB_ICONS: Record<Tab, IconName> = { day: 'today', products: 'food', friends: 'friends', account: 'account' }

interface Target {
  date: string
  meal: Meal
}

type Screen =
  | { name: Tab; section?: 'backup' | 'sharing' }
  | { name: 'goals' }
  | { name: 'weight' }
  | { name: 'friend'; id: string; username: string; date?: string }
  | { name: 'details' }
  | { name: 'productForm'; product?: Product; target?: Target; barcode?: string }
  | { name: 'scan'; target?: Target }
  | { name: 'view'; product: Product; back?: Screen }
  | { name: 'recipe'; product?: Product }
  | { name: 'pick'; target: Target }
  | { name: 'sentence'; target: Target; text: string }
  | { name: 'amount'; target: Target; product?: Product; entry?: LogEntry; previous?: LogEntry }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'day' })
  // null = vandaag, zodat de app na middernacht vanzelf meeschuift.
  const [pickedDate, setPickedDate] = useState<string | null>(null)
  const [now, setNow] = useState(today)
  const date = pickedDate ?? now
  const [products, setProducts] = useState<Product[]>()
  const [day, setDay] = useState<{ date: string; entries: LogEntry[]; before: LogEntry[]; drinks: Drink[] }>()
  const [drinkSettings, setDrinkSettings] = useState<DrinkSettings>(DEFAULT_SETTINGS)
  const [history, setHistory] = useState<LogEntry[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [goals, setGoals] = useState<Goal[]>()
  const [bls, setBls] = useState<Product[]>()
  const [shop, setShop] = useState<Shop | null>()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  /** De opslag gaf ook na opnieuw proberen een fout. */
  const [unreadable, setUnreadable] = useState('')
  const retries = useRef(0)
  const [notice, setNotice] = useState<Notice>()
  const closeNotice = useCallback(() => setNotice(undefined), [])
  /** Waar je op het dagscherm stond toen je een venster opende. */
  const scrollBefore = useRef(0)
  const previousScreen = useRef<Screen>(screen)
  /** Het eerste scherm neemt het laadscherm naadloos over: dan niet laten invloeien. */
  const opening = useRef(true)
  const [logged, setLogged] = useState<string[]>([])
  const [allDates, setAllDates] = useState<string[]>([])
  const [phrases, setPhrases] = useState<ReadonlyMap<string, string>>(new Map<string, string>())
  const [unitWeights, setUnitWeights] = useState<ReadonlyMap<string, number>>(new Map<string, number>())
  const [used, setUsed] = useState<ReadonlySet<string>>(new Set<string>())
  const [weights, setWeights] = useState<Weight[]>([])
  const [body, setBody] = useState<Body>({})
  const [pigs, setPigs] = useState<string[]>([])
  const [pigAsk, setPigAsk] = useState(false)
  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const session = useSession()
  const [shared, setShared] = useState<Product[]>([])
  const [photos, setPhotos] = useState<ReadonlyMap<string, string>>(new Map<string, string>())
  // version verandert na elke wijziging in het dagboek.
  const syncStatus = useSync(session, version, reload)

  useEffect(() => {
    let current = true
    Promise.all([
      listProducts(),
      listEntries(date),
      listEntries(addDays(date, -1)),
      db.goals.toArray(),
      latestEntries(),
      listFavorites(),
      loggedDates(weekOf(date)[0], weekOf(date)[6]),
      listWeights(),
      getBody(),
      usedProductIds(),
      db.shared.toArray(),
      listPhotos(),
      listDrinks(date),
      getDrinkSettings(),
      entryDates(),
      listPhrases(),
      listUnitWeights(),
      pigDates(),
    ])
      .then(([p, entries, before, g, latest, f, days, w, b, u, others, pictures, drinks, settings, dates, words, perUnit, pigDays]) => {
        if (!current) return
        retries.current = 0
        setUnreadable('')
        setProducts(p)
        setDay({ date, entries, before, drinks })
        setDrinkSettings(settings)
        setGoals(g)
        setHistory(latest)
        setFavorites(f)
        setLogged(days)
        setAllDates(dates)
        setPhrases(words)
        setUnitWeights(perUnit)
        setWeights(w)
        setPigs(pigDays)
        setBody(b)
        setUsed(u)
        setPhotos(pictures)
        setShared(others.sort((a, b) => a.name.localeCompare(b.name, 'nl')))
      })
      .catch((problem: Error) => {
        if (!current) return
        // iOS raakt de verbinding met de opslag soms kwijt; opnieuw openen helpt dan meestal.
        if (retries.current < 2) {
          retries.current += 1
          db.close({ disableAutoOpen: false })
          setTimeout(reload, 400)
        } else setUnreadable(`${problem.name}: ${problem.message}`.split('\n')[0].slice(0, 120))
      })
    return () => {
      current = false
    }
  }, [date, version, reload])

  useEffect(() => {
    // De scanner alvast ophalen, dan opent hij straks zonder wachten.
    setTimeout(() => void import('./ui/ScanScreen'), 2000)
    // Vraag iOS om de opgeslagen gegevens niet zomaar op te ruimen.
    void navigator.storage?.persist?.()
    const wake = () => setNow(today())
    document.addEventListener('visibilitychange', wake)
    return () => document.removeEventListener('visibilitychange', wake)
  }, [])

  useEffect(() => {
    fetch('/bls.json')
      .then((response) => response.json())
      .then((data: { version: string; foods: BlsFood[] }) =>
        setBls(data.foods.map((food) => blsToProduct(food, data.version))),
      )
      .catch(() => setError('De voedingsdatabase kon niet worden geladen. Open de app een keer met internet.'))
  }, [])

  // Pas na de basis: de lijst is groot en niet nodig om te beginnen.
  useEffect(() => {
    if (!bls) return
    let current = true
    const timer = setTimeout(() => {
      fetch('/winkel.txt')
        .then((response) => (response.ok ? response.text() : Promise.reject(new Error('winkel'))))
        .then((text) => {
          if (current) setShop(parseShop(text))
        })
        // Zonder deze lijst werkt de rest gewoon; volgende keer opnieuw.
        .catch(() => current && setShop(null))
    }, 600)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [bls])

  /** Toevoegen gebeurt in een venster boven het dagscherm. */
  const isPopup = (s: Screen) =>
    s.name === 'pick' || s.name === 'sentence' || s.name === 'amount' || ((s.name === 'scan' || s.name === 'productForm') && !!s.target)
  const popup = isPopup(screen)

  useLayoutEffect(() => {
    const from = previousScreen.current
    previousScreen.current = screen
    // Onder een venster blijft het dagscherm staan waar je was, ook daarna.
    if (isPopup(screen)) return
    if (screen.name === 'day' && isPopup(from)) window.scrollTo(0, scrollBefore.current)
    else if (screen.name !== from.name) window.scrollTo(0, 0)
  }, [screen])

  const go = (next: Screen) => {
    setError('')
    if (!isPopup(next) && next.name !== 'day') opening.current = false
    if (!popup && isPopup(next)) scrollBefore.current = screen.name === 'day' ? window.scrollY : 0
    // Een venster eerst naar beneden laten schuiven, in plaats van het te laten verdwijnen.
    const box = document.querySelector<HTMLElement>('.popup')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (popup && !isPopup(next) && box && !still && !box.style.transform.includes('100%')) {
      // Niet nog eens op een knop kunnen tikken terwijl het wegschuift.
      box.style.pointerEvents = 'none'
      box.style.transition = 'transform 0.22s var(--ease)'
      box.style.transform = 'translateY(100%)'
      box.parentElement!.classList.add('closing')
      setTimeout(() => setScreen(next), 220)
    } else setScreen(next)
  }

  /** Een tweede tik op Vandaag springt naar de dag van vandaag. */
  function openTab(tab: Tab) {
    if (tab === 'day' && screen.name === 'day') {
      setPickedDate(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    go({ name: tab })
  }

  /** Voert een wijziging uit; bij een fout blijft het scherm staan. */
  async function store(action: () => Promise<unknown>, next: Screen) {
    try {
      await action()
    } catch {
      setError('Opslaan is niet gelukt. Er is niets veranderd.')
      return false
    }
    reload()
    go(next)
    return true
  }

  /** Voert een wijziging uit en meldt die onderaan, met een weg terug. */
  async function storeUndoable(action: () => Promise<unknown>, undo: () => Promise<unknown>, text: string) {
    if (!(await store(action, { name: 'day' }))) return
    setNotice({
      id: Date.now(),
      text,
      undo: () => void undo().then(reload, () => setError('Ongedaan maken is niet gelukt.')),
    })
  }

  const addEntries = (items: LogEntry[], action: () => Promise<unknown> = () => db.entries.bulkAdd(items)) =>
    storeUndoable(
      action,
      () => db.entries.bulkDelete(items.map((e) => e.id)),
      items.length === 1 ? `${items[0].name} toegevoegd` : `${items.length} producten toegevoegd`,
    )

  const deleteEntry = (entry: LogEntry) =>
    storeUndoable(
      () => db.entries.delete(entry.id),
      () => db.entries.add(entry),
      `${entry.name} gewist`,
    )

  /** Noemt deze dag een varkensdag, of haalt dat weg. Vrienden horen het via syncAll. */
  function setPig(on: boolean) {
    const pigDay = { date, createdAt: new Date().toISOString() }
    const add = () => db.pigs.put(pigDay)
    const remove = () => db.pigs.delete(date)
    setPigAsk(false)
    // De schandkaart staat bovenaan.
    if (on) window.scrollTo({ top: 0, behavior: 'smooth' })
    return on
      ? storeUndoable(add, remove, 'Knor! Genoteerd.')
      : storeUndoable(remove, add, 'Het varken is weg')
  }

  /** Een aangetikte melding opent waar die over gaat. */
  async function openTapped(target: TapTarget) {
    // Een half ingevuld formulier niet weggooien.
    if (['productForm', 'recipe', 'sentence'].includes(previousScreen.current.name)) return
    setPigAsk(false)
    if (target.to === 'friends') return go({ name: 'friends' })
    if (target.to === 'friend') {
      const { data } = await supabase().from('profiles').select('username').eq('id', target.id).maybeSingle()
      return go(data ? { name: 'friend', id: target.id, username: data.username, date: target.date } : { name: 'friends' })
    }
    const at = target.date ?? today()
    setPickedDate(at === today() ? null : at)
    go(target.to === 'add' ? { name: 'pick', target: { date: at, meal: target.meal } } : { name: 'day' })
  }
  const tapped = useRef(openTapped)
  useEffect(() => {
    tapped.current = openTapped
  })
  useEffect(() => onTap((target) => void tapped.current(target)), [])

  const entries = day?.date === date ? day.entries : undefined

  const view = (product: Product) =>
    go({ name: product.sharedBy ? 'view' : product.recipe ? 'recipe' : product.source === 'own' ? 'productForm' : 'view', product })

  // Nieuw id: het product van de bron zelf blijft ongewijzigd. De foto gaat mee.
  const copyOf = ({ sharedBy: _, ...product }: Product): Product => ({
    ...product,
    id: crypto.randomUUID(),
    photo: photos.get(product.id) ?? product.photo,
  })

  /** Product en foto samen opslaan; de foto staat in een eigen tabel. */
  const putProduct = ({ photo: _, ...product }: Product, photo: string | undefined) =>
    db.transaction('rw', db.products, db.photos, async () => {
      await db.products.put(product)
      await savePhoto(product.id, photo)
    })

  const findProduct = (id: string) => products?.find((p) => p.id === id) ?? shared.find((p) => p.id === id) ?? bls?.find((p) => p.id === id) ?? shop?.byId(id)
  /** Een winkelproduct dat je eet, wordt bewaard: dan blijft het vindbaar als de lijst verandert. */
  const saveEntry = (entry: LogEntry, product: Product | undefined) =>
    db.transaction('rw', db.entries, db.products, async () => {
      if (product?.source === 'off' && !(await db.products.get(product.id))) await db.products.put(product)
      await db.entries.put(entry)
    })
  const recent = recentEntries(history)
  const previousOf = (id: string) => recent.find((e) => e.productId === id)

  async function toggleFavorite(id: string, favorite: boolean) {
    try {
      await (favorite ? db.favorites.put({ id }) : db.favorites.delete(id))
      // Een winkelproduct bewaren, anders verdwijnt de favoriet als de lijst verandert.
      const listed = favorite && !products?.some((p) => p.id === id) ? shop?.byId(id) : undefined
      if (listed) await db.products.put(listed)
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
    void addEntries(copies)
  }

  function dayScreen() {
    return (
          <DayScreen
            date={date}
            entries={entries}
            starting={!products}
            logged={logged}
            streak={streak(allDates, now)}
            session={session}
            goals={goals ?? []}
            onDate={(next) => setPickedDate(next === today() ? null : next)}
            onAdd={(meal) => go({ name: 'pick', target: { date, meal } })}
            onOpen={(entry) => go({ name: 'amount', target: entry, entry })}
            onDetails={() => go({ name: 'details' })}
            previousDay={day?.date === date ? day.before : []}
            onCopy={copyMeal}
            drinks={day?.date === date ? day.drinks : []}
            drinkSettings={drinkSettings}
            onDrink={(drink) =>
              void storeUndoable(
                () => db.drinks.add(drink),
                () => db.drinks.delete(drink.id),
                `${drink.kind === 'water' ? 'Water' : 'Koffie'} toegevoegd`,
              )
            }
            onDelete={(entry) => void deleteEntry(entry)}
            pigs={pigs}
            onPig={() => setPigAsk(true)}
            onPigUndo={() => void setPig(false)}
            onDeleteDrink={(id) => void store(() => db.drinks.delete(id), { name: 'day' })}
            backupDue={backupDue(
              localStorage.getItem(LAST_BACKUP_KEY),
              history.map((e) => e.date).sort()[0],
              now,
            )}
            onSettings={() => go({ name: 'account', section: 'backup' })}
            onNoticed={reload}
          />
    )
  }

  function content() {
    switch (screen.name) {
      case 'day':
        return dayScreen()
      case 'friends':
        return (
          <FriendsScreen
            session={session}
            onSharing={() => go({ name: 'account', section: 'sharing' })}
            onOpen={(id, username) => go({ name: 'friend', id, username })}
          />
        )
      case 'friend':
        return (
          <FriendDay
            key={`${screen.id}-${screen.date}`}
            id={screen.id}
            startDate={screen.date}
            userId={session.userId ?? undefined}
            username={screen.username}
            shared={shared}
            onProduct={(product) => go({ name: 'view', product, back: screen })}
            onBack={() => go({ name: 'friends' })}
            onTake={async (items, to, meal) => {
              await db.entries.bulkAdd(takeOver(items, to, meal))
              reload()
            }}
          />
        )
      case 'details':
        return (
          <DetailsScreen date={date} entries={entries ?? []} goals={goals ?? []} advice={adviceFor(body, now)} onBack={() => go({ name: 'day' })} />
        )
      case 'products':
        return (
          <ProductList
            used={used}
            shared={shared}
            products={products}
            bls={bls}
            onAdd={() => go({ name: 'productForm' })}
            onAddRecipe={() => go({ name: 'recipe' })}
            onOpen={view}
            onScan={() => go({ name: 'scan' })}
          />
        )
      case 'goals':
        return goals ? (
          <GoalsScreen
            goals={goals}
            drinks={drinkSettings}
            advice={adviceFor(body, now)}
            onSave={(next, settings) =>
              store(() => Promise.all([saveGoals(next), saveDrinkSettings(settings)]), { name: 'account' })
            }
            onBack={() => go({ name: 'account' })}
          />
        ) : null
      case 'weight':
        return (
          <WeightScreen
            weights={weights}
            onSave={(weight) => void store(() => db.weights.put(weight), { name: 'weight' })}
            onDelete={(id) => void store(() => db.weights.delete(id), { name: 'weight' })}
            onBack={() => go({ name: 'account' })}
          />
        )
      case 'account':
        return (
          <AccountScreen
            section={screen.section}
            session={session}
            syncStatus={syncStatus}
            onLink={
              syncStatus === OTHER_ACCOUNT
                ? () => {
                    if (!confirm('Alles op dit toestel wordt bij dit account gevoegd. Doorgaan?')) return
                    void forgetVault().then(reload)
                  }
                : undefined
            }
            goals={goals ?? []}
            weights={weights}
            body={body}
            onBody={(next) => void store(() => saveBody(next), { name: 'account' })}
            onGoals={() => go({ name: 'goals' })}
            onWeight={() => go({ name: 'weight' })}
            onRestored={reload}
          />
        )
      case 'pick': {
        const { target } = screen
        const known = (ids: string[]) => ids.map(findProduct).filter((p): p is Product => Boolean(p))
        return (
          <AddFood
            used={used}
            shared={shared}
            date={target.date}
            meal={target.meal}
            onMeal={(meal) => setScreen({ name: 'pick', target: { ...target, meal } })}
            products={products}
            bls={bls}
            favorites={known(favorites)}
            // Is een product verwijderd, dan staat het hier niet meer.
            recent={known(recent.map((e) => e.productId))}
            onOpen={(product) => go({ name: 'amount', target, product, previous: previousOf(product.id) })}
            onScan={() => go({ name: 'scan', target })}
            onNew={() => go({ name: 'productForm', target })}
            onSentence={(text) => go({ name: 'sentence', target, text })}
            previous={previousOf}
            onQuick={(product) => {
              const last = previousOf(product.id)
              if (!last) return
              void addEntries([relog(last, product, { id: crypto.randomUUID(), date: target.date, meal: target.meal, createdAt: new Date().toISOString() })])
            }}
          />
        )
      }
      case 'sentence': {
        const { target, text } = screen
        if (!bls || !products) return <Skeleton kind="foods" rows={4} label="De voedingsdatabase wordt geladen…" />
        return (
          <SentenceScreen
            text={text}
            target={target}
            products={[...products, ...shared, ...bls]}
            used={used}
            phrases={phrases}
            weights={unitWeights}
            onBack={() => go({ name: 'pick', target })}
            onSave={(next, learned) =>
              void addEntries(next, () =>
                db.transaction('rw', db.entries, db.phrases, db.weightsPerUnit, async () => {
                  await db.entries.bulkAdd(next)
                  await db.phrases.bulkPut(learned.phrases)
                  await db.weightsPerUnit.bulkPut(learned.weights)
                }),
              )
            }
          />
        )
      }
      case 'amount': {
        const { entry, product, target, previous } = screen
        const id = entry?.productId ?? product!.id
        const energyGoal = goals?.find((g) => g.key === 'energy')?.value
        const budget =
          energyGoal && day?.date === target.date
            ? { goal: energyGoal, eaten: dayTotals(day.entries.filter((e) => e.id !== entry?.id)).energy.amount ?? 0 }
            : undefined
        return (
          <AmountScreen
            previous={previous ?? previousOf(id)}
            budget={budget}
            favorite={favorites.includes(id)}
            onFavorite={toggleFavorite}
            target={target}
            product={product}
            entry={entry}
            onCancel={() => go(entry ? { name: 'day' } : { name: 'pick', target })}
            onSave={(next) => (entry ? store(() => db.entries.put(next), { name: 'day' }) : addEntries([next], () => saveEntry(next, product)))}
            onDelete={(id) => (entry ? deleteEntry(entry) : store(() => db.entries.delete(id), { name: 'day' }))}
            onCorrect={(source) => go({ name: 'productForm', product: copyOf(source), target })}
          />
        )
      }
      case 'recipe':
        return (
          <RecipeScreen
            used={used}
            product={screen.product}
            products={products ?? []}
            bls={bls}
            onSaveProduct={async (product, photo) => {
              await putProduct(product, photo ?? photos.get(product.id))
              reload()
            }}
            onSave={(product, photo) => store(() => putProduct(product, photo), { name: 'products' })}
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
            onBack={() => go(screen.back ?? { name: 'products' })}
            onCopy={() => go({ name: screen.product.recipe ? 'recipe' : 'productForm', product: copyOf(screen.product) })}
            onDelete={(id) => store(() => db.products.delete(id), { name: 'products' })}
            onPhoto={(id, photo) => void savePhoto(id, photo).then(reload, () => setError('Opslaan is niet gelukt. Er is niets veranderd.'))}
          />
        )
      case 'scan': {
        const { target } = screen
        const found = (product: Product) => {
          const next: Screen = target
            ? { name: 'amount', target, product }
            : { name: product.sharedBy ? 'view' : product.recipe ? 'recipe' : product.source === 'own' ? 'productForm' : 'view', product }
          // Gegevens van Open Food Facts bewaren, zodat ze ook zonder internet werken.
          if (product.source === 'off') void store(() => db.products.put(product), next)
          else go(next)
        }
        return (
          <Suspense
            fallback={<ScanWaiting onBack={() => go(target ? { name: 'pick', target } : { name: 'products' })} />}
          >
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
            onSave={(next, photo) =>
              store(() => putProduct(next, photo), target ? { name: 'amount', target, product: next } : back)
            }
            onDelete={(id) => store(() => db.products.delete(id), back)}
          />
        )
      }
    }
  }

  const tabs = popup || screen.name in TABS || screen.name === 'goals' || screen.name === 'weight' || screen.name === 'friend'
  const current = popup ? 'day' : screen.name === 'goals' || screen.name === 'weight' ? 'account' : screen.name === 'friend' ? 'friends' : screen.name

  return (
    <main className={tabs ? 'with-tabs' : undefined}>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      <ShopContext value={shop}>
      <PhotosContext value={photos}>
      {/* Onder een venster is het dagscherm niet te bedienen. */}
      {/* De sleutel laat elk ander scherm zacht binnenkomen. */}
      <div key={popup ? 'day' : screen.name} className={opening.current ? 'screen opening' : 'screen'} inert={popup}>
        {unreadable && screen.name === 'day' ? (
          <Failed
            reason={`De opslag op dit toestel kan niet worden gelezen (${unreadable}). Blijft dit zo, start dan je telefoon opnieuw op. Verwijder de app niet: wat nog niet is gesynchroniseerd, ben je dan kwijt.`}
            onRetry={() => {
              retries.current = 0
              setUnreadable('')
              reload()
            }}
          />
        ) : popup ? (
          dayScreen()
        ) : (
          content()
        )}
      </div>
      {popup && (
        <Popup step={screen.name} handleOnly={screen.name === 'productForm' || screen.name === 'sentence'} onClose={() => go({ name: 'day' })}>
          {content()}
        </Popup>
      )}
      </PhotosContext>
      </ShopContext>
      {session.userId && <PushPrompt key={session.userId} userId={session.userId} quiet={popup || pigAsk || screen.name !== 'day'} />}
      {pigAsk && !popup && screen.name === 'day' && (
        <PigConfirm username={session.userId ? session.profile?.username : undefined} onYes={() => void setPig(true)} onClose={() => setPigAsk(false)} />
      )}
      {notice && !popup && <Toast notice={notice} onClose={closeNotice} />}
      {tabs && (
        <Glide as="nav">
          {(Object.keys(TABS) as Tab[]).map((tab, index) => (
            <Fragment key={tab}>
              {index === 2 && (
                <MagneticButton className="add" label="Eten toevoegen" onClick={() => go({ name: 'pick', target: { date, meal: mealForHour(new Date().getHours()) } })}>
                  <Icon name="plus" />
                </MagneticButton>
              )}
              <button aria-current={current === tab ? 'page' : undefined} onClick={() => openTab(tab)}>
                <Icon name={TAB_ICONS[tab]} />
                {TABS[tab]}
              </button>
            </Fragment>
          ))}
        </Glide>
      )}
    </main>
  )
}
