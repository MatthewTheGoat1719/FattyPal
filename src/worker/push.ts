import { SUPABASE_KEY, SUPABASE_URL, VAPID_PUBLIC_KEY } from '../cloud/config'
import { encrypt, knownService, vapid } from './webpush'

interface Message {
  endpoint: string
  p256dh: string
  auth: string
  title: string
  body: string
  tag: string
}

const CONTACT = 'https://fattypal.mwpporkoros.workers.dev'

async function rpc(name: string, body: object): Promise<unknown> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${name}: ${response.status} ${(await response.text()).slice(0, 200)}`)
  return response.status === 204 ? undefined : response.json()
}

/** true = dit toestel bestaat niet meer. */
async function send(message: Message, privateKey: string): Promise<boolean> {
  if (!knownService(message.endpoint)) return true
  const { title, body, tag } = message
  const response = await fetch(message.endpoint, {
    method: 'POST',
    headers: {
      authorization: await vapid(message.endpoint, CONTACT, { publicKey: VAPID_PUBLIC_KEY, privateKey }),
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      // Een herinnering van uren geleden heeft geen zin meer.
      ttl: tag.startsWith('maaltijd:') ? '3600' : '86400',
      urgency: 'high',
    },
    body: await encrypt(JSON.stringify({ title, body, tag }), message),
  })
  if (!response.ok) console.log('melding', new URL(message.endpoint).hostname, response.status, (await response.text()).slice(0, 200))
  return response.status === 404 || response.status === 410
}

/** Elke minuut: ophalen wat klaarstaat en versturen. */
export async function sendPushes(secret: string | undefined): Promise<void> {
  const key = secret?.trim()
  // Nog niet ingesteld bij Cloudflare: dan gebeurt er niets.
  if (!key) return
  const messages = (await rpc('push_take', { secret: key })) as Message[]
  const results = await Promise.allSettled(messages.map((m) => send(m, key)))
  // Bijvoorbeeld als bij Cloudflare de verkeerde sleutel is geplakt.
  for (const r of results) if (r.status === 'rejected') console.log('melding mislukt', String(r.reason).slice(0, 200))
  const gone = messages.filter((_, i) => {
    const result = results[i]
    return result.status === 'fulfilled' && result.value
  })
  if (gone.length) await rpc('push_gone', { secret: key, endpoints: gone.map((m) => m.endpoint) })
}
