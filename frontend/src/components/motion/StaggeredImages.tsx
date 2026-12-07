import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Media } from '@/lib/media'
import { cn } from '@/lib/cn'

export type StaggerItem = { media: Media; className?: string; caption?: ReactNode; href?: string }

/** Staggered Image Entrance: frames unveil one after another with a slow counter-zoom. */
export function StaggeredImages({ items, className, baseDelay = 0 }: { items: StaggerItem[]; className?: string; baseDelay?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.ul className={className} initial={reduce ? false : 'hidden'} whileInView="show" viewport={{ once: true, margin: '-80px' }}>
      {items.map((it, i) => (
        <motion.li
          key={it.media.src + i}
          className={cn('group relative overflow-hidden bg-cocoa', it.className)}
          variants={{ hidden: { clipPath: 'inset(100% 0% 0% 0%)' }, show: { clipPath: 'inset(0% 0% 0% 0%)' } }}
          transition={{ delay: baseDelay + i * 0.14, duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.img
            src={it.media.src}
            alt={it.media.alt}
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-[filter] duration-700 group-hover:brightness-110"
            variants={{ hidden: { scale: 1.35 }, show: { scale: 1 } }}
            transition={{ delay: baseDelay + i * 0.14, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          />
          {it.caption && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/90 via-espresso/30 to-transparent p-5 pt-16">{it.caption}</div>
          )}
        </motion.li>
      ))}
    </motion.ul>
  )
}
