import { afterEach, describe, expect, it, vi } from 'vitest'
import { MODEL, readLabel } from './label'

const image = 'data:image/jpeg;base64,AAAA'
const request = (body: unknown = { image }, token = 'goed') =>
  new Request('https://app.test/api/label', {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(body),
  })
const login = (ok: boolean) => vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: ok ? 200 : 401 })))
const ai = (result: unknown) => ({ AI: { run: vi.fn(async () => result) } })

afterEach(() => vi.unstubAllGlobals())

describe('etiket lezen', () => {
  it('vraagt de AI niets zonder geldige inlog', async () => {
    const env = ai({})
    login(false)
    expect((await readLabel(request(), env)).status).toBe(401)
    expect((await readLabel(request({ image }, ''), env)).status).toBe(401)
    expect(env.AI.run).not.toHaveBeenCalled()
  })

  it('weigert iets anders dan een JPEG', async () => {
    const env = ai({})
    login(true)
    expect((await readLabel(request({ image: 'https://example.com/a.jpg' }), env)).status).toBe(400)
    expect(env.AI.run).not.toHaveBeenCalled()
  })

  it('geeft de tekst van de AI terug', async () => {
    login(true)
    const env = ai({ choices: [{ message: { content: '{"per_100":"g"}' } }] })
    const response = await readLabel(request(), env)
    expect(await response.json()).toEqual({ text: '{"per_100":"g"}' })
    expect(env.AI.run).toHaveBeenCalledWith(MODEL, expect.objectContaining({ temperature: 0, chat_template_kwargs: { enable_thinking: false } }))
  })

  it('meldt een opgebruikte daglimiet apart', async () => {
    login(true)
    const env = { AI: { run: async () => Promise.reject(new Error('daily free allocation of neurons used up')) } }
    expect((await readLabel(request(), env)).status).toBe(429)
  })
})
