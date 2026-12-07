import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { createContext, useContext, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

const Progress = createContext<MotionValue<number> | null>(null)

/** Hero Parallax: a scene whose layers move at different speeds as it scrolls away. */
export function ParallaxScene({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  return (
    <section ref={ref} className={cn('relative', className)} {...rest}>
      <Progress.Provider value={scrollYProgress}>{children}</Progress.Provider>
    </section>
  )
}

/** speed: how far (in % of its own height) the layer travels while the scene scrolls out. Negative moves up faster. */
export function ParallaxLayer({ speed = 0.2, zoom = 0, fade = false, className, children }: { speed?: number; zoom?: number; fade?: boolean; className?: string; children?: ReactNode }) {
  const p = useContext(Progress)
  const reduce = useReducedMotion()
  const fallback = useScroll().scrollYProgress
  const src = p ?? fallback
  const y = useTransform(src, [0, 1], ['0%', `${speed * 100}%`])
  const scale = useTransform(src, [0, 1], [1, 1 + zoom])
  const opacity = useTransform(src, [0, 0.75], [1, fade ? 0 : 1])
  return (
    <motion.div className={className} style={reduce ? undefined : { y, scale, opacity }}>
      {children}
    </motion.div>
  )
}
