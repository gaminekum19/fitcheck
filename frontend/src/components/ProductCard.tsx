import { ExternalLink, ShoppingBag } from 'lucide-react'
import type { Product } from '@/lib/api'

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

/** A real catalogue product with its affiliate link (opens the shop in a new tab). */
export function ProductCard({ product }: { product: Product }) {
  return (
    <a
      href={product.link}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className="group flex flex-col overflow-hidden border border-line bg-cocoa/30 transition hover:-translate-y-1 hover:border-ember/60"
      aria-label={`${product.name}${product.price_inr != null ? `, ${inr.format(product.price_inr)}` : ''}. Affiliate link, opens in a new tab`}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-cocoa">
        {product.image_url ? (
          <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <div className="grid size-full place-items-center text-ivory/40"><ShoppingBag className="size-8 stroke-1" aria-hidden /></div>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-espresso/80 px-2 py-0.5 text-[0.55rem] uppercase tracking-[0.16em] text-caramel backdrop-blur">Affiliate link</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="line-clamp-2 text-sm leading-snug">{product.name}</p>
        {product.why[0] && <p className="text-[0.7rem] leading-snug text-ivory-muted">{product.why[0]}</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-lg">{product.price_inr != null ? inr.format(product.price_inr) : <span className="text-xs text-ivory-muted">See price</span>}</span>
          <ExternalLink className="size-4 text-ivory/50 transition group-hover:text-ember" aria-hidden />
        </div>
      </div>
    </a>
  )
}
