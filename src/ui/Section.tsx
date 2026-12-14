import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Inklapbaar onderdeel van het accountscherm. */
export function Section({ title, hint, open, children }: { title: string; hint?: string; open?: boolean; children: ReactNode }) {
  // Alleen de beginstand: daarna klapt de gebruiker zelf open en dicht.
  const [initial] = useState(open ?? false)
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (initial) ref.current?.scrollIntoView({ block: 'start' })
  }, [initial])

  return (
    <details ref={ref} className="card section" open={initial}>
      <summary>
        <span>
          {title}
          {hint && <small>{hint}</small>}
        </span>
      </summary>
      <div className="sectionbody">{children}</div>
    </details>
  )
}
