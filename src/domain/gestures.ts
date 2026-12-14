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
