import { useState } from 'react'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'
import { forgetUploaded, removeOnline } from '../cloud/sync'
import type { Session } from '../cloud/useSession'

/** Wat mogen vrienden zien? Staat standaard uit. */
export function Sharing({ session, status }: { session: Session; status: string }) {
  const { userId, profile, refresh } = session
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!userId || !profile) return null

  async function set(column: 'share_diary' | 'share_goals', on: boolean) {
    setBusy(true)
    setError('')
    const { error } = await supabase().from('profiles').update({ [column]: on }).eq('id', userId!)
    if (error) setError(authMessage(error.message))
    else if (column === 'share_diary') {
      // Aan: alles opnieuw sturen. Uit: ook echt van de server halen.
      if (on) forgetUploaded(userId!)
      else await removeOnline(userId!).catch(() => setError('Verbergen is gelukt, wissen niet. Zet het later nog eens uit.'))
    }
    setBusy(false)
    refresh()
  }

  const toggle = (column: 'share_diary' | 'share_goals', label: string) => (
    <label className="row switch">
      {label}
      <input
        type="checkbox"
        checked={profile[column] === true}
        disabled={busy}
        onChange={(e) => void set(column, e.target.checked)}
      />
    </label>
  )

  return (
    <div className="card">
      {toggle('share_diary', 'Mijn dagboek delen met vrienden')}
      {profile.share_diary && toggle('share_goals', 'Ook mijn doelen delen')}
      <p className="muted">
        {profile.share_diary
          ? 'Geaccepteerde vrienden zien per dag wat en hoeveel je at.'
          : 'Uit: er staat niets van je dagboek online.'}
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
