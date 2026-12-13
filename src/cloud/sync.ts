import { db } from '../db'
import { supabase } from './client'
import { planSync, type Uploaded } from './plan'

const key = (userId: string) => `fattypal-online-${userId}`
const read = (userId: string): Uploaded => JSON.parse(localStorage.getItem(key(userId)) ?? '{}')

export interface Sharing {
  userId: string
  goals: boolean
}

let running: Promise<void> = Promise.resolve()

/** Zet het dagboek van dit toestel online. Na elkaar, nooit tegelijk. */
export function syncDiary(sharing: Sharing): Promise<void> {
  running = running.catch(() => {}).then(() => upload(sharing))
  return running
}

async function upload({ userId, goals }: Sharing) {
  const uploaded = read(userId)
  const { upsert, remove, next } = planSync(await db.entries.toArray(), uploaded)
  const save = () => localStorage.setItem(key(userId), JSON.stringify(uploaded))

  // In porties, en na elke portie onthouden wat gelukt is.
  for (let i = 0; i < upsert.length; i += 100) {
    const part = upsert.slice(i, i + 100)
    const { error } = await supabase()
      .from('entries')
      .upsert(part.map((e) => ({ user_id: userId, id: e.id, date: e.date, data: e })))
    if (error) throw error
    for (const e of part) uploaded[e.id] = next[e.id]
    save()
  }
  for (let i = 0; i < remove.length; i += 100) {
    const part = remove.slice(i, i + 100)
    const { error } = await supabase().from('entries').delete().eq('user_id', userId).in('id', part)
    if (error) throw error
    for (const id of part) delete uploaded[id]
    save()
  }

  const table = supabase().from('shared_goals')
  const { error } = goals
    ? await table.upsert({ user_id: userId, data: await db.goals.toArray() })
    : await table.delete().eq('user_id', userId)
  if (error) throw error
}

/** Vergeet wat er online staat, zodat alles opnieuw wordt gestuurd. */
export const forgetUploaded = (userId: string) => localStorage.removeItem(key(userId))

/** Haalt alles van deze gebruiker van de server. */
export async function removeOnline(userId: string): Promise<void> {
  await running.catch(() => {})
  for (const table of ['entries', 'shared_goals']) {
    const { error } = await supabase().from(table).delete().eq('user_id', userId)
    if (error) throw error
  }
  forgetUploaded(userId)
}
