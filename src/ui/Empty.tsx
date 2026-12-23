import type { ReactNode } from 'react'

/** Een leeg scherm of lege lijst: het varken, wat er aan de hand is en wat je kunt doen. */
export function Empty({ title, children, alert, action }: { title: string; children?: ReactNode; alert?: boolean; action?: ReactNode }) {
  return (
    <div className={alert ? 'empty failed' : 'empty'} role={alert ? 'alert' : undefined}>
      <span className="emptypig">
        <img src="/logo.png" alt="" />
      </span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

/** Laden is niet gelukt: zeg waarom, met een knop om het opnieuw te proberen. */
export const Failed = ({ reason, onRetry }: { reason: string; onRetry: () => void }) => (
  <Empty
    alert
    title="Laden is niet gelukt"
    action={
      <button type="button" className="blue" onClick={onRetry}>
        Probeer opnieuw
      </button>
    }
  >
    {reason}
  </Empty>
)
