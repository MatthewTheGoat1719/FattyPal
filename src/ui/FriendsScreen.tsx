import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { SectionIcon, sectionStyle } from './Section'
import { Empty, Failed } from './Empty'
import { Skeleton } from './Skeleton'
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
import { BrandBar, ScreenHead } from './ScreenHead'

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
  /** Alleen voor de beheerder: accounts die nog geen vriend zijn. */
  const [others, setOthers] = useState<string[]>()
  const [othersMissing, setOthersMissing] = useState(false)
  const admin = session.profile?.is_admin === true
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
    if (admin) {
      const all = await supabase().rpc('other_users')
      // De functie bestaat pas na het opnieuw uitvoeren van schema.sql.
      setOthersMissing(all.error?.code === 'PGRST202' || all.error?.code === '42883')
      setOthers(all.error ? undefined : ((all.data ?? []) as { username: string }[]).map((r) => r.username))
    }
  }, [userId, admin])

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
      <BrandBar />
      <ScreenHead tone="friends" title="Vrienden">
        {CLOUD && userId ? (
          <form onSubmit={add}>
            <label>
              Vriend toevoegen
              <span className="addfriend">
                <input
                  placeholder="Gebruikersnaam"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                />
                <button type="submit" className="primary">
                  Verstuur
                </button>
              </span>
            </label>
          </form>
        ) : (
          <p>Zie wat je vrienden eten en reageer op hun dag.</p>
        )}
      </ScreenHead>
      {!CLOUD && <p className="card">Vrienden werkt zodra de accounts zijn aangezet.</p>}
      {CLOUD && !userId && <Account />}
      {CLOUD && userId && (
        <>
          {error && rows && (
            <p className="errors" role="alert">
              {error}
            </p>
          )}
          {message && <p className="card">{message}</p>}
          <button className="card linkcard tinted" style={sectionStyle('friends')} onClick={onSharing}>
            <SectionIcon name="friends" />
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

          {incoming.length > 0 && (
            <>
              <h3>Verzoeken</h3>
              <ul className="card people list">
                {incoming.map((r) => (
                  <li key={r.requester}>
                    <Avatar photo={cards[otherId(r)]?.photo} name={other(r)} />
                    <span>{other(r)}</span>
                    <span className="buttons">
                      <button className="green" onClick={() => accept(r)}>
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
          {!rows && !error && <Skeleton kind="people" rows={3} net />}
          {!rows && error && (
            <Failed
              reason={error}
              onRetry={() => {
                setError('')
                void load()
              }}
            />
          )}
          {rows && friends.length === 0 && (
            <Empty title="Nog geen vrienden">Vul hierboven de gebruikersnaam van iemand in.</Empty>
          )}
          {friends.length + outgoing.length > 0 && (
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
              {outgoing.map((r) => (
                <li key={r.addressee}>
                  <span className="muted">{other(r)} · wacht op antwoord</span>
                  <button onClick={() => remove(r)}>Trek in</button>
                </li>
              ))}
            </ul>
          )}

          {admin && (others || othersMissing) && (
            <>
              <h3>Andere gebruikers{others ? ` (${others.length})` : ''}</h3>
              <ul className="card people list">
                {others?.map((username) => (
                  <li key={username}>
                    <Avatar name={username} />
                    <span>{username}</span>
                    <button className="blue" onClick={() => void run(() => supabase().rpc('request_friend', { wanted: username }))}>
                      Verstuur verzoek
                    </button>
                  </li>
                ))}
                {others?.length === 0 && <li className="muted">Iedereen met een account staat hierboven al.</li>}
                {othersMissing && <li className="muted">Voer eerst de nieuwste schema.sql uit in Supabase.</li>}
              </ul>
            </>
          )}
        </>
      )}
    </>
  )
}
