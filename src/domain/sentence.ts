/**
 * Een getypte of ingesproken zin ontleden, zonder internet en zonder AI.
 * "2 snoeppaprika en 150 g kwark" wordt twee onderdelen. Wat niet duidelijk is,
 * blijft leeg: de app vraagt het dan.
 */
import type { Meal } from './log'
import type { Product } from './product'
import { searchProducts } from './search'

export interface SentenceItem {
  /** Zoals getypt, zonder hoeveelheid. */
  name: string
  /** Ontbreekt als er geen aantal is genoemd. */
  quantity?: number
  /** 'g', 'ml', 'stuk' of een portiewoord zoals 'snee'. */
  unit?: string
}

const WORDS: Record<string, number> = {
  kwart: 0.25, half: 0.5, halve: 0.5, een: 1, één: 1, anderhalf: 1.5, anderhalve: 1.5, twee: 2, drie: 3,
  vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, elf: 11, twaalf: 12,
}

/** Schrijfwijze naar [eenheid, factor]. */
const UNITS: Record<string, [string, number]> = {
  g: ['g', 1], gr: ['g', 1], gram: ['g', 1], grammen: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000],
  ml: ['ml', 1], milliliter: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000],
  stuk: ['stuk', 1], stuks: ['stuk', 1], x: ['stuk', 1],
  snee: ['snee', 1], sneetje: ['snee', 1], sneetjes: ['snee', 1], sneden: ['snee', 1],
  plak: ['plak', 1], plakje: ['plak', 1], plakken: ['plak', 1], plakjes: ['plak', 1],
  glas: ['glas', 1], glazen: ['glas', 1], glaasje: ['glas', 1], glaasjes: ['glas', 1],
  kop: ['kopje', 1], kopje: ['kopje', 1], koppen: ['kopje', 1], kopjes: ['kopje', 1],
  eetlepel: ['eetlepel', 1], eetlepels: ['eetlepel', 1], el: ['eetlepel', 1],
  theelepel: ['theelepel', 1], theelepels: ['theelepel', 1], tl: ['theelepel', 1],
  handje: ['handje', 1], handjes: ['handje', 1], handvol: ['handje', 1],
  portie: ['portie', 1], porties: ['portie', 1],
  bakje: ['bakje', 1], bakjes: ['bakje', 1], schaaltje: ['schaaltje', 1], schaaltjes: ['schaaltje', 1],
}

const MEAL_WORDS: [RegExp, Meal][] = [
  [/\b(?:bij|als|voor|tijdens)\s+(?:(?:de|het|mijn)\s+)?ontbijt\b/, 'breakfast'],
  [/\b(?:bij|als|voor|tijdens)\s+(?:(?:de|het|mijn)\s+)?(?:lunch|middageten)\b/, 'lunch'],
  [/\b(?:bij|als|voor|tijdens)\s+(?:(?:de|het|mijn)\s+)?(?:diner|avondeten)\b/, 'dinner'],
  [/\b(?:bij|als|voor|tijdens)\s+(?:(?:de|het|mijn|een)\s+)?(?:tussendoortje|tussendoor)\b/, 'snack'],
]

const NUMBER = String.raw`\d+\/\d+|\d+(?:[.,]\d+)?`
const number = (text: string) => {
  const [top, bottom] = text.split('/')
  return bottom ? Number(top) / Number(bottom) : Number(text.replace(',', '.'))
}

function parsePart(part: string): SentenceItem | undefined {
  let text = part.replace(/^(?:(?:en|ook|nog|met daarbij|daarbij)\s+)+/, '').replace(/\s+(?:op|gegeten|gedronken|genomen)$/, '').trim()
  let quantity: number | undefined
  let unit: string | undefined
  let factor = 1

  const trailing = text.match(new RegExp(`^(.+?)\\s+(${NUMBER})\\s*(g|gr|gram|kg|ml|cl|dl|l|liter)$`))
  const leading = text.match(new RegExp(`^(${NUMBER})\\s*(.*)$`))
  if (trailing) {
    ;[text, quantity] = [trailing[1], number(trailing[2])]
    ;[unit, factor] = UNITS[trailing[3]]
  } else {
    let rest = text
    if (leading) {
      quantity = number(leading[1])
      rest = leading[2]
    } else {
      const words = rest.split(' ')
      // "een half", "een kwart": het tweede woord telt.
      if (words[0] === 'een' && ['half', 'halve', 'kwart'].includes(words[1])) words.shift()
      if (words[0] === 'een' && words[1] === 'paar') rest = words.slice(2).join(' ')
      else if (Object.hasOwn(WORDS, words[0])) {
        quantity = WORDS[words[0]]
        rest = words.slice(1).join(' ')
      }
    }
    const [first, ...others] = rest.split(' ')
    if (quantity !== undefined && Object.hasOwn(UNITS, first) && others.length > 0) {
      ;[unit, factor] = UNITS[first]
      rest = others.join(' ')
    }
    text = rest.replace(/^van\s+/, '')
    if (quantity !== undefined && !unit) unit = 'stuk'
  }

  const name = text.trim()
  if (!name) return undefined
  if (quantity !== undefined && !(quantity > 0)) quantity = undefined
  return { name, quantity: quantity === undefined ? undefined : quantity * factor, unit: quantity === undefined ? undefined : unit }
}

export function parseSentence(sentence: string): { items: SentenceItem[]; meal?: Meal } {
  let text = sentence.toLocaleLowerCase('nl').replace(/[’‘]/g, "'").replace(/[!?"]/g, ' ')
  // Dicteren schrijft "Eén" of "één".
  text = text.normalize('NFC').replace(/(?<![\p{L}])[eé][eé]n(?![\p{L}])/gu, 'een')
  let meal: Meal | undefined
  for (const [pattern, value] of MEAL_WORDS) {
    if (pattern.test(text)) {
      meal ??= value
      text = text.replace(pattern, ' ')
    }
  }
  text = text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:ik\s+)?(?:heb|had|at|eet|nam|dronk)\s+(?:(?:net|zojuist|vandaag)\s+)?/, '')
  const items = text
    // Een komma tussen twee cijfers is een decimaalteken.
    .split(/,(?!\d)|(?<!\d),|;|\+|\.(?!\d)|\ben\b|\bplus\b|\bdaarna\b/)
    .map((part) => parsePart(part.trim()))
    .filter((item): item is SentenceItem => Boolean(item))
  return { items, meal }
}

/** Het woord zelf en mogelijke enkelvouden ervan, om op te zoeken. */
export function variants(name: string): string[] {
  const words = name.split(' ')
  const last = words.pop()!
  const forms = [last]
  const add = (form: string) => {
    if (form.length >= 2 && !forms.includes(form)) forms.push(form)
  }
  if (last.endsWith("'s")) add(last.slice(0, -2))
  if (last.endsWith('eren')) add(last.slice(0, -4))
  if (last.endsWith('en')) {
    const stem = last.slice(0, -2)
    // boterhammen -> boterham, bananen -> banaan
    if (/([bdfgklmnprst])\1$/.test(stem)) add(stem.slice(0, -1))
    add(stem.replace(/([^aeiou])([aeou])([bdfgklmnprst])$/, '$1$2$2$3'))
    add(stem)
  }
  if (last.endsWith('s')) add(last.slice(0, -1))
  const result = forms.map((form) => [...words, form].join(' '))
  // Zonder buigings-e: "magere kwark" staat in de database als "Kwark mager".
  if (words.length) {
    // "magere" wordt "mager", maar "rode" wordt "rood": probeer allebei.
    const short = words.map((word) => word.replace(/(..[^aeiou])e$/, '$1').replace(/([bdfgklmnprst])\1$/, '$1'))
    const long = words.map((word) => word.replace(/([^aeiou])([aeou])([bdfgklmnprst])e$/, '$1$2$2$3'))
    for (const plain of [short, long]) result.push(...forms.map((form) => [...plain, form].join(' ')))
  }
  return [...new Set(result)]
}

/** Alledaagse woorden die zo niet in de database staan. */
const SYNONYMS: Record<string, string> = { boterham: 'brood', boterhammetje: 'brood', yoghurtje: 'yoghurt' }

/**
 * "boterham met kaas" wordt twee onderdelen, maar alleen als het geheel niets
 * oplevert. Het tweede deel heeft geen hoeveelheid: die vraagt de app.
 */
export function splitWith(
  item: SentenceItem,
  products: Product[],
  remembered: ReadonlyMap<string, string>,
  used: ReadonlySet<string>,
): SentenceItem[] {
  const parts = item.name.split(' met ')
  if (parts.length < 2) return [item]
  const whole = matchProduct(item.name, products, remembered, used)
  if (whole.product || whole.suggestions.length) return [item]
  return [{ ...item, name: parts[0] }, ...parts.slice(1).map((name) => ({ name }))]
}

export interface Match {
  /** Alleen gevuld als er geen twijfel is. */
  product?: Product
  suggestions: Product[]
}

/**
 * Zeker genoeg is: eerder zelf gekozen voor dit woord, de naam klopt precies, of
 * je at het al eerder en alle woorden komen als heel woord voor.
 */
export function matchProduct(
  name: string,
  products: Product[],
  remembered: ReadonlyMap<string, string>,
  used: ReadonlySet<string>,
): Match {
  const forms = variants(name)
  let suggestions: Product[] = []
  let form = name
  for (const candidate of forms) {
    suggestions = searchProducts(products, candidate, used).slice(0, 6)
    form = candidate
    if (suggestions.length) break
  }
  // Een synoniem gaat voor: anders levert "boterham" alleen boterhamworst op.
  const other = forms.map((f) => SYNONYMS[f]).find(Boolean)
  if (other) suggestions = searchProducts(products, other, used).slice(0, 6)
  // Niets gevonden: stel bij een samengesteld woord het laatste deel voor
  // (snoeppaprika -> paprika). Alleen voorstellen, nooit zelf kiezen.
  if (!suggestions.length && !name.includes(' ')) {
    for (let start = 2; start <= name.length - 4 && !suggestions.length; start++) {
      for (const part of variants(name.slice(start))) {
        suggestions = searchProducts(products, part, used)
          .filter((p) => p.name.toLocaleLowerCase('nl').split(/[\s,()]+/).includes(part))
          .slice(0, 6)
        if (suggestions.length) break
      }
    }
  }
  const known = forms.map((f) => remembered.get(f)).find(Boolean)
  const chosen = known ? products.find((p) => p.id === known) : undefined
  if (chosen) return { product: chosen, suggestions }

  const exact = products.find((p) => forms.includes(p.name.toLocaleLowerCase('nl')))
  if (exact) return { product: exact, suggestions }

  const [best] = suggestions
  const words = best?.name.toLocaleLowerCase('nl').split(/[^\p{L}\p{N}]+/u)
  if (best && used.has(best.id) && form.split(' ').every((word) => words!.includes(word))) {
    return { product: best, suggestions }
  }
  return { suggestions }
}

/** Is dit meer een zin ("2 eieren en kaas") dan een zoekwoord? */
export function looksLikeSentence(text: string): boolean {
  const t = text.trim().toLowerCase()
  if (!/\s/.test(t)) return false
  return /^(\d|een |één |twee |drie |vier |vijf |half |halve )/.test(t) || /, *\S| en | met |\d *(g|gr|gram|ml)\b/.test(t)
}
