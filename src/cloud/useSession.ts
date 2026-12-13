import { useCallback, useEffect, useState } from 'react'
import { supabase } from './client'
import { CLOUD } from './config'

export interface Profile {
  id: string
  username: string
  is_admin: boolean
  share_diary?: boolean
  share_goals?: boolean
}

export interface Session {
  /** undefined = nog aan het kijken, null = niet ingelogd. */
  userId: string | null | undefined
  profile: Profile | undefined
  /** De database is nog niet bijgewerkt met de laatste schema.sql. */
  outdated: boolean
  refresh: () => void
}

export function useSession(): Session {
  const [userId, setUserId] = useState<string | null | undefined>(CLOUD ? undefined : null)
  const [profile, setProfile] = useState<Profile>()
  const [outdated, setOutdated] = useState(false)
  const [round, setRound] = useState(0)
  const refresh = useCallback(() => setRound((r) => r + 1), [])

  useEffect(() => {
    if (!CLOUD) return
    const { data } = supabase().auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  // Zonder internet opgestart: later opnieuw proberen.
  useEffect(() => {
    const wake = () => void (document.visibilityState === 'visible' && refresh())
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [refresh])

  useEffect(() => {
    if (!userId) return
    let current = true
    const load = (columns: string) => supabase().from('profiles').select(columns).eq('id', userId).maybeSingle()
    void load('id, username, is_admin, share_diary, share_goals').then(async (result) => {
      // 42703: kolom bestaat niet. Dan werkt de rest van de app gewoon door.
      const old = result.error?.code === '42703'
      const { data } = old ? await load('id, username, is_admin') : result
      if (!current) return
      setOutdated(old)
      if (data) setProfile(data as unknown as Profile)
    })
    return () => {
      current = false
    }
  }, [userId, round])

  return { userId, profile: profile?.id === userId ? profile : undefined, outdated, refresh }
}
