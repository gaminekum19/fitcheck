import { cn } from '@/lib/cn'

/** An oversized serif ticker. Decorative, so hidden from screen readers. */
export function Marquee({ words, className }: { words: string[]; className?: string }) {
  const row = words.flatMap((w) => [w, '✦'])
  return (
    <div aria-hidden className={cn('flex overflow-hidden whitespace-nowrap', className)}>
      <div className="flex shrink-0 animate-marquee items-center gap-10 pr-10">
        {[...row, ...row].map((w, i) => (
          <span key={i} className={w === '✦' ? 'text-2xl text-ember' : 'display text-6xl italic md:text-8xl'}>{w}</span>
        ))}
      </div>
    </div>
  )
}
