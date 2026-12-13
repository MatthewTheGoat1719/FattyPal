export interface Weight {
  id: string
  /** Lokale datum en tijd: jjjj-mm-ddTuu:mm. */
  at: string
  kg: number
}

export interface Body {
  heightCm?: number
  /** jjjj-mm-dd */
  birthDate?: string
  sex?: 'man' | 'vrouw' | 'anders'
}

export const isWeightValue = (kg: number) => kg >= 20 && kg <= 400
export const isHeightValue = (cm: number) => cm >= 50 && cm <= 260

/** Nu, in de vorm die een datum-en-tijdveld verwacht (lokale tijd). */
export function nowLocal(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}T${two(now.getHours())}:${two(now.getMinutes())}`
}

export function bmi(kg: number, heightCm: number): number {
  return kg / (heightCm / 100) ** 2
}

export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years
}

/**
 * Plaats van elke meting in een grafiek van width bij height: de tijd loopt
 * naar rechts op schaal, het gewicht omhoog tussen low en high.
 */
export function chartScale(weights: Weight[], width: number, height: number) {
  const times = weights.map((w) => new Date(w.at).getTime())
  const first = Math.min(...times)
  const span = Math.max(...times) - first
  const values = weights.map((w) => w.kg)
  // Minstens 2 kg hoog, zodat kleine schommelingen niet enorm lijken.
  const middle = (Math.min(...values) + Math.max(...values)) / 2
  const half = Math.max((Math.max(...values) - Math.min(...values)) / 2 + 0.5, 1)
  const low = middle - half
  const high = middle + half
  const points = weights.map((w, i) => ({
    ...w,
    x: span ? ((times[i] - first) / span) * width : width / 2,
    y: height - ((w.kg - low) / (high - low)) * height,
  }))
  return { low, high, points }
}
