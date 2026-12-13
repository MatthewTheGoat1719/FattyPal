import { supabase } from './client'

/** Wat vrienden van je zien naast je naam. */
export interface Card {
  photo: string | null
  bio: string
}

export const BIO_MAX = 160

/** Gegevens van een ander: alleen een echte JPEG als data-URL tonen. */
export const isPhoto = (value: unknown): value is string =>
  typeof value === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)

export const toCard = (row: { photo?: unknown; bio?: unknown }): Card => ({
  photo: isPhoto(row.photo) ? row.photo : null,
  bio: typeof row.bio === 'string' ? row.bio.slice(0, BIO_MAX) : '',
})

/** `missing`: de tabel bestaat nog niet (schema.sql niet opnieuw uitgevoerd). */
export async function loadCards(ids: string[]) {
  const byId: Record<string, Card> = {}
  if (ids.length === 0) return { byId, missing: false, failed: false }
  const { data, error } = await supabase().from('cards').select('user_id, photo, bio').in('user_id', ids)
  for (const row of data ?? []) byId[row.user_id as string] = toCard(row)
  const missing = error?.code === '42P01' || error?.code === 'PGRST205'
  return { byId, missing, failed: Boolean(error) && !missing }
}

export const saveCard = (userId: string, card: Card) =>
  supabase().from('cards').upsert({ user_id: userId, photo: card.photo, bio: card.bio.trim() })
