import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tag = 'h1' | 'h2' | 'h3' | 'p'

/** Text Mask Reveal: each line rises out of an invisible mask. */
export function TextMaskReveal({ lines, as = 'h2', className, lineClassName, delay = 0, onView = false, id }: {
  lines: ReactNode[]; as?: Tag; className?: string; lineClassName?: string; delay?: number; onView?: boolean; id?: string
}) {
  const Comp = motion[as]
  const trigger = onView ? { whileInView: 'show', viewport: { once: true, margin: '-80px' } } : { animate: 'show' }
  return (
    <Comp id={id} className={className} initial="hidden" {...trigger}>
      {lines.map((line, i) => (
        <span key={i} className={cn('block overflow-hidden pb-[0.1em] -mb-[0.1em]', lineClassName)}>
          <motion.span
            className="block will-change-transform"
            variants={{ hidden: { y: '115%', rotate: 2 }, show: { y: '0%', rotate: 0 } }}
            transition={{ delay: delay + i * 0.13, duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Comp>
  )
}
