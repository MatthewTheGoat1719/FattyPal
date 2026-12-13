// Zet de rijen van het BLS-werkblad om naar de compacte vorm van de app.

export const BLS_VERSION = '4.0 (2025)'

/** app-sleutel: [BLS-code, eenheid in de kop, deler naar de eenheid van de app] */
export const COLUMNS = {
  energy: ['ENERCC', 'kcal'],
  protein: ['PROT625', 'g'],
  carbs: ['CHO', 'g'],
  sugars: ['SUGAR', 'g'],
  fat: ['FAT', 'g'],
  satFat: ['FASAT', 'g'],
  fiber: ['FIBT', 'g'],
  salt: ['NACL', 'g'],
  sodium: ['NA', 'mg'],
  potassium: ['K', 'mg'],
  calcium: ['CA', 'mg'],
  phosphorus: ['P', 'mg'],
  magnesium: ['MG', 'mg'],
  iron: ['FE', 'mg'],
  zinc: ['ZN', 'mg'],
  iodine: ['ID', 'µg'],
  copper: ['CU', 'µg', 1000],
  vitA: ['VITA', 'µg'],
  vitB1: ['THIA', 'mg'],
  vitB2: ['RIBF', 'mg'],
  niacin: ['NIA', 'mg'],
  vitB6: ['VITB6', 'µg', 1000],
  folate: ['FOL', 'µg'],
  vitB12: ['VITB12', 'µg'],
  vitC: ['VITC', 'mg'],
  vitD: ['VITD', 'µg'],
  vitE: ['VITE', 'mg'],
  vitK: ['VITK', 'µg'],
  cholesterol: ['CHORL', 'mg'],
  fatMono: ['FAMS', 'g'],
  fatPoly: ['FAPU', 'g'],
  omega3: ['FAPUN3', 'g'],
  omega6: ['FAPUN6', 'g'],
  starch: ['STARCH', 'g'],
  polyols: ['POLYL', 'g'],
  alcohol: ['ALC', 'g'],
  water: ['WATER', 'g'],
}

/** "sporen" en "onder de meetgrens": aanwezig of niet meetbaar, geen getal. */
const TRACE = /^(TR|<LO[DQ]( or <LOQ)?)$/i

/** @param rows kop + producten; @param names Map van BLS-code naar Nederlandse naam */
export function convertBls(rows, names) {
  const [header, ...data] = rows
  const at = Object.entries(COLUMNS).map(([key, [code, unit, divisor = 1]]) => {
    const index = header.findIndex((h) => h?.startsWith(`${code} `) && h.endsWith('/100g]'))
    // Een verkeerde eenheid zou stilletjes factor 1000 schelen: liever stoppen.
    const found = header[index]?.match(/\[(.+)\/100g\]$/)?.[1].normalize('NFKC')
    if (found !== unit.normalize('NFKC')) throw new Error(`Kolom ${code} in ${unit} niet gevonden (${found ?? 'ontbreekt'})`)
    return [key, index, divisor]
  })

  const foods = data.map((row) => {
    const code = row[0]
    const name = names.get(code)
    if (!name) throw new Error(`Geen Nederlandse naam voor ${code} (${row[2]})`)
    const v = {}
    const t = []
    for (const [key, index, divisor] of at) {
      const text = String(row[index] ?? '').trim()
      if (text === '' || text === '-') continue // onbekend blijft onbekend
      if (TRACE.test(text)) {
        t.push(key)
        continue
      }
      const amount = Number(text)
      if (!Number.isFinite(amount) || amount < 0) throw new Error(`Onbekende waarde "${text}" bij ${code} (${key})`)
      v[key] = divisor === 1 ? amount : Number((amount / divisor).toPrecision(12))
    }
    return t.length ? { c: code, n: name, v, t } : { c: code, n: name, v }
  })
  return { version: BLS_VERSION, foods }
}
