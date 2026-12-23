import { expect, it } from 'vitest'
import { encrypt, fromBase64Url, knownService, toBase64Url, vapid } from './webpush'

// Voorbeeld uit RFC 8291, bijlage A.
const DEVICE = {
  p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
}
const SERVER = {
  publicKey: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
}

it('versleutelt precies zoals het voorbeeld in de standaard', async () => {
  const body = await encrypt('When I grow up, I want to be a watermelon', DEVICE, SERVER, fromBase64Url('DGv6ra1nlYgDCS1FRnbzlw'))
  expect(toBase64Url(body)).toBe(
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  )
})

it('ondertekent voor de juiste dienst', async () => {
  const header = await vapid('https://web.push.apple.com/abc', 'https://voorbeeld.nl', SERVER, 0)
  const [, head, claims, signature] = /^vapid t=(.+)\.(.+)\.(.+), k=/.exec(header)!
  expect(JSON.parse(atob(claims.replaceAll('-', '+').replaceAll('_', '/')))).toEqual({ aud: 'https://web.push.apple.com', exp: 43200, sub: 'https://voorbeeld.nl' })
  const key = await crypto.subtle.importKey('raw', fromBase64Url(SERVER.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  const signed = new TextEncoder().encode(`${head}.${claims}`)
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromBase64Url(signature), signed)).toBe(true)
})

it('stuurt alleen naar echte meldingsdiensten', () => {
  expect(knownService('https://web.push.apple.com/abc')).toBe(true)
  expect(knownService('https://fcm.googleapis.com/fcm/send/x')).toBe(true)
  expect(knownService('https://push.apple.com.kwaad.nl/x')).toBe(false)
  expect(knownService('http://web.push.apple.com/abc')).toBe(false)
  expect(knownService('onzin')).toBe(false)
})
