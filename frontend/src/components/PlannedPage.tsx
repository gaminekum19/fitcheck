import { Construction } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/Button'
import { MODULES } from '@/lib/modules'

type Props = {
  eyebrow: string
  title: string
  module: keyof typeof MODULES
  willDo: string[]
}

/** An honest placeholder: says the screen is not built yet and what it will do. */
export function PlannedPage({ eyebrow, title, module, willDo }: Props) {
  const m = MODULES[module]
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-10 md:px-10 md:pt-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">{title}</h1>
      <div className="mt-10 border border-line bg-cocoa/40 p-6 md:p-8" role="status">
        <div className="flex items-center gap-3 text-ember">
          <Construction className="size-5" aria-hidden />
          <p className="text-xs font-semibold uppercase tracking-[0.18em]">
            Not built yet · Module {m.n}: {m.name}
          </p>
        </div>
        <p className="mt-4 text-ivory/85">When this module is finished, this screen will:</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ivory-muted">
          {willDo.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
      <Link to="/" className={buttonVariants({ variant: 'outline', className: 'mt-10' })}>
        Back to home
      </Link>
    </section>
  )
}
