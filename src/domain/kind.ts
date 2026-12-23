import type { Product } from './product'

/** Soort eten: een plaatje en een kleur, alleen om sneller te kunnen zien wat het is. */
export const KINDS = {
  bread: { emoji: '🍞', color: '#d9913d' },
  grain: { emoji: '🌾', color: '#d9b23d' },
  pasta: { emoji: '🍝', color: '#e39a3b' },
  egg: { emoji: '🥚', color: '#e8c06a' },
  fruit: { emoji: '🍎', color: '#ef5b5b' },
  vegetable: { emoji: '🥦', color: '#3fb56b' },
  nuts: { emoji: '🥜', color: '#c08a4e' },
  potato: { emoji: '🥔', color: '#cfa45a' },
  dairy: { emoji: '🥛', color: '#6fb4f2' },
  cheese: { emoji: '🧀', color: '#f3bd35' },
  drink: { emoji: '🥤', color: '#38bdd8' },
  coffee: { emoji: '☕', color: '#a8764a' },
  alcohol: { emoji: '🍷', color: '#b0476f' },
  oil: { emoji: '🧈', color: '#efc94c' },
  spice: { emoji: '🧂', color: '#93a4b8' },
  sweet: { emoji: '🍫', color: '#b5714f' },
  cake: { emoji: '🍰', color: '#ee8fb0' },
  fish: { emoji: '🐟', color: '#4f9be0' },
  meat: { emoji: '🥩', color: '#e0605e' },
  poultry: { emoji: '🍗', color: '#d98a4a' },
  sausage: { emoji: '🌭', color: '#dd6f55' },
  soup: { emoji: '🍲', color: '#e07b45' },
  dish: { emoji: '🍽️', color: '#8f86e6' },
  recipe: { emoji: '👩‍🍳', color: '#9b7bea' },
  store: { emoji: '🛒', color: '#5d86c9' },
} as const
export type Kind = keyof typeof KINDS

/** Hoofdgroep van BLS: de eerste letter van de code. */
const BLS: Record<string, Kind> = {
  B: 'bread', C: 'grain', D: 'cake', E: 'pasta', F: 'fruit', G: 'vegetable', H: 'nuts', K: 'potato', M: 'dairy',
  N: 'drink', P: 'alcohol', Q: 'oil', R: 'spice', S: 'sweet', T: 'fish', U: 'meat', V: 'poultry', W: 'sausage',
  X: 'dish', Y: 'dish',
}

/** Op volgorde: het eerste dat past, telt. "Pindakaas" is dus geen kaas. */
const WORDS: [RegExp, Kind][] = [
  [/soep|bouillon|soup/, 'soup'],
  [/pindakaas|peanut|noten|pinda|amandel|cashew|walno|hazelno|kikkererwt|linzen|bonen|hummus/, 'nuts'],
  [/koffie|coffee|espresso|cappuccino|latte/, 'coffee'],
  [/\bbier|\bwijn|\bbeer\b|wodka|\brum\b|likeur|whisky|prosecco/, 'alcohol'],
  [/taart|cake|koek|cookie|biscuit|muffin|donut|wafel|stroopwafel|croissant/, 'cake'],
  [/chocola|\bchoco|snoep|\bdrop\b|candy|\bijs\b|ijsje|hagelslag|honing|\bjam\b|suiker|\breep\b|bonbon/, 'sweet'],
  [/kipp?(en)?(filet|dij|\b|p)|chicken|kalkoen/, 'poultry'],
  [/worst|knak|salami|\bham\b|bacon|spek|filet americain/, 'sausage'],
  [/zalm|tonijn|haring|kabeljauw|garna|makreel|\bvis|salmon|tuna/, 'fish'],
  [/gehakt|biefstuk|rund|varken|burger|vlees|beef/, 'meat'],
  [/kaas|cheese|mozzarella|feta\b|parmi/, 'cheese'],
  [/melk|milk|yoghurt|yogurt|kwark|skyr|vla\b|room\b|quark/, 'dairy'],
  [/pasta|spaghetti|macaroni|penne|noedel|noodle|lasagne|tortellini/, 'pasta'],
  [/brood|cracker|wrap|toast|bread|bagel|beschuit|\bbol(len|letje)?\b/, 'bread'],
  [/haver|muesli|granola|cruesli|cornflakes|\brijst\b|ontbijt|quinoa|couscous|oat/, 'grain'],
  [/chips|friet|frites|aardappel/, 'potato'],
  [/appel|banaan|peer|druif|druiven|aardbei|\bbes|bessen|mango|sinaasappel|fruit|framboos|frambozen|ananas/, 'fruit'],
  [/\bsla\b|salade|tomaat|tomaten|komkommer|groente|broccoli|spinazie|wortel|paprika|\bui(en)?\b/, 'vegetable'],
  [/\bei(eren)?\b|\beggs?\b/, 'egg'],
  [/olie|boter|margarine|mayonaise|halvarine/, 'oil'],
  [/saus|ketchup|mosterd|kruiden|\bzout\b|sauce/, 'spice'],
  [/cola|limonade|\bsap\b|sinas|water|\bthee\b|\btea\b|drink|energy|fris/, 'drink'],
  [/pizza|maaltijd|schotel|curry|nasi|\bbami/, 'dish'],
]

export function kindOf(product: Pick<Product, 'id' | 'name' | 'recipe' | 'source'>): Kind {
  if (product.recipe) return 'recipe'
  const name = product.name.toLocaleLowerCase('nl')
  if (product.id.startsWith('bls:')) {
    const group = BLS[product.id[4]]
    if (group === 'dairy' && /kaas/.test(name)) return 'cheese'
    if (group === 'pasta' && /\bei\b|eigeel|eiwit|\w+ei\b/.test(name.split(/ met | zonder /)[0])) return 'egg'
    if (group === 'drink' && /koffie|espresso|cappuccino/.test(name)) return 'coffee'
    if (group === 'nuts' && /yoghurt|drank|melk/.test(name)) return 'dairy'
    if (group === 'dish' && /soep|bouillon/.test(name)) return 'soup'
    if (group) return group
  }
  return WORDS.find(([test]) => test.test(name))?.[1] ?? (product.source === 'off' ? 'store' : 'dish')
}
