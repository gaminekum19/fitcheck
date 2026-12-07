import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export const buttonVariants = cva(
  'group/btn relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-full text-[0.7rem] font-medium uppercase tracking-[0.2em] transition-all duration-300 ease-[var(--ease-editorial)] disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-ember text-espresso shadow-[0_10px_40px_-10px_rgba(232,90,24,0.7)] hover:bg-[#f06a2a] hover:shadow-[0_14px_50px_-8px_rgba(232,90,24,0.9)] active:translate-y-px',
        outline: 'border border-ivory/35 text-ivory backdrop-blur-sm hover:border-ember hover:text-ember',
        light: 'bg-ivory text-espresso hover:bg-beige',
        ghost: 'text-ivory hover:text-ember',
        danger: 'border border-danger/60 text-danger hover:bg-danger/10',
      },
      size: {
        md: 'h-12 px-7',
        lg: 'h-14 px-9',
        sm: 'h-9 px-4 text-[0.65rem]',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { loading?: boolean }

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  ),
)
Button.displayName = 'Button'
