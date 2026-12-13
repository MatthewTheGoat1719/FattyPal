import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../cloud/client'
import { authMessage, signupError, type Signup } from '../cloud/signup'

interface Profile {
  username: string
  display_name: string
}

const EMPTY: Signup = { invite: '', username: '', displayName: '', email: '', password: '' }

/** Account aanmaken, inloggen, uitloggen en verwijderen. */
export default function Account() {
  /** undefined = nog aan het kijken, null = niet ingelogd. */
  const [userId, setUserId] = useState<string | null>()
  const [profile, setProfile] = useState<Profile>()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setProfile(undefined)
    if (!userId) return
    let current = true
    void supabase()
      .from('profiles')
      .select('username, display_name')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!current) return
        if (data) setProfile(data)
        else if (error) setError(authMessage(error.message))
      })
    return () => {
      current = false
    }
  }, [userId])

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
    const email = form.email.trim()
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
      const check = await supabase().rpc('check_signup', { invite, wanted: form.username })
      if (check.error) throw check.error
      if (check.data === 'bad_invite') return setError('Deze uitnodigingscode klopt niet of is op.')
      if (check.data === 'username_taken') return setError('Deze gebruikersnaam is al bezet.')
      const { data, error } = await supabase().auth.signUp({
        email,
        password: form.password,
        options: { data: { invite_code: invite, username: form.username, display_name: form.displayName.trim() } },
      })
      if (error) throw error
      setForm(EMPTY)
      if (!data.session) {
        setMode('login')
        setMessage('Je account is aangemaakt. Bevestig je e-mailadres en log daarna in.')
      }
    })
  }

  const logOut = () =>
    run(async () => {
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

      {userId === undefined && <p className="muted">Even kijken…</p>}

      {userId && (
        <>
          <p>
            Ingelogd{profile && ` als ${profile.display_name} (${profile.username})`}. Je dagboek wordt nog niet online
            bewaard; dat komt in de volgende stap.
          </p>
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
          {mode === 'signup' && (
            <>
              {field('invite', 'Uitnodigingscode', { autoCapitalize: 'none' })}
              {field('username', 'Gebruikersnaam', { autoCapitalize: 'none', autoComplete: 'username' })}
              {field('displayName', 'Naam die je vrienden zien', { autoComplete: 'nickname' })}
            </>
          )}
          {mode === 'signup' && (
            <p className="muted">
              Online worden je e-mailadres, gebruikersnaam en naam bewaard. Verwijderen kan hier altijd.
            </p>
          )}
          {field('email', 'E-mailadres', { type: 'email', autoCapitalize: 'none', autoComplete: 'email' })}
          {field('password', 'Wachtwoord', {
            type: 'password',
            autoComplete: mode === 'login' ? 'current-password' : 'new-password',
          })}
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
