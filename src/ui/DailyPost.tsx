import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../cloud/client'
import { pickPost, type Post } from '../cloud/posts'
import { authMessage } from '../cloud/signup'
import type { Session } from '../cloud/useSession'
import { Icon } from './Icons'
import { PostComposer } from './PostComposer'

export type StoredPost = Post & { post_recipients: { user_id: string }[] }

const CACHE = 'fattypal-bericht'

/** Laatst getoonde bericht, zodat het ook zonder internet te zien is. */
function cached(date: string): Post | undefined {
  try {
    const post = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as Post | null
    return post?.date === date ? post : undefined
  } catch {
    return undefined
  }
}

/**
 * De bovenste regel van het dagscherm, met daaronder de tekst of foto van de dag.
 * De maker krijgt in die regel een kleine knop om iets te plaatsen.
 */
export function DailyPost({ date, session, left, right }: { date: string; session: Session; left: ReactNode; right: ReactNode }) {
  const { userId, profile } = session
  const maker = profile?.is_admin === true
  const [posts, setPosts] = useState<StoredPost[]>()
  const [composing, setComposing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase()
      .from('posts')
      .select('id, date, body, photo, for_all, created_at, post_recipients(user_id)')
      .eq('date', date)
    if (error) setError(authMessage(error.message))
    else setPosts(data as StoredPost[])
  }, [date, userId])

  useEffect(() => {
    void load()
  }, [load])

  const post = !userId ? undefined : posts ? pickPost(posts, maker) : cached(date)

  useEffect(() => {
    if (!posts) return
    const shown = pickPost(posts, maker)
    try {
      if (shown) localStorage.setItem(CACHE, JSON.stringify(shown))
      else if (cached(date)) localStorage.removeItem(CACHE)
    } catch {
      // Opslag vol: dan alleen met internet te zien.
    }
  }, [posts, maker, date])

  return (
    <>
      <div className="brandbar">
        {left}
        {maker && (
          <button className="composechip" aria-label="Bericht van de dag toevoegen" onClick={() => setComposing(true)}>
            <Icon name="post" />
            {post ? 'Bericht' : '+ Bericht'}
          </button>
        )}
        {right}
      </div>
      {post && (
        <figure className="post">
          {post.photo && <img src={post.photo} alt="Foto van de dag" />}
          {post.body && <p>{post.body}</p>}
        </figure>
      )}
      {maker && error && <p className="errors">{error}</p>}
      {composing && (
        <PostComposer date={date} posts={posts ?? []} onChange={load} onClose={() => setComposing(false)} />
      )}
    </>
  )
}
