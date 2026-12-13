export interface Post {
  id: string
  date: string
  body: string
  /** JPEG als data-URL, of leeg. */
  photo: string | null
  for_all: boolean
  created_at: string
}

/**
 * Welk bericht zie je: een bericht speciaal voor jou gaat vóór een bericht voor
 * iedereen; daarbinnen het nieuwste. De maker ziet alles en krijgt die voor
 * iedereen eerst.
 */
export function pickPost<T extends Pick<Post, 'for_all' | 'created_at'>>(posts: T[], maker: boolean): T | undefined {
  const rank = (p: T) => (p.for_all === maker ? 0 : 1)
  return [...posts].sort((a, b) => rank(a) - rank(b) || b.created_at.localeCompare(a.created_at))[0]
}
