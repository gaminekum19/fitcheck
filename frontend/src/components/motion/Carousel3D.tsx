import { motion, type PanInfo } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * 3D Card Carousel: cards stand on a curved stage. Drag, swipe, use the arrows
 * or the keyboard. Clicking the front card calls onOpen.
 */
export function Carousel3D<T>({ items, render, label, onOpen, itemLabel, className }: {
  items: T[]
  render: (item: T, active: boolean, index: number) => ReactNode
  label: string
  itemLabel: (item: T, index: number) => string
  onOpen?: (index: number) => void
  className?: string
}) {
  const [idx, setIdx] = useState(0)
  const dragged = useRef(false)
  const n = items.length
  const go = (i: number) => setIdx(Math.max(0, Math.min(n - 1, i)))

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1) }
  }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    setTimeout(() => { dragged.current = false }, 0)
    if (info.offset.x < -60 || info.velocity.x < -400) go(idx + 1)
    else if (info.offset.x > 60 || info.velocity.x > 400) go(idx - 1)
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className={cn('relative', className)} onKeyDown={onKey}>
      <motion.div
        className="relative mx-auto h-[540px] w-full touch-pan-y [perspective:1600px] md:h-[600px]"
        drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.15} onDragStart={() => { dragged.current = true }} onDragEnd={onDragEnd}
      >
        {items.map((item, i) => {
          const off = i - idx
          const abs = Math.abs(off)
          const active = off === 0
          return (
            <motion.div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${itemLabel(item, i)}`}
              aria-hidden={abs > 1 || undefined}
              className="absolute left-1/2 top-0 h-full w-[78vw] max-w-[380px] [transform-style:preserve-3d]"
              style={{ zIndex: 10 - abs, marginLeft: 'calc(min(78vw, 380px) / -2)' }}
              animate={{
                x: `${off * 58}%`,
                rotateY: Math.max(-50, Math.min(50, off * -32)),
                z: -abs * 220,
                opacity: abs > 2 ? 0 : 1 - abs * 0.18,
                filter: active ? 'brightness(1) blur(0px)' : `brightness(${0.55 - abs * 0.08}) blur(${abs}px)`,
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 22, mass: 0.9 }}
            >
              <button
                type="button"
                tabIndex={abs > 1 ? -1 : 0}
                className="block size-full text-left"
                onClick={() => { if (dragged.current) return; if (active) onOpen?.(i); else go(i) }}
                aria-label={active ? `Open details for ${itemLabel(item, i)}` : `Show ${itemLabel(item, i)}`}
              >
                {render(item, active, i)}
              </button>
            </motion.div>
          )
        })}
      </motion.div>

      <div className="mt-8 flex items-center justify-center gap-6">
        <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous look"
          className="grid size-12 place-items-center rounded-full border border-ivory/30 transition hover:border-ember hover:text-ember disabled:opacity-30">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <div className="flex items-center gap-2" aria-hidden>
          {items.map((_, i) => (
            <span key={i} className={cn('h-0.5 transition-all duration-500', i === idx ? 'w-10 bg-ember' : 'w-4 bg-ivory/30')} />
          ))}
        </div>
        <button type="button" onClick={() => go(idx + 1)} disabled={idx === n - 1} aria-label="Next look"
          className="grid size-12 place-items-center rounded-full border border-ivory/30 transition hover:border-ember hover:text-ember disabled:opacity-30">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">Showing {idx + 1} of {n}: {n ? itemLabel(items[idx], idx) : ''}</p>
    </div>
  )
}
