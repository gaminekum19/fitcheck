import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('font-display text-[1.7rem] font-semibold italic tracking-tight text-ivory md:text-3xl', className)}>
      FitCheck<sup className="ml-0.5 align-super text-[0.4em] text-ember">®</sup>
    </Link>
  )
}
