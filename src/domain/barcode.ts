/** Controleert lengte en controlecijfer van EAN-8, UPC-A en EAN-13. */
export function isValidBarcode(code: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false
  const digits = [...code].map(Number)
  const check = digits.pop()!
  // Vanaf rechts tellen de cijfers om en om 3 en 1 keer.
  const sum = digits.reverse().reduce((total, d, i) => total + d * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === check
}

/** UPC-A wordt soms als EAN-13 met een 0 ervoor gelezen. */
export const sameBarcode = (a: string, b: string) => a !== '' && a.replace(/^0+/, '') === b.replace(/^0+/, '')
