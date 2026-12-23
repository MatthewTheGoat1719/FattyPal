import { useEffect, useRef, useState, type ReactNode } from 'react'

export const HOLD_MS = 900

/** Wissen gaat pas door als je de knop even ingedrukt houdt. */
export function HoldButton({ onConfirm, question, children }: { onConfirm: () => void; question: string; children: ReactNode }) {
  const [state, setState] = useState<'idle' | 'holding' | 'short'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const release = () => {
    if (state !== 'holding') return
    clearTimeout(timer.current)
    setState('short')
  }

  return (
    <button
      type="button"
      className={state === 'holding' ? 'danger hold holding' : 'danger hold'}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        setState('holding')
        timer.current = setTimeout(() => {
          setState('idle')
          onConfirm()
        }, HOLD_MS)
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      // Toetsenbord en schermlezer kunnen niet ingedrukt houden: gewoon vragen.
      onClick={(e) => {
        if (e.detail === 0 && confirm(question)) onConfirm()
      }}
    >
      <span>{state === 'holding' ? 'Blijf ingedrukt houden…' : state === 'short' ? 'Houd ingedrukt om te wissen' : children}</span>
    </button>
  )
}
