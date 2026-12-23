/** -1 = naar de vorige, 1 = naar de volgende, 0 = geen veeg. */
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  // Duidelijk horizontaal, anders is het scrollen.
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return 0
  return dx < 0 ? 1 : -1
}

/** Zo ver schuift een regel mee bij het vegen naar links (0 = niet). */
export function rowOffset(dx: number, dy: number, dragging: boolean): number {
  if (dx >= 0) return 0
  // Pas beginnen als het duidelijk horizontaal is, anders is het scrollen.
  if (!dragging && (dx > -12 || -dx < Math.abs(dy) * 1.5)) return 0
  return Math.max(dx, -240)
}

/** Ver genoeg geveegd om de regel te wissen. */
export const deletesRow = (offset: number) => offset <= -110

/** Hoe ver een knop meetrekt met een vinger op (dx, dy) van zijn midden. */
export function magnet(dx: number, dy: number, reach = 90, max = 8): { x: number; y: number } {
  const distance = Math.hypot(dx, dy)
  if (distance === 0 || distance >= reach) return { x: 0, y: 0 }
  // Sterker naarmate je dichterbij bent, maar vlak bij het midden weer rustig.
  const pull = Math.min(distance * 0.35, max) * (1 - distance / reach)
  return { x: (dx / distance) * pull, y: (dy / distance) * pull }
}

/** Kanteling in graden bij een veegsnelheid in pixels per milliseconde. */
export const tiltFor = (velocity: number) => Math.max(-7, Math.min(7, velocity * 6))
