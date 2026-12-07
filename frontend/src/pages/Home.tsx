import { motion } from 'framer-motion'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FabricFlow } from '@/components/motion/FabricFlow'
import { ParallaxLayer, ParallaxScene } from '@/components/motion/Parallax'
import { SpotlightSweep } from '@/components/motion/SpotlightSweep'
import { StaggeredImages } from '@/components/motion/StaggeredImages'
import { TextMaskReveal } from '@/components/motion/TextMaskReveal'
import { buttonVariants } from '@/components/ui/Button'
import { MEDIA } from '@/lib/media'

const fadeUp = (d: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: d, duration: 0.9, ease: [0.22, 1, 0.36, 1] as const },
})

function Caption({ n, title, note }: { n: string; title: string; note: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{n} · {note}</p>
        <p className="display mt-2 text-3xl md:text-4xl">{title}</p>
      </div>
      <span className="mb-2 h-px w-10 bg-ivory/40 transition-all duration-500 group-hover:w-16 group-hover:bg-ember" aria-hidden />
    </div>
  )
}

const STEPS = [
  ['Upload', 'A full-body photo for proportions and a naturally lit face photo for colour. You consent first, and photos are not stored.'],
  ['Review', 'See your estimated body shape and undertone with an honest confidence score. Change anything that feels wrong.'],
  ['Choose', 'Tell us what today is for: a party, the office, a wedding, travel, or anything you describe.'],
  ['Wear', 'Get complete looks built for your shape and palette, with the reasoning behind every piece.'],
]

export function Home() {
  return (
    <>
      {/* HERO · Hero Parallax + Fabric Flow + Text Mask Reveal + Spotlight */}
      <ParallaxScene className="-mt-20 h-[100dvh] min-h-[680px] overflow-hidden md:-mt-24" aria-labelledby="hero-title">
        <ParallaxLayer speed={0.45} zoom={0.15} className="absolute inset-0">
          <FabricFlow className="opacity-90" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,rgba(22,9,4,0.2),rgba(22,9,4,0.85)_75%)]" />
        </ParallaxLayer>

        <ParallaxLayer speed={0.18} zoom={0.06} className="absolute inset-0 md:left-[28%]">
          <motion.img
            src={MEDIA.silkMuse.src}
            alt={MEDIA.silkMuse.alt}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
            className="size-full object-cover object-[62%_35%] [mask-image:linear-gradient(to_bottom,black_45%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,black_30%,black_85%,transparent)]"
          />
        </ParallaxLayer>
        <div className="arch-shadow pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <SpotlightSweep follow />
        <div className="grain pointer-events-none absolute inset-0" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/20 to-espresso/50" aria-hidden />

        <ParallaxLayer speed={-0.35} fade className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-24 md:justify-center md:px-10 md:pb-0 md:pt-24">
          <motion.p {...fadeUp(0.2)} className="eyebrow flex items-center gap-4">
            <span className="h-px w-14 bg-caramel" aria-hidden /> AI styling · Real you
          </motion.p>
          <TextMaskReveal
            as="h1"
            id="hero-title"
            delay={0.35}
            className="display mt-6 text-[clamp(3.6rem,10.5vw,10.5rem)] uppercase"
            lines={['Your style.', <>Your <em className="normal-case text-ember">Signature.</em></>]}
          />
          <motion.p {...fadeUp(0.9)} className="mt-8 max-w-md text-base leading-relaxed text-ivory/85 md:text-lg">
            Discover your body shape, your personal palette, and the looks that feel unmistakably like you.
          </motion.p>
          <motion.p {...fadeUp(0.98)} className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-caramel/60 bg-espresso/60 px-4 py-1.5 text-sm text-ivory/90 backdrop-blur">
            <span className="size-1.5 rounded-full bg-ember" aria-hidden /> Currently styling women only. Menswear is coming later.
          </motion.p>
          <motion.div {...fadeUp(1.05)} className="mt-10 flex flex-wrap items-center gap-4">
            <Link to="/analyze" className={buttonVariants({ size: 'lg' })}>
              Analyze my style <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" aria-hidden />
            </Link>
            <Link to="/discover" className={buttonVariants({ size: 'lg', variant: 'outline' })}>Explore the edit</Link>
          </motion.div>
        </ParallaxLayer>

        <motion.a
          href="#edit"
          {...fadeUp(1.4)}
          className="absolute bottom-8 right-5 hidden items-center gap-3 text-[0.65rem] uppercase tracking-[0.3em] text-ivory/70 hover:text-ember md:right-10 md:flex"
        >
          Scroll <ArrowDown className="size-4 animate-bounce" aria-hidden />
        </motion.a>
      </ParallaxScene>

      {/* THE EDIT · Staggered Image Entrance collage */}
      <section id="edit" className="relative mx-auto max-w-7xl scroll-mt-24 px-5 py-28 md:px-10 md:py-40" aria-labelledby="edit-title">
        <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-end">
          <TextMaskReveal
            onView
            id="edit-title"
            className="display text-6xl md:text-8xl"
            lines={['Dressed for', <em key="e" className="text-ember">every story.</em>]}
          />
          <p className="max-w-md text-ivory/80 md:justify-self-end">
            Casual, formal, traditional, streetwear and occasion wear for women. FitCheck reads your shape and colouring,
            then builds the look around the moment.
          </p>
        </div>

        <StaggeredImages
          className="mt-16 grid auto-rows-[220px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-12 md:gap-4"
          items={[
            { media: MEDIA.sareeHeritage, className: 'col-span-2 row-span-2 md:col-[1/6] md:row-[1/3]', caption: <Caption n="01" note="Women" title="Traditional" /> },
            { media: MEDIA.tailoredMan, className: 'col-span-2 md:col-[6/13] md:row-[1/2]', caption: <Caption n="02" note="Men" title="Formal" /> },
            { media: MEDIA.leatherNoir, className: 'row-span-2 md:col-[6/9] md:row-[2/4]', caption: <Caption n="03" note="Women" title="Streetwear" /> },
            { media: MEDIA.crimsonGown, className: 'md:col-[9/13] md:row-[2/3]', caption: <Caption n="04" note="Women" title="Occasion" /> },
            { media: MEDIA.catMan, className: 'md:col-[1/6] md:row-[3/4]', caption: <Caption n="05" note="Men" title="Casual" /> },
            { media: MEDIA.catBlazer, className: 'col-span-2 md:col-[9/13] md:row-[3/4]', caption: <Caption n="06" note="Women" title="Work" /> },
          ]}
        />
      </section>

      {/* HOW IT WORKS · architectural light */}
      <section id="how" className="grain relative overflow-hidden scroll-mt-24 border-y border-line" aria-labelledby="how-title">
        <img src={MEDIA.atelierRack.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full object-cover opacity-35" />
        <div className="arch-shadow absolute inset-0" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-espresso via-espresso/80 to-espresso" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-5 py-28 md:px-10 md:py-36">
          <p className="eyebrow">How it works</p>
          <TextMaskReveal onView id="how-title" className="display mt-5 text-5xl md:text-7xl" lines={['From one photo', <>to <em className="text-ember">a look.</em></>]} />
          <ol className="mt-16 divide-y divide-line border-y border-line">
            {STEPS.map(([t, d], i) => (
              <motion.li
                key={t}
                initial={{ opacity: 0, x: -40, filter: 'blur(8px)' }}
                whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="group grid grid-cols-[4rem_1fr] items-baseline gap-4 py-8 md:grid-cols-[8rem_18rem_1fr] md:py-10"
              >
                <span className="display text-4xl text-caramel transition-colors group-hover:text-ember md:text-6xl">0{i + 1}</span>
                <h3 className="display text-3xl md:text-5xl">{t}</h3>
                <p className="col-start-2 max-w-lg text-sm leading-relaxed text-ivory/75 md:col-start-3 md:text-base">{d}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* CLOSING · Fabric Flow */}
      <section className="relative overflow-hidden" aria-labelledby="close-title">
        <FabricFlow strength={55} />
        <div className="absolute inset-0 bg-gradient-to-r from-espresso/90 via-espresso/40 to-espresso/70" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-32 md:grid-cols-[1.3fr_1fr] md:items-end md:px-10 md:py-44">
          <TextMaskReveal onView id="close-title" className="display text-6xl md:text-[7.5rem]" lines={['Dress like', <em key="m" className="text-beige">you mean it.</em>]} />
          <div className="space-y-6 md:justify-self-end">
            <p className="max-w-sm text-ivory/85">Two photos, thirty seconds, and a wardrobe of ideas made for you. Suggestions, never rules.</p>
            <Link to="/analyze" className={buttonVariants({ size: 'lg', variant: 'light' })}>
              Start my analysis <ArrowRight className="size-4" aria-hidden />
            </Link>
            <p className="text-xs text-ivory/60">
              Results are estimates, not measurements or judgements.{' '}
              <Link to="/privacy" className="underline underline-offset-4 hover:text-ember">How we handle your photo</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
