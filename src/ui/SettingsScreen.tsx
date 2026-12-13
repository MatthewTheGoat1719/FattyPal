import { lazy, Suspense, useEffect, useState } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from '../cloud/config'
import { createBackup, describeBackup, parseBackup, restoreBackup, type Backup } from '../backup'
import { toDateString, today } from '../domain/dates'
import { NEVO_REFERENCE } from '../domain/nevo'
import { OFF_REFERENCE } from '../domain/off'
import { LAST_BACKUP_KEY } from '../domain/reminder'

// Pas laden als het nodig is: de bibliotheek is groot.
const Account = lazy(() => import('./Account'))

interface Props {
  onRestored: () => void
}

export function SettingsScreen({ onRestored }: Props) {
  // Vooraf klaarzetten: iOS staat delen alleen direct na een tik toe.
  const [prepared, setPrepared] = useState<{ file: File; backup: Backup }>()
  const [last, setLast] = useState(() => localStorage.getItem(LAST_BACKUP_KEY))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    createBackup()
      .then((backup) => {
        const name = `fattypal-backup-${toDateString(new Date(backup.createdAt))}.json`
        const file = new File([JSON.stringify(backup)], name, { type: 'application/json' })
        if (current) setPrepared({ file, backup })
      })
      .catch(() => setError('De gegevens konden niet worden gelezen.'))
    return () => {
      current = false
    }
  }, [round])

  async function save() {
    if (!prepared) return
    setError('')
    setMessage('')
    const data = { files: [prepared.file] }
    try {
      if (navigator.canShare?.(data)) {
        await navigator.share(data)
      } else {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(prepared.file)
        link.download = prepared.file.name
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
      }
    } catch (problem) {
      // Zelf geannuleerd is geen fout.
      if ((problem as Error).name !== 'AbortError') setError('De back-up kon niet worden opgeslagen.')
      return
    }
    localStorage.setItem(LAST_BACKUP_KEY, today())
    setLast(today())
  }

  async function restore(file: File) {
    setError('')
    setMessage('')
    try {
      const backup = parseBackup(await file.text())
      const now = await createBackup()
      const question =
        `Terugzetten vervangt alles op dit toestel.\n\n` +
        `Nu: ${describeBackup(now)}.\n` +
        `Back-up van ${toDateString(new Date(backup.createdAt))}: ${describeBackup(backup)}.\n\nDoorgaan?`
      if (!confirm(question)) return
      await restoreBackup(backup)
      setMessage(`Teruggezet: ${describeBackup(backup)}.`)
      setRound((r) => r + 1)
      onRestored()
    } catch (problem) {
      setError((problem as Error).message || 'Terugzetten is niet gelukt. Er is niets veranderd.')
    }
  }

  async function shareApp() {
    setError('')
    setMessage('')
    const url = window.location.origin
    try {
      if (navigator.share) await navigator.share({ title: 'FattyPal', url })
      else {
        await navigator.clipboard.writeText(url)
        setMessage('De link is gekopieerd.')
      }
    } catch (problem) {
      if ((problem as Error).name !== 'AbortError') setError(`Delen is niet gelukt. Het adres is ${url}`)
    }
  }

  return (
    <>
      <h1>Instellingen</h1>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
      {message && <p className="card">{message}</p>}

      {SUPABASE_URL && SUPABASE_KEY && (
        <>
          <h3>Account</h3>
          <Suspense fallback={<p className="muted">Even laden…</p>}>
            <Account />
          </Suspense>
        </>
      )}

      <h3>Back-up</h3>
      <div className="card">
        <p>
          Je dagboek staat alleen op dit toestel. Bewaar af en toe een back-up, bijvoorbeeld in iCloud Drive via
          "Bewaar in Bestanden".
        </p>
        {prepared && <p className="muted">Nu op dit toestel: {describeBackup(prepared.backup)}.</p>}
        <p className="muted">Laatste back-up: {last ?? 'nog nooit'}</p>
        <div className="buttons">
          <button className="primary" disabled={!prepared} onClick={() => void save()}>
            Back-up opslaan
          </button>
          <label className="filebutton">
            Terugzetten
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                // Leegmaken, zodat hetzelfde bestand nog eens gekozen kan worden.
                e.target.value = ''
                if (file) void restore(file)
              }}
            />
          </label>
        </div>
      </div>

      <h3>Delen</h3>
      <div className="card">
        <p>
          Stuur de link naar iemand in je kring. Die opent hem in Safari en zet de app op het beginscherm. Iedereen
          heeft een eigen dagboek; jouw gegevens gaan niet mee.
        </p>
        <button onClick={() => void shareApp()}>Deel FattyPal</button>
      </div>

      <h3>Goed om te weten</h3>
      <div className="card">
        <p>
          <strong>Onbekend</strong> is iets anders dan 0. Staat er "minstens", dan ontbreekt de waarde bij een deel van
          wat je at.
        </p>
        <p>
          <strong>Rauw of bereid:</strong> kies het product zoals je het woog.
        </p>
      </div>

      <h3>Bronnen</h3>
      <div className="card">
        <p>{NEVO_REFERENCE}</p>
        <p>{OFF_REFERENCE}</p>
      </div>
      <p className="muted">Versie {__APP_VERSION__}</p>
    </>
  )
}
