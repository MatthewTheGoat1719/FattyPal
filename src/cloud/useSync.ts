import { useEffect, useState } from 'react'
import { authMessage } from './signup'
import { syncDiary } from './sync'
import type { Session } from './useSession'

/**
 * Zet het dagboek online als delen aanstaat: bij het openen, na elke wijziging
 * (version) en als het internet terug is. Geeft een melding als het niet lukt.
 */
export function useSync(session: Session, version: number): string {
  const { userId, profile } = session
  const on = profile?.share_diary === true
  const goals = profile?.share_goals === true
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!userId || !on) return setStatus('')
    let current = true
    const run = () =>
      syncDiary({ userId, goals }).then(
        () => current && setStatus('Online bijgewerkt.'),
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
  }, [userId, on, goals, version])

  return status
}
