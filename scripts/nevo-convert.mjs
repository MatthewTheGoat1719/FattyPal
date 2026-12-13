// Zet het NEVO-bestand (CSV met | als scheidingsteken) om naar een compact JSON-bestand.
// Waarden worden niet gewijzigd of afgerond; leeg blijft onbekend.

/** Voedingsstof in de app -> kolomcode in NEVO. */
export const NEVO_CODES = {
  energy: 'ENERCC', protein: 'PROT', carbs: 'CHO', sugars: 'SUGAR', fat: 'FAT', satFat: 'FASAT',
  fiber: 'FIBT', sodium: 'NA', potassium: 'K', calcium: 'CA', phosphorus: 'P', magnesium: 'MG',
  iron: 'FE', zinc: 'ZN', iodine: 'ID', selenium: 'SE', vitA: 'VITA_RE', vitB1: 'THIA', vitB2: 'RIBF',
  vitB6: 'VITB6', vitB12: 'VITB12', folate: 'FOL', vitC: 'VITC', vitD: 'VITD', vitE: 'VITE',
  vitK: 'VITK', niacin: 'NIAEQ', copper: 'CU', cholesterol: 'CHORL', fatMono: 'FAMSCIS', fatPoly: 'FAPU',
  omega3: 'FAPUN3', omega6: 'FAPUN6', fatTrans: 'FATRS', starch: 'STARCH', polyols: 'POLYL',
  freeSugars: 'NVSUGAF', alcohol: 'ALC', water: 'WATER',
}

const cells = (line) => line.split('|').map((cell) => cell.replace(/^"|"$/g, '').trim())

export function convertNevo(csv) {
  const [first, ...lines] = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean)
  const head = cells(first)
  const column = (start) => {
    const index = head.findIndex((h) => h.startsWith(start))
    if (index < 0) throw new Error(`Kolom ontbreekt: ${start}`)
    return index
  }
  const version = column('NEVO-versie')
  const code = column('NEVO-code')
  const name = column('Voedingsmiddelnaam')
  const synonym = column('Synoniem')
  const quantity = column('Hoeveelheid')
  const traces = column('Bevat sporen van')
  const columns = Object.entries(NEVO_CODES).map(([key, nevo]) => [key, nevo, column(`${nevo} (`)])

  const foods = lines.map((line) => {
    const row = cells(line)
    if (row.length !== head.length) throw new Error(`Regel met verkeerd aantal kolommen: ${row[code]}`)
    if (row[quantity] !== 'per 100g' && row[quantity] !== 'per 100ml') {
      throw new Error(`Onbekende hoeveelheid: ${row[quantity]}`)
    }
    const traced = new Set(row[traces].split(/[^A-Z0-9_:]+/).filter(Boolean))
    const food = { c: Number(row[code]), n: row[name], u: row[quantity] === 'per 100ml' ? 'ml' : 'g', v: {} }
    if (row[synonym]) food.s = row[synonym]
    for (const [key, nevo, index] of columns) {
      const text = row[index]
      if (text !== '') {
        const value = Number(text.replace(',', '.'))
        if (!Number.isFinite(value)) throw new Error(`Geen getal: "${text}" bij ${row[name]}`)
        food.v[key] = value
      }
      if (traced.has(nevo)) (food.t ??= []).push(key)
    }
    return food
  })
  return { version: cells(lines[0])[version], foods }
}
