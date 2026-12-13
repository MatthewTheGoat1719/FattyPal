import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { loadCards, type Card } from '../cloud/cards'
import { supabase } from '../cloud/client'
import { CLOUD } from '../cloud/config'
import { authMessage } from '../cloud/signup'
import { isEntry } from '../backup'
import { today } from '../domain/dates'
import { dayTotals, type LogEntry } from '../domain/log'
import { totalText } from './NutrientRow'
import type { Session } from '../cloud/useSession'
import Account from './Account'
import { Avatar } from './Avatar'

interface Friendship {
  requester: string
  addressee: string
  status: 'pending' | 'accepted'
  from: { username: string }
  to: { username: string }
}

const ANSWERS: Record<string, string> = {
  sent: 'Verzoek verstuurd.',
  accepted: 'Jullie zijn nu vrienden.',
  already: 'Die staat er al.',
  self: 'Dat ben je zelf.',
  not_found: 'Niemand met deze gebruikersnaam.',
}

interface Props {
  session: Session
  onSharing: () => void
  onOpen: (id: string, username: string) => void
}

export function FriendsScreen({ session, onSharing, onOpen }: Props) {
  const { userId } = session
  /** Wat elke vriend vandaag logde, voor zover die deelt. */
  const [todays, setTodays] = useState<Record<string, LogEntry[]>>({})
  const [rows, setRows] = useState<Friendship[]>()
  const [cards, setCards] = useState<Record<string, Card>>({})
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase()
      .from('friendships')
      .select(
        'requester, addressee, status, from:profiles!friendships_requester_fkey(username), to:profiles!friendships_addressee_fkey(username)',
      )
    if (error) setError(authMessage(error.message))
    else {
      setRows(data as unknown as Friendship[])
      const ids = (data as { requester: string; addressee: string }[]).map((r) => (r.requester === userId ? r.addressee : r.requester))
      void loadCards(ids).then(({ byId }) => setCards(byId))
    }
    const shared = await supabase().from('entries').select('user_id, data').eq('date', today()).neq('user_id', userId)
    const byUser: Record<string, LogEntry[]> = {}
    for (const row of shared.data ?? []) {
      if (isEntry(row.data)) (byUser[row.user_id] ??= []).push(row.data as LogEntry)
    }
    setTodays(byUser)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => PromiseLike<{ data?: unknown; error: { message: string } | null }>) {
    setError('')
    setMessage('')
    const { data, error } = await action()
    if (error) return setError(authMessage(error.message))
    if (typeof data === 'string') setMessage(ANSWERS[data] ?? '')
    await load()
  }

  function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    void run(() => supabase().rpc('request_friend', { wanted: name.trim() })).then(() => setName(''))
  }

  const remove = (row: Friendship, question?: string) => {
    if (question && !confirm(question)) return
    void run(() =>
      supabase().from('friendships').delete().eq('requester', row.requester).eq('addressee', row.addressee),
    )
  }

  const accept = (row: Friendship) =>
    void run(() =>
      supabase()
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('requester', row.requester)
        .eq('addressee', row.addressee),
    )

  const incoming = rows?.filter((r) => r.status === 'pending' && r.addressee === userId) ?? []
  const outgoing = rows?.filter((r) => r.status === 'pending' && r.requester === userId) ?? []
  const friends = rows?.filter((r) => r.status === 'accepted') ?? []
  const other = (r: Friendship) => (r.requester === userId ? r.to : r.from).username
  const otherId = (r: Friendship) => (r.requester === userId ? r.addressee : r.requester)

  return (
    <>
      <h1>Vrienden</h1>
      {!CLOUD && <p className="card">Vrienden werkt zodra de accounts zijn aangezet.</p>}
      {CLOUD && !userId && <Account />}
      {CLOUD && userId && (
        <>
          {error && (
            <p className="errors" role="alert">
              {error}
            </p>
          )}
          {message && <p className="card">{message}</p>}
          <button className="card linkcard" onClick={onSharing}>
            <span>
              <strong>Wat ik deel</strong>
              <small>
                {[session.profile?.share_diary && 'dagboek', session.profile?.share_goals && 'doelen', session.profile?.share_foods && 'producten']
                  .filter(Boolean)
                  .join(', ') || 'niets'}
              </small>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <form className="card" onSubmit={add}>
            <label>
              Vriend toevoegen
              <input
                placeholder="Gebruikersnaam"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
              />
            </label>
            <button type="submit" className="primary">
              Verstuur verzoek
            </button>
          </form>

          {incoming.length > 0 && (
            <>
              <h3>Verzoeken</h3>
              <ul className="card people list">
                {incoming.map((r) => (
                  <li key={r.requester}>
                    <Avatar photo={cards[otherId(r)]?.photo} name={other(r)} />
                    <span>{other(r)}</span>
                    <span className="buttons">
                      <button className="primary" onClick={() => accept(r)}>
                        Accepteer
                      </button>
                      <button onClick={() => remove(r)}>Weiger</button>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3>Mijn vrienden</h3>
          <ul className="card people list">
            {friends.map((r) => (
              <li key={r.requester + r.addressee}>
                <button className="friend" onClick={() => onOpen(otherId(r), other(r))}>
                  <Avatar photo={cards[otherId(r)]?.photo} name={other(r)} />
                  <span className="who">
                    <span>{other(r)} ›</span>
                    <small>
                      {todays[otherId(r)]
                        ? `vandaag ${totalText('energy', dayTotals(todays[otherId(r)]).energy)}`
                        : cards[otherId(r)]?.bio || 'bekijk het profiel'}
                    </small>
                  </span>
                </button>
                <button onClick={() => remove(r, `${other(r)} als vriend verwijderen?`)}>Verwijder</button>
              </li>
            ))}
            {rows && friends.length === 0 && <li className="muted">Nog geen vrienden.</li>}
            {outgoing.map((r) => (
              <li key={r.addressee}>
                <span className="muted">{other(r)} · wacht op antwoord</span>
                <button onClick={() => remove(r)}>Trek in</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
