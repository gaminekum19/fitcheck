import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FabricFlow } from '@/components/motion/FabricFlow'
import { PinnedStory, type Chapter } from '@/components/motion/PinnedStory'
import { TextMaskReveal } from '@/components/motion/TextMaskReveal'
import { buttonVariants } from '@/components/ui/Button'
import { MEDIA } from '@/lib/media'
import { ShopGrid } from '@/components/ShopGrid'

const CHAPTERS: Chapter[] = [
  {
    eyebrow: 'Traditional',
    title: <>Heritage, <em className="text-ember">worn now.</em></>,
    body: 'Sarees, lehengas and kurta sets, chosen for your shape: where the drape should fall, which border width balances you, and which jewel tone lifts your skin.',
    media: MEDIA.sareeHeritage,
    tags: ['Sarees', 'Kurta sets', 'Lehengas', 'Festive'],
  },
  {
    eyebrow: 'Formal',
    title: <>Tailoring with <em className="text-ember">intent.</em></>,
    body: 'Suits, blazers and shirting for men and women. Shoulder line, rise and length matter more than the label, and FitCheck tells you which ones work for you.',
    media: MEDIA.tailoredMan,
    tags: ['Suits', 'Blazers', 'Trousers', 'Office'],
  },
  {
    eyebrow: 'Streetwear',
    title: <>Edge, <em className="text-ember">earned.</em></>,
    body: 'Leather, denim, oversized layers and statement shades. Proportion is everything: keep one piece loose and one sharp so the look reads deliberate.',
    media: MEDIA.leatherNoir,
    tags: ['Jackets', 'Denim', 'Co-ords', 'Sneakers'],
  },
  {
    eyebrow: 'Occasion',
    title: <>Made for <em className="text-ember">the entrance.</em></>,
    body: 'Gowns, cocktail dresses and evening sets for weddings, parties and date nights, in the shades from your own palette.',
    media: MEDIA.crimsonGown,
    tags: ['Gowns', 'Cocktail', 'Wedding guest', 'Date night'],
  },
  {
    eyebrow: 'The wardrobe',
    title: <>Every piece, <em className="text-ember">verified.</em></>,
    body: 'Every FitCheck Pick links to its exact product page, with the price shown as listed.',
    media: MEDIA.atelierRack,
    tags: ['Exact links', 'Verified prices', 'Clear disclosure'],
  },
]

export function Discover() {
  return (
    <>
      <section className="relative -mt-20 overflow-hidden md:-mt-24" aria-labelledby="disc-title">
        <FabricFlow className="opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-b from-espresso/70 via-espresso/40 to-espresso" aria-hidden />
        <div className="relative mx-auto flex min-h-[78dvh] max-w-7xl flex-col justify-end px-5 pb-16 pt-36 md:px-10">
          <p className="eyebrow flex items-center gap-4"><span className="h-px w-14 bg-caramel" aria-hidden /> Discover · The edit</p>
          <TextMaskReveal as="h1" id="disc-title" delay={0.2} className="display mt-6 text-[clamp(3.4rem,9vw,9rem)]" lines={['Five stories.', <em key="o" className="text-ember">One you.</em>]} />
          <p className="mt-8 max-w-md text-ivory/80">Scroll through the worlds FitCheck dresses you for, from heritage drapes to sharp tailoring.</p>
        </div>
      </section>

      <PinnedStory chapters={CHAPTERS} label="The FitCheck edit" />

      <section className="mx-auto max-w-6xl px-5 py-28 md:px-10" aria-labelledby="shop-title">
        <TextMaskReveal onView id="shop-title" className="display text-5xl md:text-7xl" lines={['Shop the edit.']} />
        <ShopGrid />
        <Link to="/looks" className={buttonVariants({ size: 'lg', className: 'mt-10' })}>
          Get my looks now <ArrowRight className="size-4" aria-hidden />
        </Link>
      </section>
    </>
  )
}
