// Van regels uit de export van Open Food Facts naar de winkellijst van FattyPal.
/** Voedingsstoffen die in een eigen kolom komen, in deze volgorde. */
export const MAIN = ['energy-kcal', 'fat', 'saturated-fat', 'carbohydrates', 'sugars', 'fiber', 'proteins', 'salt']
/** Zelden ingevuld: achteraan als naam=waarde. Natrium volgt bij Open Food Facts altijd uit zout. */
export const EXTRA = [
  'potassium', 'calcium', 'phosphorus', 'magnesium', 'iron', 'zinc', 'iodine', 'selenium', 'copper',
  'vitamin-a', 'vitamin-b1', 'vitamin-b2', 'vitamin-b6', 'vitamin-b12', 'vitamin-b9', 'vitamin-c', 'vitamin-d',
  'vitamin-e', 'vitamin-k', 'vitamin-pp', 'cholesterol', 'monounsaturated-fat', 'polyunsaturated-fat',
  'omega-3-fat', 'omega-6-fat', 'trans-fat', 'starch', 'polyols',
]
export const KEEP = [
  'code', 'product_name', 'brands', 'quantity', 'stores', 'countries_tags', 'states_tags', 'last_modified_t', 'serving_size',
  'serving_quantity', 'energy-kj_100g', 'alcohol_100g', ...[...MAIN, ...EXTRA].map((name) => `${name}_100g`),
]

/** Zit er een schatting van Open Food Facts bij? Die vult altijd alles in, ook wat nooit op een etiket staat. */
export const isEstimated = (row) => ['starch', 'selenium', 'copper'].every((name) => row[`${name}_100g`] !== '')

const number = (text) => (text === undefined || text === '' || !Number.isFinite(Number(text)) ? undefined : Number(text))
/** Ruis van kommagetallen weg, niet afronden op wat er toe doet. */
const short = (n) => (n === undefined ? '' : String(Number(n.toPrecision(6))))

/** Namen staan soms met HTML-codes in de export: "M&amp;Ms", "Men\\&#039;s". */
export const decode = (text) =>
  text
    .replaceAll('&quot;', '"')
    .replace(/\\?&#0?39;|\\'/g, "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim()

/** Winkels waarop je kunt filteren: letter, en hoe ze in merk of winkel staan. */
export const SHOPS = [
  ['a', /\b(albert heijn|ah)\b/i],
  ['j', /\bjumbo\b/i],
  ['p', /\bplus\b/i],
  ['l', /\blidl\b/i],
  ['m', /\b(makro|aro|metro chef)\b/i],
]

const decimals = (text) => (String(Number(text)).split('.')[1] ?? '').length

/**
 * De export mengt etiketwaarden met schattingen (uit ingrediënten of soort product), zonder dat
 * je het verschil ziet. Hier gaat eruit wat zeker of waarschijnlijk geschat is; dat wordt onbekend.
 * Een etiket is afgerond, een schatting niet: "2,19035 g vezels" staat op geen enkel pak.
 */
export function withoutEstimates(row) {
  if (!isEstimated(row)) return row
  const blank = (names) => Object.fromEntries(names.map((name) => [`${name}_100g`, '']))
  const loose = ['fat', 'carbohydrates', 'proteins'].filter((name) => decimals(row[`${name}_100g`]) > 2)
  if (!row.states_tags.includes('en:nutrition-facts-completed') || loose.length > 1) return { ...row, ...blank([...MAIN, ...EXTRA]) }
  const unsure = ['saturated-fat', 'sugars', 'salt'].filter((name) => decimals(row[`${name}_100g`]) > 2)
  // Vezels hoeven niet op een etiket; een 0 kan dus ook "niet vermeld" zijn.
  const fiber = row.fiber_100g
  if (Number(fiber) === 0 || decimals(fiber) > 1) unsure.push('fiber')
  return { ...row, ...blank([...EXTRA, ...unsure]) }
}

/** Alle waarden achter elkaar: hebben meer producten precies dezelfde schatting, dan is alles overgenomen van een soort. */
export const estimateKey = (row) => (isEstimated(row) ? [...MAIN, ...EXTRA].map((name) => row[`${name}_100g`]).join('|') : undefined)

/** Waarom een product niet in de lijst komt, of undefined als het klopt. */
export function problem(v) {
  const { kcal, fat, carbs, protein, sugars, satFat, fiber = 0, salt = 0, polyols = 0, alcohol = 0, kj } = v
  if ([kcal, fat, carbs, protein].some((n) => n === undefined)) return 'onvolledig'
  if ([kcal, fat, carbs, protein, sugars ?? 0, satFat ?? 0, fiber, salt].some((n) => n < 0)) return 'negatief'
  if (kcal > 900) return 'kcal boven 900'
  if (fat + carbs + protein + salt > 105) return 'samen meer dan 100 g'
  if (sugars > carbs + 0.5) return 'suikers boven koolhydraten'
  if (satFat > fat + 0.5) return 'verzadigd boven vet'
  if (kj !== undefined && kcal > 20 && Math.abs(kj / 4.184 - kcal) > Math.max(10, kcal * 0.1)) return 'kJ en kcal verschillen'
  // Volumeprocent alcohol -> gram -> 7 kcal. Polyolen leveren 2,4 en vezels 2 kcal per gram.
  const drink = alcohol * 0.789 * 7
  const low = 9 * fat + 4 * protein + 4 * carbs - 4 * polyols + drink
  const high = 9 * fat + 4 * protein + 4 * carbs + 2 * fiber + drink
  const room = Math.max(20, kcal * 0.15)
  if (kcal < low - room || kcal > high + room) return 'kcal past niet bij de waarden'
  return undefined
}

/** Eén regel uit de export. Geeft { line } of { reason }. */
export function convert(input) {
  const row = withoutEstimates(input)
  const value = (name) => number(row[`${name}_100g`])
  const name = decode(row.product_name)
  if (name.length < 3 || !/\p{Script=Latin}{2}/u.test(name)) return { reason: 'geen naam' }
  if (!/^\d{8,14}$/.test(row.code)) return { reason: 'geen barcode' }
  const reason = problem({
    kcal: value('energy-kcal'), kj: value('energy-kj'), fat: value('fat'), satFat: value('saturated-fat'),
    carbs: value('carbohydrates'), sugars: value('sugars'), fiber: value('fiber'), protein: value('proteins'),
    salt: value('salt'), polyols: value('polyols'), alcohol: value('alcohol'),
  })
  if (reason) return { reason }
  // Merken staan er vaak dubbel in: "Jumbo, jumbo".
  const brands = [...new Map(decode(row.brands).split(',').map((b) => b.trim()).filter(Boolean).map((b) => [b.toLowerCase(), b])).values()]
  const where = `${row.brands},${row.stores}`
  const liquid = /\d\s*(ml|cl|dl|l|liter)\b/i.test(row.quantity)
  const serving = number(row.serving_quantity)
  // Alleen als de portie in dezelfde eenheid staat als het product.
  const servingFits = serving > 0 && serving < 2000 && new RegExp(liquid ? '\\d\\s*(ml|cl|dl|l)\\b' : '\\d\\s*(g|gr|gram)\\b', 'i').test(row.serving_size)
  const extra = EXTRA.map((n) => [n, value(n)]).filter(([, n]) => n !== undefined && n >= 0 && n <= 100)
  return {
    line: [
      row.code,
      name.slice(0, 90),
      brands.slice(0, 2).join(', ').slice(0, 50),
      SHOPS.filter(([, test]) => test.test(where)).map(([letter]) => letter).join(''),
      new Date(Number(row.last_modified_t) * 1000).toISOString().slice(0, 7),
      liquid ? 'ml' : '',
      servingFits ? short(serving) : '',
      ...MAIN.map((n) => short(value(n))),
      extra.map(([n, amount]) => `${n}=${short(amount)}`).join(';'),
    ].join('\t'),
  }
}
