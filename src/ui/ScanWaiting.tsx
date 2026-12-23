import { ScreenHead } from './ScreenHead'

/** Het scanscherm zolang de barcodelezer nog laadt. */
export const ScanWaiting = ({ onBack }: { onBack: () => void }) => (
  <>
    <header>
      <button onClick={onBack}>‹ Terug</button>
    </header>
    <ScreenHead tone="today" title="Scan de barcode">
      <p>Houd de streepjescode recht voor de camera, op ongeveer 15 cm.</p>
    </ScreenHead>
    <div className="viewfinder waiting" role="status" aria-label="Camera starten…" />
  </>
)
