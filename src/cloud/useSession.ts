import { useEffect, useState } from 'react'
import { supabase } from './client'
import { CLOUD } from './config'

export interface Profile {
  id: string
  username: string
  is_admin: boolean
}

export interface Session {
  /** undefined = nog aan het kijken, null = niet ingelogd. */
  userId: string | null | undefined
  profile: Profile | undefined
}

export function useSession(): Session {
  const [userId, setUserId] = useState<string | null | undefined>(CLOUD ? undefined : null)
  const [profile, setProfile] = useState<Profile>()

  useEffect(() => {
    if (!CLOUD) return
    const { data } = supabase().auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let current = true
    void supabase()
      .from('profiles')
      .select('id, username, is_admin')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (current && data) setProfile(data)
      })
    return () => {
      current = false
    }
  }, [userId])

  return { userId, profile: profile?.id === userId ? profile : undefined }
}
