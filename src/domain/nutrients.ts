export type NutrientUnit = 'kcal' | 'g' | 'mg' | 'µg'

interface Definition {
  label: string
  unit: NutrientUnit
  /** true: een van de acht waarden uit het dagoverzicht */
  main?: boolean
}

export const NUTRIENTS = {
  energy: { label: 'Energie', unit: 'kcal', main: true },
  protein: { label: 'Eiwit', unit: 'g', main: true },
  carbs: { label: 'Koolhydraten', unit: 'g', main: true },
  sugars: { label: 'waarvan suikers', unit: 'g', main: true },
  fat: { label: 'Vet', unit: 'g', main: true },
  satFat: { label: 'waarvan verzadigd', unit: 'g', main: true },
  fiber: { label: 'Vezels', unit: 'g', main: true },
  salt: { label: 'Zout', unit: 'g', main: true },
  sodium: { label: 'Natrium', unit: 'mg' },
  potassium: { label: 'Kalium', unit: 'mg' },
  calcium: { label: 'Calcium', unit: 'mg' },
  phosphorus: { label: 'Fosfor', unit: 'mg' },
  magnesium: { label: 'Magnesium', unit: 'mg' },
  iron: { label: 'IJzer', unit: 'mg' },
  zinc: { label: 'Zink', unit: 'mg' },
  iodine: { label: 'Jodium', unit: 'µg' },
  selenium: { label: 'Selenium', unit: 'µg' },
  vitA: { label: 'Vitamine A', unit: 'µg' },
  vitB1: { label: 'Vitamine B1', unit: 'mg' },
  vitB2: { label: 'Vitamine B2', unit: 'mg' },
  vitB6: { label: 'Vitamine B6', unit: 'mg' },
  vitB12: { label: 'Vitamine B12', unit: 'µg' },
  folate: { label: 'Folaat (foliumzuur)', unit: 'µg' },
  vitC: { label: 'Vitamine C', unit: 'mg' },
  vitD: { label: 'Vitamine D', unit: 'µg' },
  vitE: { label: 'Vitamine E', unit: 'mg' },
  vitK: { label: 'Vitamine K', unit: 'µg' },
  niacin: { label: 'Niacine (B3)', unit: 'mg' },
  copper: { label: 'Koper', unit: 'mg' },
  cholesterol: { label: 'Cholesterol', unit: 'mg' },
  fatMono: { label: 'Enkelvoudig onverzadigd vet', unit: 'g' },
  fatPoly: { label: 'Meervoudig onverzadigd vet', unit: 'g' },
  omega3: { label: 'Omega 3', unit: 'g' },
  omega6: { label: 'Omega 6', unit: 'g' },
  fatTrans: { label: 'Transvet', unit: 'g' },
  starch: { label: 'Zetmeel', unit: 'g' },
  polyols: { label: 'Polyolen', unit: 'g' },
  freeSugars: { label: 'Vrije suikers', unit: 'g' },
  alcohol: { label: 'Alcohol', unit: 'g' },
  water: { label: 'Water', unit: 'g' },
} satisfies Record<string, Definition>

export type NutrientKey = keyof typeof NUTRIENTS

export const NUTRIENT_KEYS = Object.keys(NUTRIENTS) as NutrientKey[]
export const MAIN_KEYS = NUTRIENT_KEYS.filter((key) => 'main' in NUTRIENTS[key])
export const OTHER_KEYS = NUTRIENT_KEYS.filter((key) => !('main' in NUTRIENTS[key]))
