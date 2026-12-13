import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../cloud/client'
import { CLOUD } from '../cloud/config'
import { authMessage } from '../cloud/signup'
import type { Session } from '../cloud/useSession'
import Account from './Account'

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

export function FriendsScreen({ session }: { session: Session }) {
  const { userId } = session
  const [rows, setRows] = useState<Friendship[]>()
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
    else setRows(data as unknown as Friendship[])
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
                <span>{other(r)}</span>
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
          <p className="muted">De dag van een vriend bekijken komt in de volgende stap.</p>
        </>
      )}
    </>
  )
}
