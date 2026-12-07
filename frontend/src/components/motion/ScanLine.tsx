import { cn } from '@/lib/cn'

/** Scanning Line: an ember beam sweeping a photo, with viewfinder corners. */
export function ScanLine({ active, className }: { active: boolean; className?: string }) {
  if (!active) return null
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 z-10', className)}>
      <div className="absolute inset-0 bg-espresso/30 [background-image:linear-gradient(rgba(232,90,24,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(232,90,24,0.08)_1px,transparent_1px)] [background-size:28px_28px]" />
      <div className="absolute inset-x-0 h-24 -translate-y-full animate-scan bg-gradient-to-b from-transparent to-ember/25" />
      <div className="absolute inset-x-0 h-0.5 animate-scan bg-ember shadow-[0_0_24px_6px_rgba(232,90,24,0.75)]" />
      {['left-4 top-4 border-l-2 border-t-2', 'right-4 top-4 border-r-2 border-t-2', 'bottom-4 left-4 border-b-2 border-l-2', 'bottom-4 right-4 border-b-2 border-r-2'].map((c) => (
        <span key={c} className={cn('absolute size-8 border-ivory/80', c)} />
      ))}
    </div>
  )
}
