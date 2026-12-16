import { useEffect, useState } from 'react'
import { installed, SYNC_NOTICE_KEY } from '../lib/installed'
import { authMessage } from './signup'
import { syncAll } from './sync'
import type { Session } from './useSession'
import { syncVault } from './vault'

/** Op dit toestel staan de gegevens van een ander account. */
export const OTHER_ACCOUNT = 'De gegevens op dit toestel horen bij een ander account.'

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
  const accepted = localStorage.getItem(SYNC_NOTICE_KEY) === '1'

  useEffect(() => {
    // Ook als er nog niets kan, staat bij Account waarom.
    if (!ready) {
      return setStatus(
        !userId ? '' : outdated ? 'Voer eerst de nieuwste schema.sql uit in Supabase.' : 'Je account wordt opgehaald. Controleer je internet.',
      )
    }
    setStatus((now) => (now === 'Online bijgewerkt.' ? now : 'Bezig met synchroniseren…'))
    let current = true
    /** Eerst de eigen apparaten gelijk maken, dan pas delen. */
    const run = async () => {
      // Niet "bijgewerkt" melden zolang het dagboek nog niet wordt bewaard.
      let message = accepted ? 'Online bijgewerkt.' : 'Nog niet gesynchroniseerd: tik op het dagscherm op Begrepen.'
      try {
        if (accepted) {
          try {
            const result = await syncVault(userId!, installed())
            if (result === 'changed') onShared()
            if (result === 'other-account') message = OTHER_ACCOUNT
          } catch (problem) {
            const { code, message: text } = problem as { code?: string; message: string }
            message =
              code === 'PGRST205' || code === '42P01'
                ? 'Voer eerst de nieuwste schema.sql uit in Supabase.'
                : `Nog niet gesynchroniseerd. ${authMessage(text)}`
          }
        }
        if (await syncAll({ userId: userId!, diary, goals, foods })) onShared()
      } catch (problem) {
        message = `Nog niet online. ${authMessage((problem as Error).message)}`
      }
      if (current) setStatus(message)
    }
    void run()
    const wake = () => void (document.visibilityState === 'visible' && run())
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      current = false
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [ready, outdated, accepted, userId, diary, goals, foods, version, onShared])

  return status
}
