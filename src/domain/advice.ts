/**
 * Advieswaarden voor volwassenen uit EFSA, "Summary of Dietary Reference Values",
 * versie 4 (september 2017): de PRI, of de AI waar geen PRI is. Hergebruik mag met
 * bronvermelding (EFSA_REFERENCE). Een stof die er niet in staat, blijft leeg.
 */
import { ageOn, type Body } from './body'
import type { NutrientKey } from './nutrients'

export const EFSA_REFERENCE =
  'Advieswaarden en cafeïneschattingen: European Food Safety Authority (EFSA), Summary of Dietary Reference Values, versie 4, september 2017, en Scientific Opinion on the safety of caffeine, 2015.'

export interface Advice {
  value: number
  note?: string
}
export type Advices = Partial<Record<NutrientKey, Advice>>

/** Gemiddelde energiebehoefte in MJ bij gemiddelde activiteit (PAL 1,6): [tot en met leeftijd, man, vrouw]. */
const ENERGY_MJ = [
  [29, 11.2, 9.0],
  [39, 10.8, 8.7],
  [49, 10.7, 8.6],
  [59, 10.5, 8.5],
  [69, 9.6, 7.8],
  [79, 9.5, 7.7],
] as const

export function adviceFor(body: Body, today: string): Advices {
  if ((body.sex !== 'man' && body.sex !== 'vrouw') || !body.birthDate) return {}
  const age = ageOn(body.birthDate, today)
  // Niet voor kinderen: die hebben eigen tabellen.
  if (!(age >= 18)) return {}
  const man = body.sex === 'man'
  const pick = (m: number, f: number): Advice => ({ value: man ? m : f })
  const calcium = age <= 24 ? 1000 : 950

  const advice: Advices = {
    potassium: pick(3500, 3500),
    calcium: pick(calcium, calcium),
    phosphorus: pick(550, 550),
    magnesium: pick(350, 300),
    iron: man ? { value: 11 } : { value: 16, note: 'Geldt vóór de overgang; daarna 11 mg.' },
    zinc: {
      value: man ? 9.4 : 7.5,
      note: `Bij veel volkoren en peulvruchten hoger, tot ${man ? '16,3' : '12,7'} mg.`,
    },
    iodine: pick(150, 150),
    selenium: pick(70, 70),
    copper: pick(1.6, 1.3),
    vitA: pick(750, 650),
    vitB2: pick(1.6, 1.6),
    vitB6: pick(1.7, 1.6),
    vitB12: pick(4, 4),
    folate: { value: 330, note: 'EFSA rekent in folaat-equivalenten; foliumzuur telt daarin zwaarder.' },
    vitC: pick(110, 95),
    vitD: { value: 15, note: 'Geldt bij weinig zon; met zon op je huid heb je minder nodig.' },
    vitE: pick(13, 11),
    vitK: { value: 70, note: 'EFSA telt alleen vitamine K1.' },
  }

  const energy = ENERGY_MJ.find(([until]) => age <= until)
  if (energy) {
    const mj = man ? energy[1] : energy[2]
    const note = 'Hangt af van je energiebehoefte; hier bij gemiddelde activiteit.'
    advice.vitB1 = { value: 0.1 * mj, note }
    advice.niacin = { value: 1.6 * mj, note: `${note} EFSA telt ook niacine die je uit eiwit maakt.` }
  }
  return advice
}
