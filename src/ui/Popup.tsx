import type { ReactNode } from 'react'
import { useSwipeDown } from './useSwipeDown'

interface Props {
  onClose: () => void
  step: string
  /** Alleen aan het streepje dicht te slepen. */
  handleOnly?: boolean
  children: ReactNode
}

/** Venster dat van onderen over het dagscherm schuift. */
export function Popup({ onClose, step, handleOnly, children }: Props) {
  const box = useSwipeDown(onClose, handleOnly)
  return (
    <div className="backdrop" onClick={onClose}>
      <div ref={box} className="popup" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="popup-bar" aria-label="Sluiten" onClick={onClose} />
        {/* De sleutel zet een nieuwe stap weer bovenaan. */}
        <div key={step} className="popup-body">
          {children}
        </div>
      </div>
    </div>
  )
}
