import { SUPABASE_KEY, SUPABASE_URL } from '../cloud/config'
import { LABEL_PROMPT } from '../domain/label'

/** Draait bij Cloudflare. Gemma 4: leest afbeeldingen en de licentie staat gebruik in de EU toe. */
export const MODEL = '@cf/google/gemma-4-26b-a4b-it'
const MAX_BODY = 3_000_000

export interface Env {
  AI: { run: (model: string, input: object) => Promise<unknown> }
}

const reply = (status: number, body: object) => Response.json(body, { status })

/** Alleen wie bij FattyPal is ingelogd: accounts bestaan alleen met een uitnodigingscode. */
async function loggedIn(request: Request): Promise<boolean> {
  const authorization = request.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return false
  const user = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, authorization } })
  return user.ok
}

function textOf(result: unknown): string {
  const r = result as { response?: unknown; choices?: { message?: { content?: unknown } }[] }
  const text = r?.choices?.[0]?.message?.content ?? r?.response
  if (typeof text === 'string') return text
  return text && typeof text === 'object' ? JSON.stringify(text) : ''
}

export async function readLabel(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return reply(405, { error: 'method' })
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return reply(413, { error: 'size' })
  if (!(await loggedIn(request))) return reply(401, { error: 'login' })

  const body = await request.text()
  if (body.length > MAX_BODY) return reply(413, { error: 'size' })
  let image: unknown
  try {
    image = (JSON.parse(body) as { image?: unknown }).image
  } catch {
    return reply(400, { error: 'image' })
  }
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,')) return reply(400, { error: 'image' })

  const input = {
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: LABEL_PROMPT },
          { type: 'image_url', image_url: { url: image, detail: 'high' } },
        ],
      },
    ],
    temperature: 0,
    max_completion_tokens: 500,
    // Zonder denkstap: overnemen wat er staat, en dat scheelt veel wachttijd.
    chat_template_kwargs: { enable_thinking: false },
  }
  try {
    const text = textOf(await env.AI.run(MODEL, input))
    if (!text) return reply(502, { error: 'ai', detail: 'leeg antwoord' })
    return reply(200, { text })
  } catch (problem) {
    const detail = String((problem as Error)?.message ?? problem).slice(0, 200)
    // Daglimiet van het gratis deel van Cloudflare.
    return reply(/neuron|daily|allocation|429/i.test(detail) ? 429 : 502, { error: 'ai', detail })
  }
}
