/** Draait de app vanaf het beginscherm? */
export const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/**
 * iOS onthoudt de cameratoestemming van een beginscherm-app niet (WebKit-bug
 * 327237). De gewone camera, via een fotoveld, vraagt er niet om.
 */
const photoFirst = () => installed() && 'standalone' in navigator

const SCAN_MODE_KEY = 'fattypal-scan'
export type ScanMode = 'photo' | 'live'
export function scanMode(): ScanMode {
  const saved = localStorage.getItem(SCAN_MODE_KEY)
  return saved === 'photo' || saved === 'live' ? saved : photoFirst() ? 'photo' : 'live'
}
export const saveScanMode = (mode: ScanMode) => localStorage.setItem(SCAN_MODE_KEY, mode)

/** Gezet zodra iemand gelezen heeft dat de gegevens bij het account worden bewaard. */
export const SYNC_NOTICE_KEY = 'fattypal-sync-ok'

export const SYNC_NOTICE =
  'Als je bent ingelogd, wordt alles wat je invoert (ook je gewicht en basisgegevens) bij je account bewaard, zodat het op al je apparaten hetzelfde is. Vrienden zien daardoor niets extra. De beheerder van FattyPal kan het wel inzien.'
