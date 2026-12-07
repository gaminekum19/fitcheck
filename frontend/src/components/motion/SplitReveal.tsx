import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Split Reveal: two burnt-red panels part from a glowing seam to reveal the content. */
export function SplitReveal({ children, className, delay = 0, tone = 'burnt' }: { children: ReactNode; className?: string; delay?: number; tone?: 'burnt' | 'cocoa' }) {
  const panel = tone === 'burnt' ? 'bg-burnt' : 'bg-cocoa'
  const t = { duration: 1, ease: [0.76, 0, 0.24, 1] as const, delay: delay + 0.15 }
  return (
    <motion.div className={cn('relative overflow-hidden', className)} initial="closed" whileInView="open" viewport={{ once: true, margin: '-60px' }}>
      <motion.div
        variants={{ closed: { opacity: 0, scale: 1.05 }, open: { opacity: 1, scale: 1 } }}
        transition={{ duration: 0.9, delay: delay + 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="h-full"
      >
        {children}
      </motion.div>
      <motion.span aria-hidden className={cn('absolute inset-y-0 left-0 z-10 w-1/2', panel)} variants={{ closed: { x: '0%' }, open: { x: '-101%' } }} transition={t} />
      <motion.span aria-hidden className={cn('absolute inset-y-0 right-0 z-10 w-1/2', panel)} variants={{ closed: { x: '0%' }, open: { x: '101%' } }} transition={t} />
      <motion.span
        aria-hidden
        className="absolute inset-y-0 left-1/2 z-20 w-px -translate-x-1/2 bg-ember shadow-[0_0_30px_6px_rgba(232,90,24,0.8)]"
        variants={{ closed: { opacity: 0, scaleY: 0 }, open: { opacity: [0, 1, 0], scaleY: [0, 1, 1] } }}
        transition={{ duration: 0.9, delay, times: [0, 0.4, 1] }}
      />
    </motion.div>
  )
}
