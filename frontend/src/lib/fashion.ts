/** Plain-language labels for analysis results. Suggestions, never judgements. */
export const SHAPE_LABEL: Record<string, string> = {
  pear: 'Pear (triangle)',
  rectangle: 'Rectangle',
  hourglass: 'Hourglass',
  inverted_triangle: 'Inverted triangle',
  apple: 'Apple (round)',
  uncertain: 'Not sure yet',
}

export const SHAPE_NOTE: Record<string, string> = {
  pear: 'Hips read a little wider than the bust. Necklines, structured shoulders and A-line skirts are popular ways to balance this outline.',
  rectangle: 'Bust, waist and hips read fairly even. Belts, wrap styles and peplums are easy ways to add shape if you want it.',
  hourglass: 'Bust and hips read balanced with a defined waist. Wrap dresses and tailored waists follow this outline.',
  inverted_triangle: 'Shoulders and bust read wider than the hips. Wide-leg trousers, flared skirts and V-necks are common balancing choices.',
  apple: 'The midsection reads fuller than bust and hips. Empire waists, longline layers and V-necks are popular choices.',
  uncertain: 'We would rather not guess. You can try another photo or choose your shape yourself in the next step.',
}

export const UNDERTONE_LABEL: Record<string, string> = {
  warm: 'Warm',
  neutral: 'Neutral',
  cool: 'Cool',
  uncertain: 'Not sure yet',
}

export function confidenceLabel(c: number) {
  if (c <= 0) return 'No estimate'
  if (c < 0.45) return 'Low confidence'
  if (c < 0.65) return 'Medium confidence'
  return 'Fair confidence'
}

export const SHAPES = ['hourglass', 'pear', 'rectangle', 'inverted_triangle', 'apple'] as const
export const UNDERTONES = ['warm', 'neutral', 'cool'] as const

/** Same palettes as backend/app/vision/colour.py, so a corrected undertone gets the matching colours. */
export const PALETTES: Record<string, { name: string; hex: string }[]> = {
  warm: [
    { name: 'Terracotta', hex: '#C5603B' }, { name: 'Mustard', hex: '#D3A12A' }, { name: 'Olive', hex: '#6B6B2E' },
    { name: 'Rust', hex: '#A1431D' }, { name: 'Warm ivory', hex: '#F3E5CE' }, { name: 'Camel', hex: '#B88A57' },
    { name: 'Coral', hex: '#F07A5A' }, { name: 'Teal', hex: '#1F7A74' },
  ],
  cool: [
    { name: 'Sapphire', hex: '#24479B' }, { name: 'Emerald', hex: '#127A5B' }, { name: 'Berry', hex: '#8E2453' },
    { name: 'Lavender', hex: '#A99BD3' }, { name: 'Icy grey', hex: '#C9CED6' }, { name: 'Navy', hex: '#1C2541' },
    { name: 'Rose pink', hex: '#D9668C' }, { name: 'Pure white', hex: '#F8F8F8' },
  ],
  neutral: [
    { name: 'Jade', hex: '#3E8E7E' }, { name: 'Dusty rose', hex: '#C08081' }, { name: 'Soft white', hex: '#F2EFE9' },
    { name: 'Taupe', hex: '#8B7D72' }, { name: 'Plum', hex: '#6E3B5A' }, { name: 'Denim blue', hex: '#4F6D8F' },
    { name: 'Burgundy', hex: '#7A1F2B' }, { name: 'Charcoal', hex: '#3A3A3C' },
  ],
  uncertain: [],
}

export const OCCASIONS = [
  { id: 'party', label: 'Party', hint: 'Statement tops, co-ords, evening looks' },
  { id: 'casual', label: 'Casual', hint: 'Everyday tops, jeans, easy dresses' },
  { id: 'formal', label: 'Formal / Office', hint: 'Shirts, blazers, tailored trousers' },
  { id: 'winter', label: 'Winter', hint: 'Sweaters, jackets, layering' },
  { id: 'summer', label: 'Summer', hint: 'Breathable, light, linen-like' },
  { id: 'traditional', label: 'Traditional / Ethnic', hint: 'Kurtis, ethnic sets, festive' },
  { id: 'date', label: 'Date Night', hint: 'Smart casual, dresses, evening' },
  { id: 'travel', label: 'Travel', hint: 'Comfortable and versatile' },
  { id: 'custom', label: 'Other / Custom', hint: 'Describe the look you want' },
] as const
export type OccasionId = (typeof OCCASIONS)[number]['id']

export const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'] as const
export const BOTTOM_SIZES = ['26', '28', '30', '32', '34', '36', '38', '40'] as const
export const COVERAGE = [
  { id: 'any', label: 'No preference' },
  { id: 'moderate', label: 'Moderate coverage' },
  { id: 'full', label: 'Full coverage' },
] as const
export const DISLIKES = ['Sleeveless', 'Crop tops', 'Bodycon', 'Short hemlines', 'Bold prints', 'Ruffles', 'Heels-dependent looks', 'Sheer fabrics'] as const
export const COLOUR_CHOICES = ['Black', 'White', 'Beige', 'Brown', 'Red', 'Maroon', 'Pink', 'Orange', 'Yellow', 'Green', 'Olive', 'Blue', 'Navy', 'Purple', 'Grey', 'Gold'] as const
