import { afterEach, expect, it, vi } from 'vitest'
import { sendPushes } from './push'

// Het sleutelpaar uit RFC 8291; de echte geheime sleutel staat niet in de code.
vi.mock('../cloud/config', async (original) => ({
  ...(await original<typeof import('../cloud/config')>()),
  VAPID_PUBLIC_KEY: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
}))
const SECRET = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'
const device = (endpoint: string) => ({
  endpoint,
  p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  title: 'Lunch',
  body: 'Je hebt nog niets gelogd.',
  tag: 'maaltijd:lunch:2026-12-23',
})

afterEach(() => vi.unstubAllGlobals())

it('doet niets zolang de sleutel niet is ingesteld', async () => {
  const get = vi.fn()
  vi.stubGlobal('fetch', get)
  await sendPushes(undefined)
  expect(get).not.toHaveBeenCalled()
})

it('verstuurt wat klaarstaat en ruimt verdwenen of verzonnen toestellen op', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  const calls: { url: string; init: RequestInit }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    if (url.endsWith('/push_take')) {
      return Response.json([device('https://web.push.apple.com/goed'), device('https://web.push.apple.com/weg'), device('https://kwaad.nl/x')])
    }
    if (url.endsWith('/push_gone')) return new Response(null, { status: 204 })
    return new Response('', { status: url.endsWith('/weg') ? 410 : 201 })
  })
  // Een regeleinde na het plakken mag geen kwaad kunnen.
  await sendPushes(`${SECRET}\n`)
  expect(calls.map((c) => new URL(c.url).hostname + new URL(c.url).pathname.split('/').pop())).toEqual([
    'zaapkfsodukqhsuldyob.supabase.copush_take',
    expect.stringMatching(/^web\.push\.apple\.com/),
    expect.stringMatching(/^web\.push\.apple\.com/),
    'zaapkfsodukqhsuldyob.supabase.copush_gone',
  ])
  expect(JSON.parse(String(calls[3].init.body))).toEqual({ secret: SECRET, endpoints: ['https://web.push.apple.com/weg', 'https://kwaad.nl/x'] })
  expect(new Headers(calls[1].init.headers).get('content-encoding')).toBe('aes128gcm')
})
