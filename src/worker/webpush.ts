/** Web push (RFC 8291 en 8292) met alleen WebCrypto: versleuteld voor het toestel, ondertekend door FattyPal. */
type Bytes = Uint8Array<ArrayBuffer>
const text = new TextEncoder()

export const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
export const fromBase64Url = (value: string): Bytes =>
  Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

function join(...parts: Uint8Array[]): Bytes {
  const all = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

/** Een privésleutel hoort bij zijn openbare punt: 0x04, x, y. */
function jwkOf(publicKey: string, privateKey?: string): JsonWebKey {
  const point = fromBase64Url(publicKey)
  return { kty: 'EC', crv: 'P-256', x: toBase64Url(point.slice(1, 33)), y: toBase64Url(point.slice(33, 65)), ...(privateKey && { d: privateKey }) }
}

async function hkdf(salt: Bytes, key: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const base = await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, base, length * 8))
}

export interface Keys {
  publicKey: string
  privateKey: string
}

async function newKeys(): Promise<Keys> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey
  const point = join(Uint8Array.of(4), fromBase64Url(jwk.x!), fromBase64Url(jwk.y!))
  return { publicKey: toBase64Url(point), privateKey: jwk.d! }
}

/** Versleutelt een bericht (aes128gcm). keys en salt alleen meegeven in een test. */
export async function encrypt(
  message: string,
  device: { p256dh: string; auth: string },
  keys?: Keys,
  salt: Bytes = crypto.getRandomValues(new Uint8Array(16)),
): Promise<Bytes> {
  const own = keys ?? (await newKeys())
  const ownKey = await crypto.subtle.importKey('jwk', jwkOf(own.publicKey, own.privateKey), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
  const deviceKey = await crypto.subtle.importKey('jwk', jwkOf(device.p256dh), { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: deviceKey }, ownKey, 256))
  const ownPoint = fromBase64Url(own.publicKey)
  const secret = await hkdf(fromBase64Url(device.auth), shared, join(text.encode('WebPush: info\0'), fromBase64Url(device.p256dh), ownPoint), 32)
  const key = await hkdf(salt, secret, text.encode('Content-Encoding: aes128gcm\0') as Bytes, 16)
  const nonce = await hkdf(salt, secret, text.encode('Content-Encoding: nonce\0') as Bytes, 12)
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  // 2 = laatste blok.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, join(text.encode(message), Uint8Array.of(2))))
  return join(salt, Uint8Array.of(0, 0, 16, 0, ownPoint.length), ownPoint, sealed)
}

/** Bewijs voor Apple, Google of Mozilla dat het bericht van FattyPal komt. */
export async function vapid(endpoint: string, contact: string, keys: Keys, now = Date.now()): Promise<string> {
  const part = (value: object) => toBase64Url(text.encode(JSON.stringify(value)))
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`
  const key = await crypto.subtle.importKey('jwk', jwkOf(keys.publicKey, keys.privateKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(unsigned)))
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${keys.publicKey}`
}

/** Alleen de echte meldingsdiensten; een verzonnen adres krijgt niets. */
const SERVICES = ['.push.apple.com', '.googleapis.com', '.push.services.mozilla.com', '.notify.windows.com']
export function knownService(endpoint: string): boolean {
  try {
    const url = new URL(endpoint)
    return url.protocol === 'https:' && SERVICES.some((name) => url.hostname.endsWith(name))
  } catch {
    return false
  }
}
