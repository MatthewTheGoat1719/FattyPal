import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Laat het laadscherm overvloeien in de echte inhoud, in plaats van te verspringen. */
export function Handoff({ loading, skeleton, children }: { loading: boolean; skeleton: ReactNode; children: ReactNode }) {
  const since = useRef<number>(undefined)
  const [leaving, setLeaving] = useState(false)

  useLayoutEffect(() => {
    if (loading) {
      since.current ??= performance.now()
      return
    }
    // Heel kort laden was nog niet te zien: dan ook niet laten vervagen.
    const seen = since.current !== undefined && performance.now() - since.current > 250
    since.current = undefined
    if (!seen) return
    setLeaving(true)
    const timer = setTimeout(() => setLeaving(false), 320)
    return () => {
      clearTimeout(timer)
      setLeaving(false)
    }
  }, [loading])

  return (
    <div className="handoff">
      {(loading || leaving) && (
        <div className={leaving ? 'handout' : undefined} aria-hidden={leaving || undefined}>
          {skeleton}
        </div>
      )}
      {!loading && <div className={leaving ? 'handin' : undefined}>{children}</div>}
    </div>
  )
}
