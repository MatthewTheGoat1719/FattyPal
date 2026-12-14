/** Water en koffie, los van het eten. */
export interface Drink {
  id: string
  date: string
  createdAt: string
  kind: 'water' | 'coffee'
  ml: number
  /** Alleen bij koffie: geschatte cafeïne in mg. */
  caffeine?: number
  name?: string
}

export interface DrinkSettings {
  /** Inhoud van je glas in ml. */
  glass: number
  /** Dagdoel water in ml; ontbreekt als je er geen wilt. */
  goal?: number
}

export const DEFAULT_SETTINGS: DrinkSettings = { glass: 250 }

/**
 * Schattingen van EFSA (2015): een kop filterkoffie van 200 ml bevat ongeveer
 * 90 mg cafeïne, een espresso van 60 ml ongeveer 80 mg. Echte koffie varieert.
 */
export const COFFEES = [
  { name: 'Filterkoffie', ml: 200, caffeine: 90 },
  { name: 'Espresso', ml: 60, caffeine: 80 },
] as const

/** Voor een eigen kop zonder opgegeven cafeïne: als filterkoffie van die grootte. */
export const estimateCaffeine = (ml: number) => (ml * COFFEES[0].caffeine) / COFFEES[0].ml

export const isVolume = (ml: number) => ml > 0 && ml <= 5000
export const isCaffeine = (mg: number) => mg >= 0 && mg <= 1000

export function drinkTotals(drinks: Drink[]) {
  let water = 0
  let cups = 0
  let caffeine = 0
  for (const drink of drinks) {
    if (drink.kind === 'water') water += drink.ml
    else {
      cups += 1
      caffeine += drink.caffeine ?? 0
    }
  }
  return { water, cups, caffeine }
}
