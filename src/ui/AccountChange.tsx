import { useState, type FormEvent } from 'react'
import { supabase } from '../cloud/client'
import { authMessage, loginEmail } from '../cloud/signup'
import type { Session } from '../cloud/useSession'

const ANSWERS: Record<string, string> = {
  username_taken: 'Deze gebruikersnaam is al bezet.',
  invalid: 'Gebruikersnaam: 3 tot 20 tekens; alleen letters, cijfers en _.',
}

/** Gebruikersnaam en wachtwoord wijzigen. */
export function AccountChange({ session }: { session: Session }) {
  const profile = session.profile!
  const [name, setName] = useState(profile.username)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(e: FormEvent, action: () => Promise<string | undefined>, done: string) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const problem = await action()
      if (problem) setError(problem)
      else setMessage(done)
    } catch (problem) {
      setError(authMessage((problem as Error).message))
    }
    setBusy(false)
  }

  const rename = (e: FormEvent) =>
    run(
      e,
      async () => {
        const { data, error } = await supabase().rpc('rename_account', { wanted: name.trim() })
        if (error) throw error
        if (data !== 'ok') return ANSWERS[data as string]
        await supabase().auth.refreshSession()
        session.refresh()
      },
      'Naam gewijzigd. Log voortaan met deze naam in.',
    )

  const changePassword = (e: FormEvent) =>
    run(
      e,
      async () => {
        if (next.length < 10) return 'Kies een wachtwoord van minstens 10 tekens.'
        // Eerst het huidige controleren: een open telefoon mag niet genoeg zijn.
        const check = await supabase().auth.signInWithPassword({ email: loginEmail(profile.username), password: current })
        if (check.error) return 'Je huidige wachtwoord klopt niet.'
        const { error } = await supabase().auth.updateUser({ password: next })
        if (error) throw error
        setCurrent('')
        setNext('')
      },
      'Wachtwoord gewijzigd.',
    )

  return (
    <>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {message && <p>{message}</p>}
      <details>
        <summary>Naam wijzigen</summary>
        <form onSubmit={(e) => void rename(e)}>
          <label>
            Gebruikersnaam (dit zien je vrienden)
            <input value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" />
          </label>
          <button type="submit" className="primary" disabled={busy || name.trim() === profile.username}>
            Bewaar naam
          </button>
        </form>
      </details>
      <details>
        <summary>Wachtwoord wijzigen</summary>
        <form onSubmit={(e) => void changePassword(e)}>
          <label>
            Huidig wachtwoord
            <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label>
            Nieuw wachtwoord
            <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={busy || !current || !next}>
            Bewaar wachtwoord
          </button>
        </form>
      </details>
    </>
  )
}
