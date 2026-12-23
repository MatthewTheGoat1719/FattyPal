import { useState, type FormEvent } from 'react'
import { Skeleton } from './Skeleton'
import { supabase } from '../cloud/client'
import { disablePush } from '../cloud/push'
import { authMessage, loginEmail, signupError, type Signup } from '../cloud/signup'
import { useSession, type Session } from '../cloud/useSession'
import { AccountChange } from './AccountChange'
import { SYNC_NOTICE, SYNC_NOTICE_KEY } from '../lib/installed'

const EMPTY: Signup = { invite: '', username: '', password: '' }

/** Account aanmaken, inloggen, uitloggen en verwijderen. */
export default function Account({ session }: { session?: Session }) {
  const own = useSession()
  const { userId, profile } = session ?? own
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
    } catch (problem) {
      setError(authMessage((problem as Error).message))
    }
    setBusy(false)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    // De uitleg staat boven de knop.
    localStorage.setItem(SYNC_NOTICE_KEY, '1')
    const email = loginEmail(form.username)
    if (mode === 'login') {
      return run(async () => {
        const { error } = await supabase().auth.signInWithPassword({ email, password: form.password })
        if (error) throw error
        setForm(EMPTY)
      })
    }
    const problem = signupError(form)
    if (problem) return setError(problem)
    await run(async () => {
      const invite = form.invite.trim()
      const username = form.username.trim()
      const check = await supabase().rpc('check_signup', { invite, wanted: username })
      if (check.error) throw check.error
      if (check.data === 'bad_invite') return setError('Deze uitnodigingscode klopt niet of is op.')
      if (check.data === 'username_taken') return setError('Deze gebruikersnaam is al bezet.')
      const { data, error } = await supabase().auth.signUp({
        email,
        password: form.password,
        options: { data: { invite_code: invite, username } },
      })
      if (error) throw error
      if (!data.session) throw new Error('Email not confirmed')
      setForm(EMPTY)
    })
  }

  const logOut = () =>
    run(async () => {
      // Dit toestel krijgt daarna geen meldingen meer van dit account.
      await disablePush().catch(() => {})
      const { error } = await supabase().auth.signOut({ scope: 'local' })
      if (error) throw error
    })

  const remove = () => {
    if (!confirm('Je account en alles wat online staat wordt verwijderd. Je dagboek op dit toestel blijft. Doorgaan?')) {
      return
    }
    void run(async () => {
      const { error } = await supabase().rpc('delete_account')
      if (error) throw error
      await supabase().auth.signOut({ scope: 'local' })
      setMessage('Je account is verwijderd.')
    })
  }

  const field = (key: keyof Signup, label: string, props: Record<string, string>) => (
    <label>
      {label}
      <input
        {...props}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        autoCapitalize="none"
        autoCorrect="off"
      />
    </label>
  )

  return (
    <div className="card">
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {message && <p>{message}</p>}

      {userId === undefined && <Skeleton rows={2} />}

      {userId && (
        <>
          <p>Ingelogd{profile && ` als ${profile.username}`}.</p>
          {session && profile && <AccountChange session={session} />}
          <div className="buttons">
            <button disabled={busy} onClick={() => void logOut()}>
              Uitloggen
            </button>
            <button className="danger" disabled={busy} onClick={remove}>
              Account verwijderen
            </button>
          </div>
        </>
      )}

      {userId === null && (
        <form noValidate onSubmit={(e) => void submit(e)}>
          {mode === 'signup' && field('invite', 'Uitnodigingscode', {})}
          {field('username', mode === 'signup' ? 'Gebruikersnaam (dit zien je vrienden)' : 'Gebruikersnaam', {
            autoComplete: 'username',
          })}
          {field('password', 'Wachtwoord', {
            type: 'password',
            autoComplete: mode === 'login' ? 'current-password' : 'new-password',
          })}
          {mode === 'signup' && (
            <p className="muted">
              Er is geen "wachtwoord vergeten": bewaar je wachtwoord goed. Verwijderen kan hier altijd.
            </p>
          )}
          <p className="muted">{SYNC_NOTICE}</p>
          <div className="buttons">
            <button type="submit" className="primary" disabled={busy}>
              {mode === 'login' ? 'Inloggen' : 'Account aanmaken'}
            </button>
          </div>
          <button
            type="button"
            className="link"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setError('')
              setMessage('')
            }}
          >
            {mode === 'login' ? 'Nog geen account? Maak er een aan' : 'Ik heb al een account'}
          </button>
        </form>
      )}
    </div>
  )
}
