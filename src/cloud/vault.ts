import type { Table } from 'dexie'
import { db } from '../db'
import { supabase } from './client'
import { merge, print, type Change } from './merge'
import { queue } from './sync'

/** Alles op het toestel, behalve de kopie van andermans producten en de administratie zelf. */
const tables = () => db.tables.filter((t) => t.name !== 'shared' && t.name !== 'syncState')
const keyPath = (table: Table) => table.schema.primKey.keyPath as string

/** Zelfde grens als in schema.sql (met wat speling). */
const MAX_SIZE = 300_000
const PAGE = 500

const split = (key: string) => {
  const slash = key.indexOf('/')
  return { kind: key.slice(0, slash), id: key.slice(slash + 1) }
}

export type VaultResult = 'unchanged' | 'changed' | 'other-account'

async function pull(userId: string, since: string) {
  const rows: { kind: string; id: string; data: unknown; updated_at: string }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase()
      .from('vault')
      .select('kind, id, data, updated_at')
      .eq('user_id', userId)
      .gte('updated_at', since)
      .order('updated_at')
      .order('kind')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function run(userId: string, preferLocal: boolean): Promise<VaultResult> {
  const before = await db.syncState.get('vault')
  if (before && before.owner !== userId) return 'other-account'

  // Een minuut overlap: opnieuw ophalen kan geen kwaad, iets missen wel.
  const since = before ? new Date(Math.max(0, Date.parse(before.cursor) - 60_000)).toISOString() : new Date(0).toISOString()
  const rows = await pull(userId, since)
  const known = new Map(tables().map((t) => [t.name, t]))
  const remote: Change[] = rows
    // Alleen wat bij een tabel past en de juiste sleutel heeft.
    .filter((r) => {
      const table = known.get(r.kind)
      return table && (r.data === null || (r.data as Record<string, unknown>)[keyPath(table)] === r.id)
    })
    .map((r) => ({ key: `${r.kind}/${r.id}`, data: r.data }))

  const result = await db.transaction('rw', [...tables(), db.syncState], async () => {
    const local = new Map<string, unknown>()
    for (const table of tables()) {
      for (const item of await table.toArray()) local.set(`${table.name}/${item[keyPath(table)]}`, item)
    }
    const merged = merge({ local, base: before?.base ?? {}, remote, first: !before, preferLocal })
    for (const { key, data } of merged.apply) {
      const { kind, id } = split(key)
      if (data === null) await known.get(kind)!.delete(id)
      else await known.get(kind)!.put(data)
    }
    const cursor = rows.at(-1)?.updated_at ?? before?.cursor ?? new Date(0).toISOString()
    await db.syncState.put({ key: 'vault', owner: userId, cursor, base: merged.base })
    return merged
  })

  // Te grote of te lang benoemde onderdelen blijven alleen op dit toestel.
  const push = result.push.filter((c) => split(c.key).id.length <= 128 && JSON.stringify(c.data).length <= MAX_SIZE)
  const base = { ...result.base }
  for (let i = 0; i < push.length; i += 50) {
    const part = push.slice(i, i + 50)
    const { error } = await supabase()
      .from('vault')
      .upsert(part.map((c) => ({ user_id: userId, ...split(c.key), data: c.data })))
    if (error) throw error
    for (const { key, data } of part) {
      const hash = print(data)
      if (hash === undefined) delete base[key]
      else base[key] = hash
    }
    await db.syncState.update('vault', { base })
  }
  return result.apply.length ? 'changed' : 'unchanged'
}

export const syncVault = (userId: string, preferLocal: boolean) => queue(() => run(userId, preferLocal))

/** Na een vraag aan de gebruiker: de gegevens op dit toestel horen voortaan bij dit account. */
export const forgetVault = () => db.syncState.clear()
