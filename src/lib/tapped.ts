import { MEALS, type Meal } from '../domain/log'

/** Waar een aangetikte melding naartoe gaat. */
export type TapTarget =
  | { to: 'add'; meal: Meal; date: string }
  | { to: 'day'; date?: string }
  | { to: 'friends' }
  | { to: 'friend'; id: string; date: string }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const ID = /^[0-9a-f-]{36}$/

/** Het kenmerk van een melding (dedupe in schema.sql) zegt al waar die over gaat. */
export function tapTarget(tag: string): TapTarget | undefined {
  const [kind, who, date] = tag.split(':')
  switch (kind) {
    case 'maaltijd':
      return Object.hasOwn(MEALS, who) && DATE.test(date) ? { to: 'add', meal: who as Meal, date } : undefined
    case 'bericht':
    case 'duim':
      return DATE.test(date) ? { to: 'day', date } : undefined
    case 'varken':
      return ID.test(who) && DATE.test(date) ? { to: 'friend', id: who, date } : undefined
    case 'verzoek':
    case 'vriend':
      return { to: 'friends' }
    case 'post':
      return { to: 'day' }
  }
}

// Zelfde namen als in public/push.js.
const CACHE = 'fattypal-melding'
const PLACE = '/melding'
/** Langer geleden aangetikt: dan opende de app niet, en verrast het alleen nog. */
const FRESH_MS = 120_000

async function takeTap(): Promise<string | undefined> {
  if (!('caches' in window)) return
  const cache = await caches.open(CACHE)
  const saved = await cache.match(PLACE)
  if (!saved) return
  await cache.delete(PLACE)
  const { tag, at } = (await saved.json()) as { tag?: string; at: number }
  return Date.now() - at < FRESH_MS ? tag : undefined
}

/**
 * De service worker legt de aangetikte melding klaar. Zo komt die ook aan als de
 * app nog moest opstarten of net uit de slaapstand komt; iOS laat een los bericht dan vallen.
 */
export function onTap(open: (target: TapTarget) => void): () => void {
  const look = () =>
    void takeTap().then(
      (tag) => {
        const target = tag ? tapTarget(tag) : undefined
        if (target) open(target)
      },
      () => {},
    )
  const wake = () => document.visibilityState === 'visible' && look()
  look()
  document.addEventListener('visibilitychange', wake)
  navigator.serviceWorker?.addEventListener('message', look)
  return () => {
    document.removeEventListener('visibilitychange', wake)
    navigator.serviceWorker?.removeEventListener('message', look)
  }
}
