import { useState, type ChangeEvent } from 'react'
import { readLabelPhoto } from '../cloud/label'
import type { LabelResult } from '../domain/label'

/** Foto van de voedingswaardetabel; de waarden worden alleen vooraf ingevuld. */
export function LabelReader({ onRead }: { onRead: (result: LabelResult) => void }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const busy = state === 'busy'
  const [error, setError] = useState('')

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setState('busy')
    try {
      const result = await readLabelPhoto(file)
      setState('done')
      setTimeout(() => setState((now) => (now === 'done' ? 'idle' : now)), 1200)
      onRead(result)
    } catch (problem) {
      setState('idle')
      setError((problem as Error).message)
    }
  }

  return (
    <div className="card labelreader">
      <label className={`filebutton progressbutton ${state}`} aria-busy={busy}>
        <i className="fill" aria-hidden="true" />
        <span>{busy ? 'Etiket lezen…' : state === 'done' ? 'Gelezen ✓' : 'Foto van het etiket'}</span>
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
