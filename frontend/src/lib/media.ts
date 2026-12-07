/**
 * Campaign imagery, cropped from the FitCheck moodboard and collage you supplied.
 * These are editorial mood images, never product photos: products only ever
 * show real catalogue images with exact links (Module 6).
 */
import silkMuse from '@/assets/media/silk-muse.jpg'
import leatherNoir from '@/assets/media/leather-noir.jpg'
import sareeHeritage from '@/assets/media/saree-heritage.jpg'
import tailoredMan from '@/assets/media/tailored-man.jpg'
import crimsonGown from '@/assets/media/crimson-gown.jpg'
import atelierRack from '@/assets/media/atelier-rack.jpg'
import silkTexture from '@/assets/media/silk-texture.jpg'
import blazer from '@/assets/media/blazer.jpg'
import redSaree from '@/assets/media/redsaree.jpg'
import blackDress from '@/assets/media/blackdress.jpg'
import catBlazer from '@/assets/media/cat-blazer.jpg'
import catGown from '@/assets/media/cat-gown.jpg'
import catMan from '@/assets/media/cat-man.jpg'
import catTrad from '@/assets/media/cat-trad.jpg'
import arches from '@/assets/media/arches.jpg'
import silkTile from '@/assets/media/silk-tile.jpg'
import type { OccasionId } from './fashion'

export type Media = { src: string; alt: string }

export const MEDIA = {
  silkMuse: { src: silkMuse, alt: 'Woman reclining in flowing red silk under an orange spotlight' },
  leatherNoir: { src: leatherNoir, alt: 'Woman in sunglasses and a black leather jacket in window-light shadows' },
  sareeHeritage: { src: sareeHeritage, alt: 'Woman in a red and gold embroidered saree with jasmine in her hair' },
  tailoredMan: { src: tailoredMan, alt: 'Man in a brown tailored suit reclining in a leather chair' },
  crimsonGown: { src: crimsonGown, alt: 'Woman in a flowing crimson gown beneath stone arches' },
  atelierRack: { src: atelierRack, alt: 'A rail of tailored jackets and embroidered pieces in warm light' },
  silkTexture: { src: silkTexture, alt: 'Close-up of deep red silk folds' },
  blazer: { src: blazer, alt: 'Woman in a camel blazer and cream trousers' },
  redSaree: { src: redSaree, alt: 'Woman in a red saree with gold jewellery' },
  blackDress: { src: blackDress, alt: 'Woman in a black backless dress' },
  catBlazer: { src: catBlazer, alt: 'Woman in an ivory blazer in sunlight and shadow' },
  catGown: { src: catGown, alt: 'Woman in a red gown under arches' },
  catMan: { src: catMan, alt: 'Man in sunglasses and a brown coat' },
  catTrad: { src: catTrad, alt: 'Woman in a heavily embroidered red outfit' },
  arches: { src: arches, alt: 'Woman in a long red dress between stone arches' },
  silkTile: { src: silkTile, alt: 'Textured red fabric' },
} satisfies Record<string, Media>

/** Mood image for each occasion. */
export const OCCASION_MEDIA: Record<OccasionId, Media> = {
  party: MEDIA.crimsonGown,
  casual: MEDIA.blazer,
  formal: MEDIA.tailoredMan,
  winter: MEDIA.leatherNoir,
  summer: MEDIA.catBlazer,
  traditional: MEDIA.sareeHeritage,
  date: MEDIA.blackDress,
  travel: MEDIA.catMan,
  custom: MEDIA.silkTexture,
}

/** A rotating set used for outfit cards so three looks never share one image. */
export const LOOK_MEDIA: Media[] = [MEDIA.catGown, MEDIA.leatherNoir, MEDIA.catTrad, MEDIA.tailoredMan, MEDIA.blazer, MEDIA.redSaree, MEDIA.blackDress, MEDIA.catMan]
