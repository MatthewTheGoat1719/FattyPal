import type { Meal } from '../domain/log'
import { supabase } from './client'
import { VAPID_PUBLIC_KEY } from './config'

/** pigs hoort bij friends en staat standaard aan; ontbreekt zolang schema.sql van 9.0 niet is uitgevoerd. */
export type PushSettings = Record<Meal, string | null> & { friends: boolean; pigs?: boolean }
export const NO_PUSH: PushSettings = { breakfast: null, lunch: null, dinner: null, snack: null, friends: false }
/** Voorstel als je een herinnering aanzet. */
export const DEFAULT_TIMES: Record<Meal, string> = { breakfast: '09:00', lunch: '13:00', dinner: '19:00', snack: '16:00' }

/** Tabellen of functies bestaan pas na het uitvoeren van schema.sql. */
export const notYet = (error: { code?: string } | null) => ['PGRST205', 'PGRST202', '42P01', '42883'].includes(error?.code ?? '')

/** Op de iPhone alleen vanaf het beginscherm. */
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const DECLINED_KEY = 'fattypal-push-nee'
/** Op dit toestel bewust uitgezet, of gevraagd om niet meer te vragen. */
export const pushDeclined = () => localStorage.getItem(DECLINED_KEY) === '1'
export const declinePush = () => localStorage.setItem(DECLINED_KEY, '1')

/** Heeft vragen zin? Na een weigering toont iOS de vraag niet meer; dan kan het alleen via Instellingen. */
export const mayAskPush = (at: { installed: boolean; supported: boolean; permission?: NotificationPermission; declined: boolean }) =>
  at.installed && at.supported && at.permission !== 'denied' && !at.declined

const subscription = async () => (pushSupported() ? ((await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null) : null)

async function register(sub: PushSubscription) {
  const { endpoint, keys } = sub.toJSON()
  const { error } = await supabase().rpc('push_register', { endpoint, p256dh: keys?.p256dh, auth: keys?.auth })
  if (error) throw error
}

/** Staat dit toestel aan voor dit account? */
export async function pushActive(userId: string): Promise<boolean> {
  const sub = await subscription()
  if (!sub || Notification.permission !== 'granted') return false
  const { data, error } = await supabase().from('push_devices').select('endpoint').eq('user_id', userId).eq('endpoint', sub.endpoint)
  if (error) throw error
  return data.length > 0
}

/** Moet direct uit een tik komen, anders weigert iOS de vraag. */
export async function enablePush(): Promise<'on' | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const registration = await navigator.serviceWorker.ready
  const options = { userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY }
  await register((await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe(options)))
  localStorage.removeItem(DECLINED_KEY)
  return 'on'
}

export async function disablePush(): Promise<void> {
  declinePush()
  const sub = await subscription()
  if (!sub) return
  await supabase().from('push_devices').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}

export async function loadPush(userId: string): Promise<PushSettings> {
  const { data, error } = await supabase().from('push_settings').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (!data) return NO_PUSH
  // Postgres geeft 13:00:00, een tijdveld wil 13:00.
  const time = (value: string | null) => value?.slice(0, 5) ?? null
  return { breakfast: time(data.breakfast), lunch: time(data.lunch), dinner: time(data.dinner), snack: time(data.snack), friends: data.friends, pigs: data.pigs }
}

export async function savePush(userId: string, settings: PushSettings): Promise<void> {
  const { error } = await supabase().from('push_settings').upsert({ user_id: userId, ...settings })
  if (error) throw error
}

export async function testPush(): Promise<void> {
  const { error } = await supabase().rpc('push_test')
  if (error) throw error
}
