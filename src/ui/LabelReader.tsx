import { useState, type ChangeEvent } from 'react'
import { readLabelPhoto } from '../cloud/label'
import type { LabelResult } from '../domain/label'

/** Foto van de voedingswaardetabel; de waarden worden alleen vooraf ingevuld. */
export function LabelReader({ onRead }: { onRead: (result: LabelResult) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      onRead(await readLabelPhoto(file))
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(false)
  }

  return (
    <div className="card labelreader">
      <label className="filebutton" aria-busy={busy}>
        {busy ? 'Etiket lezen…' : 'Foto van het etiket'}
        <input type="file" accept="image/*" disabled={busy} onChange={(e) => void pick(e)} />
      </label>
      <p className="muted">AI vult de voedingswaarden vast in. De foto gaat daarvoor naar Cloudflare en wordt niet bewaard.</p>
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
