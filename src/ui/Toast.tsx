import { useEffect } from 'react'

export interface Notice {
  /** Nieuw bij elke melding, zodat de tijd opnieuw begint. */
  id: number
  text: string
  undo: () => void
}

/** Korte melding onderaan, met de mogelijkheid het terug te draaien. */
export function Toast({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000)
    return () => clearTimeout(timer)
  }, [notice.id, onClose])

  return (
    <div className="toast" role="status">
      <span>{notice.text}</span>
      <button
        type="button"
        className="link"
        onClick={() => {
          notice.undo()
          onClose()
        }}
      >
        Ongedaan maken
      </button>
    </div>
  )
}
