import { motion, useMotionValue, useReducedMotion, useSpring, useMotionTemplate } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'

/**
 * Spotlight Sweep: a burnt-orange stage light that sweeps across the scene,
 * plus a soft spot that follows the pointer when `follow` is on.
 */
export function SpotlightSweep({ className, follow = false, sweep = true }: { className?: string; follow?: boolean; sweep?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const mx = useMotionValue(70)
  const my = useMotionValue(30)
  const x = useSpring(mx, { stiffness: 60, damping: 20 })
  const y = useSpring(my, { stiffness: 60, damping: 20 })
  const bg = useMotionTemplate`radial-gradient(520px circle at ${x}% ${y}%, rgba(232,90,24,0.30), transparent 60%)`

  useEffect(() => {
    if (!follow || reduce) return
    const host = ref.current?.parentElement
    if (!host) return
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      mx.set(((e.clientX - r.left) / r.width) * 100)
      my.set(((e.clientY - r.top) / r.height) * 100)
    }
    host.addEventListener('pointermove', move)
    return () => host.removeEventListener('pointermove', move)
  }, [follow, reduce, mx, my])

  return (
    <div ref={ref} aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {follow && <motion.div className="absolute inset-0 mix-blend-screen" style={{ background: bg }} />}
      {sweep && !reduce && (
        <div className="absolute -inset-y-1/3 left-0 w-1/2 animate-sweep bg-[radial-gradient(ellipse_at_center,rgba(232,90,24,0.42),rgba(196,138,90,0.12)_40%,transparent_68%)] mix-blend-screen blur-2xl" />
      )}
    </div>
  )
}
