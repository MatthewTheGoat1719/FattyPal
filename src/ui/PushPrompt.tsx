import { useEffect, useState } from 'react'
import { declinePush, enablePush, loadPush, mayAskPush, pushActive, pushDeclined, pushSupported } from '../cloud/push'
import { installed } from '../lib/installed'
import { Popup } from './Popup'
import { PushSettings } from './PushSettings'

type Step = 'hidden' | 'ask' | 'choose'

/** Vraagt bij het openen van de app om meldingen aan te zetten, zolang ze op dit toestel nog uit staan. */
export function PushPrompt({ userId, quiet }: { userId: string; quiet: boolean }) {
  const [step, setStep] = useState<Step>('hidden')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const supported = pushSupported()
    if (!mayAskPush({ installed: installed(), supported, permission: supported ? Notification.permission : undefined, declined: pushDeclined() })) return
    let current = true
    // loadPush mislukt zonder internet of zonder de nieuwste schema.sql; dan niet vragen.
    Promise.all([pushActive(userId), loadPush(userId)]).then(
      ([active]) => current && !active && setStep('ask'),
      () => {},
    )
    return () => {
      current = false
    }
  }, [userId])

  // Niet door iets heen komen waar je mee bezig bent.
  if (step === 'hidden' || quiet) return null
  const close = () => setStep('hidden')

  async function enable() {
    setBusy(true)
    setMessage('')
    try {
      if ((await enablePush()) === 'on') setStep('choose')
      else setMessage('Meldingen staan uit voor FattyPal. Zet ze aan bij Instellingen, Meldingen, FattyPal op je iPhone.')
    } catch {
      setMessage('Dat is niet gelukt. Probeer het opnieuw met internet.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Popup step={step} handleOnly onClose={close}>
      <div className="pushprompt">
        {step === 'ask' ? (
          <>
            <h2>Meldingen aanzetten?</h2>
            <p>Een herinnering als je een maaltijd nog niet hebt gelogd, en een melding bij berichten van vrienden. Je kiest zelf wat je krijgt.</p>
            <button type="button" className="primary big" disabled={busy} onClick={() => void enable()}>
              Meldingen aanzetten
            </button>
            {message && <p className="warnings">{message}</p>}
            <div className="buttons">
              <button type="button" onClick={close}>
                Niet nu
              </button>
              <button
                type="button"
                onClick={() => {
                  declinePush()
                  close()
                }}
              >
                Vraag dit niet meer
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Waarvoor wil je een melding?</h2>
            <PushSettings userId={userId} />
            <button type="button" className="primary big" onClick={close}>
              Klaar
            </button>
          </>
        )}
      </div>
    </Popup>
  )
}
