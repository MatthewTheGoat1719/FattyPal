/**
 * Leest een getal dat met komma of punt is ingevoerd.
 * Geeft undefined bij lege of ongeldige invoer: onbekend, nooit 0.
 */
export function parseNumber(input: string): number | undefined {
  const text = input.trim()
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text)) return undefined
  return Number(text.replace(',', '.'))
}

/** Toont een getal op zijn Nederlands. Rondt alleen de weergave af. */
export function formatNumber(value: number, maxDecimals = 1): string {
  return new Intl.NumberFormat('nl-NL', { maximumFractionDigits: maxDecimals }).format(value)
}
