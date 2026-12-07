/**
 * Demo products for every outfit piece: a realistic stock photo, a plain name,
 * a short description, ILLUSTRATIVE prices and retailer search links.
 * Nothing here is a real listing. The UI labels it as demo data everywhere.
 * Real products come only from the catalogue (FitCheck Picks).
 */
import { searchLinks, type SearchLink } from './shopLinks'

export type GarmentKind =
  | 'shirt' | 'tee' | 'blouse' | 'cami' | 'sweater' | 'kurta' | 'choli'
  | 'trousers' | 'jeans' | 'wideleg' | 'skirt' | 'dress' | 'saree'
  | 'blazer' | 'jacket' | 'coat' | 'cardigan' | 'dupatta' | 'coord'
  | 'sneakers' | 'heels' | 'flats' | 'sandals' | 'boots'
  | 'earrings' | 'necklace' | 'bag' | 'belt' | 'tights' | 'sunglasses' | 'hat'

const KIND_RULES: [RegExp, GarmentKind][] = [
  [/co-?ord|kurta set|kurta with|anarkali/, 'coord'],
  [/saree/, 'saree'],
  [/dupatta|shawl/, 'dupatta'],
  [/blazer/, 'blazer'],
  [/coat/, 'coat'],
  [/jacket|shacket|puffer/, 'jacket'],
  [/cardigan/, 'cardigan'],
  [/dress/, 'dress'],
  [/kurti|kurta|tunic/, 'kurta'],
  [/choli/, 'choli'],
  [/sweater|turtleneck/, 'sweater'],
  [/camisole|tank/, 'cami'],
  [/\btee\b|t-shirt|thermal/, 'tee'],
  [/shirt/, 'shirt'],
  [/blouse|top/, 'blouse'],
  [/jeans/, 'jeans'],
  [/wide-leg|palazzo|joggers/, 'wideleg'],
  [/trouser|pants|cargo/, 'trousers'],
  [/skirt/, 'skirt'],
  [/sneaker|walking shoe/, 'sneakers'],
  [/boot/, 'boots'],
  [/heel|pump|mule/, 'heels'],
  [/sandal|kolhapuri|slide/, 'sandals'],
  [/flat|loafer|jutti|slip-on/, 'flats'],
  [/earring|jhumka/, 'earrings'],
  [/necklace|jewellery/, 'necklace'],
  [/clutch|bag/, 'bag'],
  [/belt/, 'belt'],
  [/tights/, 'tights'],
  [/\bhat\b/, 'hat'],
  [/sunglass/, 'sunglasses'],
]

export function garmentKind(item: string, slot: string): GarmentKind {
  const t = cleanItem(item).toLowerCase()
  for (const [re, k] of KIND_RULES) if (re.test(t)) return k
  return ({ top: 'blouse', bottom: 'trousers', dress: 'dress', shoes: 'flats', accessory: 'bag', layer: 'jacket', set: 'coord', saree: 'saree' } as Record<string, GarmentKind>)[slot] ?? 'blouse'
}

const HEX: Record<string, string> = {
  beige: '#D8C3A5', berry: '#8E2453', black: '#1F1D1C', blue: '#2F5DA8', brown: '#6B4429', camel: '#B88A57',
  charcoal: '#3A3B3F', 'chocolate brown': '#4E2F1E', coral: '#F07A5A', 'crisp white': '#F7F6F2', 'denim blue': '#4A6A96',
  'dusty rose': '#C08081', emerald: '#127A5B', gold: '#C9A24A', green: '#3C7A4A', grey: '#8D8F93', 'icy grey': '#C9CED6',
  ivory: '#F1E8D8', jade: '#3E8E7E', lavender: '#A99BD3', maroon: '#6E1E2B', mustard: '#D3A12A', navy: '#1C2541',
  olive: '#6B6B2E', orange: '#E0782F', pink: '#E79AB0', 'pure white': '#F8F8F8', purple: '#6C3B8E', red: '#B3262E',
  'rose pink': '#D9668C', rust: '#A1431D', sapphire: '#24479B', 'soft grey': '#B4B5B8', 'soft white': '#F2EFE9',
  taupe: '#8B7D70', teal: '#1F7A74', terracotta: '#C5603B', 'warm ivory': '#F3E5CE', white: '#F7F7F5', yellow: '#E8C547',
}

/** Colour to draw a piece in. Pieces without a colour get the colour their name implies. */
export function pieceColour(colour: string, item: string): { name: string; hex: string } {
  const c = colour.trim().toLowerCase()
  if (c && HEX[c]) return { name: c, hex: HEX[c] }
  const t = item.toLowerCase()
  if (/jeans|denim/.test(t)) return { name: t.includes('dark') ? 'dark indigo' : 'denim blue', hex: t.includes('dark') ? '#25344F' : HEX['denim blue'] }
  if (/white/.test(t)) return { name: 'white', hex: HEX.white }
  if (/gold|metallic|shimmer|sequin|embellished/.test(t)) return { name: 'gold', hex: HEX.gold }
  if (/oxidised/.test(t)) return { name: 'oxidised silver', hex: '#7D7F82' }
  if (/straw/.test(t)) return { name: 'straw', hex: '#D9B877' }
  return { name: 'neutral', hex: HEX.taupe }
}

/** Colour words people actually type into shopping sites. */
const PLAIN_COLOUR: Record<string, string> = {
  sapphire: 'blue', emerald: 'green', berry: 'wine', jade: 'green', 'icy grey': 'light grey', 'pure white': 'white',
  'crisp white': 'white', 'soft white': 'off white', 'warm ivory': 'off white', ivory: 'off white', 'dusty rose': 'pink',
  'rose pink': 'pink', terracotta: 'rust', camel: 'beige', 'chocolate brown': 'brown', taupe: 'beige', 'soft grey': 'grey',
  'denim blue': 'blue', navy: 'navy blue', charcoal: 'charcoal grey', 'dark indigo': 'dark blue', neutral: '',
}
export const plainColour = (c: string) => (PLAIN_COLOUR[c.toLowerCase()] ?? c.toLowerCase()).trim()

/** Plain garment names, the way shoppers search for them. */
const PLAIN_ITEM: Record<string, string> = {
  'v-neck silk blouse': 'satin v-neck top', 'boat-neck tee': 't-shirt', 'breathable shirt': 'cotton shirt',
  'crisp button-down shirt': 'formal shirt', 'crop choli': 'choli blouse', 'embellished': 'embellished top',
  'fine-knit turtleneck': 'turtleneck sweater', 'fitted crop top': 'crop top', 'fitted knit top': 'knit top',
  'fitted thermal tee': 'thermal top', 'linen shirt': 'linen shirt', 'longline tunic top': 'long tunic top',
  'oversized tee': 'oversized t-shirt', 'peplum blouse': 'peplum top', 'relaxed cotton shirt': 'casual shirt',
  'ribbed sweater': 'ribbed sweater', 'ribbed tank top': 'tank top', 'satin cowl-neck top': 'satin top',
  'shell top': 'sleeveless top', 'short cotton kurti': 'short kurti', 'silky camisole': 'camisole top',
  'structured blouse': 'blouse', 'wrap top': 'wrap top',
  'a-line knee skirt': 'a-line skirt', 'dark straight jeans': 'straight fit jeans', 'dark straight-fit jeans': 'straight fit jeans',
  'flared lehenga skirt': 'lehenga skirt', 'flowy palazzos': 'palazzo pants', 'high-rise mom jeans': 'mom jeans',
  'high-waist wide-leg trousers': 'wide leg trousers', 'linen wide-leg trousers': 'linen wide leg pants',
  'pleated midi skirt': 'pleated midi skirt', 'satin midi skirt': 'satin midi skirt', 'slim straight trousers': 'straight trousers',
  'straight cargo pants': 'cargo pants', 'straight jeans': 'straight fit jeans', 'straight-fit jeans': 'straight fit jeans',
  'straight-leg trousers': 'straight trousers', 'tailored straight trousers': 'formal trousers', 'tiered maxi skirt': 'tiered maxi skirt',
  'wide-leg joggers': 'wide leg joggers', 'wide-leg palazzos': 'palazzo pants', 'wide-leg trousers': 'wide leg trousers',
  'ankle boots': 'ankle boots', 'block heels': 'block heels', 'boots': 'boots', 'chunky sneakers': 'chunky sneakers',
  'flat sandals': 'flat sandals', 'flats': 'flats', 'heeled mules': 'heeled mules', 'juttis': 'juttis', 'knee boots': 'knee high boots',
  'kolhapuris': 'kolhapuri chappals', 'loafers': 'loafers', 'low pumps': 'pumps', 'metallic sandals': 'party sandals', 'mules': 'mules',
  'pointed flats': 'pointed flats', 'sandals': 'sandals', 'slides': 'slides', 'slingback flats': 'slingback flats', 'slip-ons': 'slip on shoes',
  'sneakers': 'sneakers', 'strappy heels': 'strappy heels', 'strappy sandals': 'strappy sandals', 'walking shoes': 'walking shoes',
  'white sneakers': 'sneakers',
  'cotton co-ord': 'cotton co-ord set', 'ethnic co-ord': 'ethnic co-ord set', 'flared anarkali kurta set': 'anarkali kurta set',
  'knit co-ord set': 'knit co-ord set', 'linen-blend co-ord set': 'linen co-ord set', 'shimmer co-ord set': 'shimmer co-ord set',
  'straight kurta with palazzo and dupatta': 'kurta palazzo dupatta set', 'woollen kurta set': 'woollen kurta set',
  'delicate necklace': 'pendant necklace', 'jhumkas': 'jhumka earrings', 'opaque tights': 'tights', 'oxidised jewellery': 'oxidised jewellery set',
  'small clutch': 'clutch bag', 'statement earrings': 'statement earrings', 'straw hat': 'straw hat', 'thin belt': 'thin belt',
  'a-line shirt dress': 'shirt dress', 'a-line sweater dress': 'sweater dress', 'bias-cut slip dress': 'slip dress',
  'cotton a-line sundress': 'cotton sundress', 'fit-and-flare midi dress': 'fit and flare midi dress', 'knee-length sheath dress': 'bodycon midi dress',
  'sequin mini dress': 'sequin mini dress', 'wrap midi dress': 'wrap midi dress', 'wrinkle-free a-line dress': 'a-line dress',
  'belted wrap cardigan': 'long cardigan', 'cropped blazer': 'cropped blazer', 'cropped cardigan': 'cropped cardigan',
  'cropped puffer': 'puffer jacket', 'denim jacket': 'denim jacket', 'dupatta': 'dupatta', 'light shacket': 'shacket',
  'longline blazer': 'long blazer', 'longline coat': 'long coat', 'open blazer': 'blazer', 'printed shawl': 'printed shawl',
  'single-breasted blazer': 'formal blazer', 'lightweight georgette saree': 'georgette saree',
}
export function plainItem(item: string) {
  const c = cleanItem(item).toLowerCase()
  return PLAIN_ITEM[c] ?? c.replace(/-/g, ' ')
}

const title = (s: string) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bAnd\b/g, 'and')

/** First option of "x or y", without brackets. */
export function cleanItem(item: string) {
  return item.replace(/\(.*?\)/g, '').replace(/\s+or\s+.*$/i, '').replace(/\s+/g, ' ').trim()
}

const BLURB: Record<GarmentKind, string> = {
  shirt: 'A crisp, easy shirt that tucks in neatly or wears loose.',
  tee: 'A soft everyday tee with a clean neckline.',
  blouse: 'A polished top that dresses up or down.',
  cami: 'A light, slinky layer that works alone or under a jacket.',
  sweater: 'A cosy knit with a neat, fitted finish.',
  kurta: 'A comfortable tunic with an easy, straight drape.',
  choli: 'A fitted blouse made to pair with a flared skirt.',
  trousers: 'Clean, straight trousers with a sharp line.',
  jeans: 'Everyday denim in a flattering cut.',
  wideleg: 'Fluid wide legs that move as you walk.',
  skirt: 'A skirt with movement and a defined waist.',
  dress: 'A one-and-done dress for an effortless look.',
  saree: 'A lightweight drape that is easy to carry all day.',
  blazer: 'A structured layer that sharpens any outfit.',
  jacket: 'A casual outer layer for cooler hours.',
  coat: 'A long, warm layer with a clean silhouette.',
  cardigan: 'A soft layer that is easy to throw on.',
  dupatta: 'A light drape that finishes an ethnic look.',
  coord: 'A matching set that looks put-together instantly.',
  sneakers: 'Comfortable sneakers for all-day wear.',
  heels: 'A heel that adds height while staying wearable.',
  flats: 'Comfortable flats with a neat shape.',
  sandals: 'Open, airy sandals for warm days.',
  boots: 'Boots that add polish and warmth.',
  earrings: 'Earrings that frame the face.',
  necklace: 'A finishing piece for the neckline.',
  bag: 'A compact bag for the essentials.',
  belt: 'A slim belt to mark the waist.',
  tights: 'Opaque tights for warmth under skirts and dresses.',
  sunglasses: 'A sunny-day accessory to finish the look.',
  hat: 'A wide-brim hat for sunny days out.',
}

// Typical Indian online price bands (₹) per garment type, used only to make demo numbers plausible.
const BAND: Record<GarmentKind, [number, number]> = {
  shirt: [499, 1299], tee: [299, 799], blouse: [399, 1199], cami: [299, 699], sweater: [599, 1499], kurta: [449, 1299],
  choli: [399, 999], trousers: [599, 1499], jeans: [699, 1799], wideleg: [499, 1299], skirt: [449, 1199], dress: [599, 1799],
  saree: [699, 2499], blazer: [999, 2499], jacket: [799, 1999], coat: [1499, 3499], cardigan: [599, 1499], dupatta: [299, 899],
  coord: [799, 2199], sneakers: [699, 1999], heels: [599, 1499], flats: [399, 999], sandals: [299, 899], boots: [999, 2499],
  earrings: [149, 499], necklace: [199, 699], bag: [399, 1199], belt: [199, 599], tights: [199, 499], sunglasses: [249, 799], hat: [249, 699],
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}
const round99 = (n: number) => Math.max(99, Math.round(n / 50) * 50 - 1)

export type DemoPrice = { platform: string; price: number; url: string }
export type DemoProduct = {
  name: string; category: string; colour: { name: string; hex: string }; kind: GarmentKind
  description: string; prices: DemoPrice[]; lowest: DemoPrice; highest: DemoPrice; query: string
  /** What to look up on the photo service. */
  photoQuery: string
}

const PLATFORM_FACTOR: Record<string, number> = { Myntra: 1.0, Meesho: 0.78, Flipkart: 0.9, Amazon: 0.95 }
const SLOT_CATEGORY: Record<string, string> = {
  top: 'Topwear', bottom: 'Bottomwear', dress: 'Dresses', shoes: 'Footwear', accessory: 'Accessories', layer: 'Layering', set: 'Sets', saree: 'Ethnic wear',
}

export function demoProduct(piece: { slot: string; item: string; colour: string }, occasion: string): DemoProduct {
  const colour = pieceColour(piece.colour, piece.item)
  const kind = garmentKind(piece.item, piece.slot)
  const pc = plainColour(colour.name)
  const pi = plainItem(piece.item)
  const named = `${pc} ${pi}`.trim()
  const query = `${pc} women's ${pi}`.replace(/\s+/g, ' ').trim()
  const [lo, hi] = BAND[kind]
  const base = lo + (hi - lo) * (0.35 + 0.4 * hash(query))
  const links: SearchLink[] = searchLinks(`women's ${pi}`, pc)
  const prices = links.map(({ platform, url }) => ({
    platform, url, price: round99(base * PLATFORM_FACTOR[platform] * (0.92 + 0.16 * hash(platform + query))),
  }))
  const sorted = [...prices].sort((a, b) => a.price - b.price)
  return {
    name: title(named), category: SLOT_CATEGORY[piece.slot] ?? 'Fashion', colour, kind, query,
    photoQuery: `women ${pc} ${pi}`.replace(/\s+/g, ' ').trim(),
    description: `${BLURB[kind]} Chosen for your ${occasion} look.`,
    prices: ['Myntra', 'Meesho', 'Flipkart', 'Amazon'].map((p) => prices.find((x) => x.platform === p)!),
    lowest: sorted[0], highest: sorted[sorted.length - 1],
  }
}
