import { useState } from 'react'

interface Props {
  text: string
  onSave: (text: string) => void
}

/** Eigen tekstje of quote, per dag. */
export function DailyText({ text, onSave }: Props) {
  const [draft, setDraft] = useState<string>()

  if (draft === undefined) {
    return (
      <button className={text ? 'quote' : 'quote empty'} onClick={() => setDraft(text)}>
        {text || '+ Tekst of quote voor deze dag'}
      </button>
    )
  }
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(draft.trim())
        setDraft(undefined)
      }}
    >
      <textarea
        autoFocus
        aria-label="Tekst voor deze dag"
        maxLength={200}
        rows={3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="buttons">
        <button type="submit" className="primary">
          Bewaar
        </button>
        <button type="button" onClick={() => setDraft(undefined)}>
          Annuleer
        </button>
      </div>
    </form>
  )
}
