import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }

export const Field = forwardRef<HTMLInputElement, Props>(({ label, hint, error, className, ...props }, ref) => {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-[0.16em] text-ivory/90">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-12 w-full rounded-sm border border-ivory/25 bg-cocoa/50 px-4 text-ivory placeholder:text-ivory/35',
          'transition-colors focus:border-ember focus:outline-none focus-visible:outline-none focus:ring-1 focus:ring-ember',
          error && 'border-danger',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${id}-err`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ivory-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
Field.displayName = 'Field'
