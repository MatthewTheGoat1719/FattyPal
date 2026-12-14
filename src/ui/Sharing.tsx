import { useEffect, useState } from 'react'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'
import { forgetUploaded, removeOnline } from '../cloud/sync'
import type { Session } from '../cloud/useSession'

interface Friend {
  id: string
  username: string
}

/** Delen staat standaard uit. Daarna: alle vrienden, of alleen wie je aanvinkt. */
export function Sharing({ session, status }: { session: Session; status: string }) {
  const { userId, profile, refresh } = session
  const [friends, setFriends] = useState<Friend[]>([])
  const [viewers, setViewers] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    let current = true
    void Promise.all([
      supabase()
        .from('friendships')
        .select(
          'requester, addressee, from:profiles!friendships_requester_fkey(username), to:profiles!friendships_addressee_fkey(username)',
        )
        .eq('status', 'accepted'),
      supabase().from('diary_viewers').select('viewer').eq('owner', userId),
    ]).then(([rows, chosen]) => {
      if (!current) return
      const list = (rows.data ?? []) as unknown as {
        requester: string
        addressee: string
        from: { username: string }
        to: { username: string }
      }[]
      setFriends(
        list.map((r) =>
          r.requester === userId
            ? { id: r.addressee, username: r.to.username }
            : { id: r.requester, username: r.from.username },
        ),
      )
      setViewers((chosen.data ?? []).map((row) => row.viewer))
    })
    return () => {
      current = false
    }
  }, [userId])

  if (!userId || !profile) return null

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (problem) {
      setError(authMessage((problem as Error).message))
    }
    setBusy(false)
    refresh()
  }

  const update = async (values: Record<string, boolean>) => {
    const { error } = await supabase().from('profiles').update(values).eq('id', userId!)
    if (error) throw error
  }

  const shareDiary = (on: boolean) =>
    run(async () => {
      await update({ share_diary: on })
      // Aan: alles opnieuw sturen. Uit: ook echt van de server halen.
      if (on) forgetUploaded('entries', userId!)
      else await removeOnline('entries', userId!)
    })

  const shareGoals = (on: boolean) =>
    run(async () => {
      await update({ share_goals: on })
      if (!on) await removeOnline('shared_goals', userId!)
    })

  const shareFoods = (on: boolean) =>
    run(async () => {
      await update({ share_foods: on })
      if (on) forgetUploaded('foods', userId!)
      else await removeOnline('foods', userId!)
    })

  const choose = (friend: string, on: boolean) =>
    run(async () => {
      const table = supabase().from('diary_viewers')
      const { error } = on
        ? await table.insert({ owner: userId, viewer: friend })
        : await table.delete().eq('owner', userId!).eq('viewer', friend)
      if (error) throw error
      setViewers((list) => (on ? [...list, friend] : list.filter((id) => id !== friend)))
    })

  const toggle = (label: string, checked: boolean, onChange: (on: boolean) => void, type = 'checkbox') => (
    <label className="row switch">
      {label}
      <input type={type} checked={checked} disabled={busy} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
  const personal = profile.share_diary === true || profile.share_goals === true

  return (
    <div className="card">
      {toggle('Mijn dagboek delen (ook water en koffie)', profile.share_diary === true, (on) => void shareDiary(on))}
      {toggle('Mijn doelen delen', profile.share_goals === true, (on) => void shareGoals(on))}

      {personal && profile.share_all !== undefined && (
        <>
          <p className="muted">Wie mag dat zien?</p>
          {toggle('Alle vrienden', profile.share_all, () => void run(() => update({ share_all: true })), 'radio')}
          {toggle('Alleen wie ik kies', !profile.share_all, () => void run(() => update({ share_all: false })), 'radio')}
          {!profile.share_all && (
            <div className="chosen">
              {friends.length === 0 && <p className="muted">Je hebt nog geen vrienden.</p>}
              {friends.map((friend) => (
                <div key={friend.id}>
                  {toggle(friend.username, viewers.includes(friend.id), (on) => void choose(friend.id, on))}
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <p className="muted">
        {!personal
          ? 'Uit: er staat niets van je dagboek of doelen online.'
          : profile.share_all === false && viewers.length === 0
            ? 'Nog niemand gekozen: niemand ziet het.'
            : 'Je gewicht wordt nooit gedeeld.'}
      </p>

      {toggle('Mijn producten en recepten delen', profile.share_foods === true, (on) => void shareFoods(on))}
      <p className="muted">
        {profile.share_foods
          ? 'Alles wat je zelf toevoegt, kan iedereen met een FattyPal-account gebruiken, met je naam erbij.'
          : 'Je eigen producten en recepten blijven alleen op dit toestel.'}
      </p>
      {status && <p className="muted">{status}</p>}
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
