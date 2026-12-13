import { useEffect, useState } from 'react'
import { authMessage } from './signup'
import { syncAll } from './sync'
import type { Session } from './useSession'

/**
 * Werkt online bij zodra je ingelogd bent: bij het openen, na elke wijziging
 * (version) en als het internet terug is. Geeft een melding als het niet lukt.
 */
export function useSync(session: Session, version: number, onShared: () => void): string {
  const { userId, profile, outdated } = session
  const ready = Boolean(userId && profile && !outdated)
  const diary = profile?.share_diary === true
  const goals = profile?.share_goals === true
  const foods = profile?.share_foods === true
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!ready) return setStatus('')
    let current = true
    const run = () =>
      syncAll({ userId: userId!, diary, goals, foods }).then(
        (changed) => {
          if (changed) onShared()
          if (current) setStatus('Online bijgewerkt.')
        },
        (problem: Error) => current && setStatus(`Nog niet online. ${authMessage(problem.message)}`),
      )
    void run()
    const wake = () => void (document.visibilityState === 'visible' && run())
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      current = false
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [ready, userId, diary, goals, foods, version, onShared])

  return status
}
