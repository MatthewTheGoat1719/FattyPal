import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'

interface Reaction {
  author: string
  thumb: boolean
  body: string
  from: { username: string } | null
}

const COLUMNS = 'author, thumb, body, from:profiles!reactions_author_fkey(username)'

/** De tabel bestaat pas na het opnieuw uitvoeren van schema.sql. */
const NOT_YET = ['PGRST205', 'PGRST200', '42P01']

/** Reacties van vrienden op jouw dag. */
export function Reactions({ userId, date }: { userId: string; date: string }) {
  const [rows, setRows] = useState<Reaction[]>([])

  const load = useCallback(async () => {
    const { data, error } = await supabase().from('reactions').select(COLUMNS).eq('owner', userId).eq('date', date)
    // Zonder internet of zonder tabel: gewoon niets tonen.
    if (!error) setRows((data ?? []) as unknown as Reaction[])
  }, [userId, date])

  useEffect(() => {
    void load()
  }, [load])

  async function remove(author: string) {
    if (!confirm('Deze reactie verwijderen?')) return
    await supabase().from('reactions').delete().eq('owner', userId).eq('date', date).eq('author', author)
    await load()
  }

  if (rows.length === 0) return null
  return (
    <ul className="card list reactions">
      {rows.map((r) => (
        <li key={r.author}>
          <span>
            {r.thumb && '👍 '}
            <strong>{r.from?.username ?? 'Vriend'}</strong> {r.body}
          </span>
          <button type="button" className="link" aria-label="Reactie verwijderen" onClick={() => void remove(r.author)}>
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Jouw duimpje en berichtje op de dag van een vriend. */
export function ReactTo({ owner, userId, date }: { owner: string; userId: string; date: string }) {
  const [thumb, setThumb] = useState(false)
  const [text, setText] = useState('')
  const [sent, setSent] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let current = true
    void supabase()
      .from('reactions')
      .select('thumb, body')
      .eq('owner', owner)
      .eq('date', date)
      .eq('author', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!current || !data) return
        setThumb(data.thumb === true)
        setText(String(data.body ?? ''))
        setSent(String(data.body ?? ''))
      })
    return () => {
      current = false
    }
  }, [owner, userId, date])

  async function save(nextThumb: boolean, body: string) {
    setMessage('')
    const table = supabase().from('reactions')
    const { error } =
      nextThumb || body
        ? await table.upsert({ owner, date, author: userId, thumb: nextThumb, body })
        : await table.delete().eq('owner', owner).eq('date', date).eq('author', userId)
    if (error) {
      return setMessage(NOT_YET.includes(error.code) ? 'Reageren is nog niet aangezet.' : authMessage(error.message))
    }
    setThumb(nextThumb)
    setText(body)
    setSent(body)
    setMessage(nextThumb || body ? 'Verstuurd.' : 'Verwijderd.')
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void save(thumb, text.trim())
  }

  return (
    <form className="card reactto" onSubmit={submit}>
      <div className="pills">
        <button type="button" aria-pressed={thumb} aria-label="Duimpje" onClick={() => void save(!thumb, sent)}>
          👍
        </button>
      </div>
      <input
        aria-label="Berichtje"
        placeholder="Berichtje"
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" className="primary" disabled={text.trim() === sent}>
        Stuur
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  )
}
