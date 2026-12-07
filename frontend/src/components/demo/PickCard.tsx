import { ExternalLink } from 'lucide-react'
import type { Product } from '@/lib/api'

/** A real Meesho product from the FitCheck catalogue: its own photo, name, price and affiliate link, untouched. */
export function PickCard({ x }: { x: Product }) {
  return (
    <article className="grid gap-5 border border-ember/60 bg-ember/5 p-4 sm:grid-cols-[9.5rem_1fr]">
      <a href={x.link} target="_blank" rel="sponsored noopener noreferrer" tabIndex={-1} aria-hidden
        className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-white">
        {x.image_url && <img src={x.image_url} alt="" loading="lazy" referrerPolicy="no-referrer"
          onError={(e) => { e.currentTarget.style.display = 'none' }} className="size-full object-cover transition duration-500 hover:scale-105" />}
        <span className="absolute left-2 top-2 rounded-full bg-ember px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-espresso">FitCheck Pick</span>
      </a>
      <div className="min-w-0">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ember">Our Pick for You · real product on Meesho</p>
        <h4 className="mt-1 font-display text-2xl leading-tight">{x.name}</h4>
        <p className="mt-1 text-sm capitalize text-ivory-muted">{x.category} · {x.colour}</p>
        <p className="mt-3 font-display text-3xl">{x.price_inr != null ? `₹${x.price_inr}` : 'See price on Meesho'}</p>
        <p className="text-xs text-ivory-muted">Listed price on Meesho when added to our catalogue</p>
        {x.why.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm leading-snug text-ivory/80">{x.why.map((w) => <li key={w}>· {w}</li>)}</ul>
        )}
        <a href={x.link} target="_blank" rel="sponsored noopener noreferrer"
          aria-label={`View ${x.name} on Meesho, affiliate link, opens in a new tab`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2.5 text-sm font-medium text-espresso transition hover:brightness-110">
          View on Meesho <ExternalLink className="size-3.5" aria-hidden />
        </a>
        <p className="mt-1.5 text-[0.7rem] text-ivory-muted">Affiliate link</p>
      </div>
    </article>
  )
}
