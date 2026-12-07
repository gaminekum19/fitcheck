import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useRef, useState, type ReactNode } from 'react'
import type { Media } from '@/lib/media'

export type Chapter = { eyebrow: string; title: ReactNode; body: string; media: Media; tags?: string[] }

function ChapterImage({ c, i, n, progress }: { c: Chapter; i: number; n: number; progress: MotionValue<number> }) {
  const start = i / n
  const end = (i + 1) / n
  // Fade in around the chapter start, out around its end. Offsets stay inside 0..1 and increasing.
  const k0 = i === 0 ? 0 : start - 0.04
  const k1 = i === 0 ? 0.001 : start + 0.02
  const k2 = i === n - 1 ? 0.999 : end - 0.02
  const k3 = i === n - 1 ? 1 : end + 0.04
  const opacity = useTransform(progress, [k0, k1, k2, k3], [i === 0 ? 1 : 0, 1, 1, i === n - 1 ? 1 : 0])
  const scale = useTransform(progress, [start, end], [1.18, 1])
  return (
    <motion.img src={c.media.src} alt={c.media.alt} style={{ opacity, scale }} className="absolute inset-0 size-full object-cover" />
  )
}

/** Pinned Scroll Storytelling: the stage stays put while chapters change as you scroll. */
export function PinnedStory({ chapters, label }: { chapters: Chapter[]; label: string }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  const n = chapters.length
  useMotionValueEvent(scrollYProgress, 'change', (v) => setActive(Math.min(n - 1, Math.floor(v * n))))
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  const c = chapters[active]

  return (
    <section ref={ref} aria-label={label} className="relative" style={{ height: `${n * 110}vh` }}>
      <div className="sticky top-0 flex h-dvh items-stretch overflow-hidden">
        <div className="grain absolute inset-0">
          {chapters.map((ch, i) => <ChapterImage key={ch.eyebrow} c={ch} i={i} n={n} progress={scrollYProgress} />)}
          <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/70 to-espresso/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-transparent to-espresso/40" />
        </div>

        <div className="relative mx-auto flex w-full max-w-7xl items-center px-5 md:px-10">
          <div className="max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -30, filter: 'blur(10px)' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="eyebrow flex items-center gap-4">
                  <span className="font-display text-2xl tracking-normal text-ember">0{active + 1}</span>
                  {c.eyebrow}
                </p>
                <h2 className="display mt-5 text-6xl md:text-8xl">{c.title}</h2>
                <p className="mt-6 max-w-md text-ivory/85">{c.body}</p>
                {c.tags && (
                  <ul className="mt-8 flex flex-wrap gap-2">
                    {c.tags.map((t) => <li key={t} className="rounded-full border border-ivory/25 px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-ivory/80">{t}</li>)}
                  </ul>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="absolute bottom-10 right-5 top-28 hidden w-px bg-ivory/15 md:right-10 md:block" aria-hidden>
          <motion.div className="w-px bg-ember" style={{ height: bar }} />
        </div>
        <ol className="absolute bottom-8 left-5 flex gap-3 md:left-10" aria-hidden>
          {chapters.map((ch, i) => (
            <li key={ch.eyebrow} className={`text-[0.65rem] uppercase tracking-[0.2em] transition-colors ${i === active ? 'text-ember' : 'text-ivory/40'}`}>{ch.eyebrow}</li>
          ))}
        </ol>
      </div>
    </section>
  )
}
