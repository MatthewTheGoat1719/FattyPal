import { useEffect, useState } from 'react'
import { DEFAULT_TIMES, disablePush, enablePush, loadPush, notYet, NO_PUSH, pushActive, pushSupported, savePush, testPush, type PushSettings as Settings } from '../cloud/push'
import { MEALS, type Meal } from '../domain/log'
import { installed } from '../lib/installed'
import { Skeleton } from './Skeleton'

type State = 'loading' | 'off' | 'on' | 'not-yet' | 'error'

/** Meldingen aanzetten op dit toestel en kiezen waarvoor. */
export function PushSettings({ userId }: { userId: string }) {
  const [state, setState] = useState<State>('loading')
  const [settings, setSettings] = useState<Settings>(NO_PUSH)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const supported = pushSupported()

  useEffect(() => {
    if (!supported) return
    let current = true
    Promise.all([pushActive(userId), loadPush(userId)]).then(
      ([active, saved]) => {
        if (!current) return
        setSettings(saved)
        setState(active ? 'on' : 'off')
      },
      (error) => current && setState(notYet(error) ? 'not-yet' : 'error'),
    )
    return () => {
      current = false
    }
  }, [supported, userId])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch {
      setMessage('Dat is niet gelukt. Probeer het opnieuw met internet.')
    } finally {
      setBusy(false)
    }
  }

  const change = (next: Settings) => {
    const before = settings
    setSettings(next)
    void run(async () => {
      try {
        await savePush(userId, next)
      } catch (error) {
        setSettings(before)
        throw error
      }
    })
  }

  if (!supported) {
    return (
      <p>
        {installed()
          ? 'Dit toestel ondersteunt geen meldingen.'
          : 'Zet FattyPal eerst op je beginscherm: open de app in Safari, tik op Deel en dan op "Zet op beginscherm". Open hem daarna vanaf het beginscherm.'}
      </p>
    )
  }
  if (state === 'loading') return <Skeleton kind="settings" rows={3} net />
  if (state === 'not-yet') return <p className="muted">Meldingen zijn nog niet aangezet door de maker van FattyPal.</p>
  if (state === 'error') return <p className="muted">Meldingen instellen kan alleen met internet.</p>

  if (state === 'off') {
    return (
      <>
        <p>Een herinnering als je een maaltijd nog niet hebt gelogd, en een melding bij berichten van vrienden. Je kiest zelf wat je krijgt.</p>
        <button
          type="button"
          className="primary big"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              if ((await enablePush()) === 'on') setState('on')
              else setMessage('Meldingen staan uit voor FattyPal. Zet ze aan bij Instellingen, Meldingen, FattyPal op je iPhone.')
            })
          }
        >
          Meldingen aanzetten
        </button>
        {message && <p className="warnings">{message}</p>}
      </>
    )
  }

  return (
    <>
      {(Object.keys(MEALS) as Meal[]).map((meal) => (
        <div className="pushrow" key={meal}>
          <span>{MEALS[meal]}</span>
          {settings[meal] !== null && (
            <input
              type="time"
              aria-label={`Tijd voor ${MEALS[meal].toLowerCase()}`}
              value={settings[meal]}
              onChange={(e) => e.target.value && change({ ...settings, [meal]: e.target.value })}
            />
          )}
          <label className="row switch">
            <input
              type="checkbox"
              aria-label={`Herinnering voor ${MEALS[meal].toLowerCase()}`}
              checked={settings[meal] !== null}
              onChange={(e) => change({ ...settings, [meal]: e.target.checked ? DEFAULT_TIMES[meal] : null })}
            />
          </label>
        </div>
      ))}
      <p className="muted">Je krijgt alleen een herinnering als er bij die maaltijd nog niets staat.</p>
      <label className="row switch">
        <span>Vrienden en berichten</span>
        <input type="checkbox" checked={settings.friends} onChange={(e) => change({ ...settings, friends: e.target.checked })} />
      </label>
      <p className="muted">Bij een berichtje, duimpje of vriendschapsverzoek, en bij een bericht van de maker.</p>
      {settings.friends && (
        <>
          <label className="row switch">
            <span>Varkensalarm</span>
            <input type="checkbox" checked={settings.pigs !== false} onChange={(e) => change({ ...settings, pigs: e.target.checked })} />
          </label>
          <p className="muted">Als een vriend een vet varken is geweest.</p>
        </>
      )}
      <div className="buttons">
        <button
          type="button"
          className="blue"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await testPush()
              setMessage('Onderweg. De melding komt binnen een minuut of twee.')
            })
          }
        >
          Stuur een proefmelding
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await disablePush()
              setState('off')
            })
          }
        >
          Zet uit op dit toestel
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      <p className="muted">
        De server bewaart je gekozen tijden en het adres van dit toestel, en kijkt of er bij een maaltijd iets is gelogd, niet wat. Tijden zijn Nederlandse tijd.
      </p>
    </>
  )
}
