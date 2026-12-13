import type { ReactNode } from 'react'

/** Venster dat van onderen over het dagscherm schuift. */
export function Popup({ onClose, step, children }: { onClose: () => void; step: string; children: ReactNode }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="popup" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="popup-bar" aria-label="Sluiten" onClick={onClose} />
        {/* De sleutel zet een nieuwe stap weer bovenaan. */}
        <div key={step} className="popup-body">
          {children}
        </div>
      </div>
    </div>
  )
}
