import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

/** Circular Reveal: content opens outward from a point, like an iris. */
export function CircularReveal({ children, className, at = '50% 40%', delay = 0 }: { children: ReactNode; className?: string; at?: string; delay?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { clipPath: `circle(0% at ${at})` }}
      animate={{ clipPath: `circle(150% at ${at})` }}
      transition={{ duration: 1.4, delay, ease: [0.76, 0, 0.24, 1] }}
    >
      {children}
    </motion.div>
  )
}
