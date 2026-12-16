import { fingerprint } from './plan'

/** Vingerafdruk per onderdeel van wat als laatste gelijk was met de server. */
export type Base = Record<string, string>

/** data = null betekent: gewist. */
export interface Change {
  key: string
  data: unknown
}

/** Sleutels gesorteerd: de database geeft ze in een andere volgorde terug. */
export function canonical(value: unknown): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sort(x)]))
        : v
  return JSON.stringify(sort(JSON.parse(JSON.stringify(value))))
}

export const print = (data: unknown): string | undefined =>
  data === undefined || data === null ? undefined : fingerprint(canonical(data))

interface Input {
  local: ReadonlyMap<string, unknown>
  base: Base
  remote: Change[]
  /** De eerste keer dat dit toestel synchroniseert. */
  first: boolean
  /** Wie wint bij die eerste keer: dit toestel (de app op het beginscherm) of de server. */
  preferLocal: boolean
}

/**
 * Wat moet er op dit toestel veranderen (apply) en wat moet omhoog (push)?
 * `base` is al bijgewerkt voor alles wat daarna gelijk is; voor `push` pas na
 * het uploaden. Na de eerste keer wint bij een botsing wie het laatst synchroniseert.
 */
export function merge({ local, base, remote, first, preferLocal }: Input) {
  const next: Base = { ...base }
  const apply: Change[] = []
  const incoming = new Map(remote.map((r) => [r.key, r.data]))
  const push: Change[] = []
  const keys = new Set([...local.keys(), ...Object.keys(base), ...incoming.keys()])

  const settle = (key: string, hash: string | undefined) => {
    if (hash === undefined) delete next[key]
    else next[key] = hash
  }

  for (const key of keys) {
    const mine = print(local.get(key))
    const before = base[key]
    const changed = mine !== before
    const upload = () => push.push({ key, data: local.get(key) ?? null })
    if (incoming.has(key)) {
      const data = incoming.get(key)
      const theirs = print(data)
      if (theirs === mine) {
        settle(key, mine)
        continue
      }
      // Nieuw of gewist aan de andere kant.
      if (theirs !== before || before === undefined) {
        if (!changed || (first && !preferLocal)) {
          apply.push({ key, data: data ?? null })
          settle(key, theirs)
        } else upload()
        continue
      }
    }
    if (changed) upload()
  }
  return { apply, push, base: next }
}
