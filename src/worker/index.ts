import { readLabel, type Env as LabelEnv } from './label'
import { sendPushes } from './push'

interface Env extends LabelEnv {
  /** Geheime sleutel voor meldingen; staat alleen bij Cloudflare. */
  VAPID_PRIVATE_KEY?: string
}

/** De app zelf zijn gewone bestanden; alleen /api/ komt hier langs. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === '/api/label') return readLabel(request, env)
    return new Response('Niet gevonden', { status: 404 })
  },
  /** Elke minuut (zie wrangler.jsonc). */
  async scheduled(_: unknown, env: Env): Promise<void> {
    await sendPushes(env.VAPID_PRIVATE_KEY)
  },
}
