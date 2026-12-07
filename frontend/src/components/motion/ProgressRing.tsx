import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

/** Animated Progress: a ring that draws to `value` (0 to 1) with a counting label. */
export function ProgressRing({ value, label, size = 120, stroke = 5 }: { value: number; label: string; size?: number; stroke?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const seen = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const v = Math.max(0, Math.min(1, value))
  const [shown, setShown] = useState(reduce ? v : 0)
  useEffect(() => {
    if (!seen) return
    if (reduce) return setShown(v)
    const c = animate(0, v, { duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.5, onUpdate: setShown })
    return () => c.stop()
  }, [seen, v, reduce])
  const r = (size - stroke) / 2
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg ref={ref} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(245 233 220 / 0.12)" strokeWidth={stroke} />
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ring-grad)" strokeWidth={stroke} strokeLinecap="round"
            initial={{ pathLength: reduce ? v : 0 }} animate={{ pathLength: seen ? v : 0 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
          />
          <defs>
            <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c48a5a" />
              <stop offset="100%" stopColor="#e85a18" />
            </linearGradient>
          </defs>
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-3xl" aria-hidden>
          {Math.round(shown * 100)}<span className="text-base text-caramel">%</span>
        </span>
      </div>
      <figcaption className="eyebrow">{label}</figcaption>
    </figure>
  )
}
