import { ExternalLink } from 'lucide-react'
import type { DemoProduct } from '@/lib/demoProducts'
import { GarmentArt } from './GarmentArt'

/** One outfit piece as a shoppable demo card. Prices are illustrative and labelled so. */
export function DemoItemCard({ p }: { p: DemoProduct }) {
  const save = p.highest.price - p.lowest.price
  return (
    <article className="grid gap-5 border border-line bg-cocoa/30 p-4 sm:grid-cols-[9.5rem_1fr]">
      <div className="relative">
        <GarmentArt kind={p.kind} hex={p.colour.hex} className="w-full rounded-sm" label={`Illustration of ${p.name}`} />
        <span className="absolute left-2 top-2 rounded-full bg-espresso/85 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-ivory/80">Illustration</span>
      </div>
      <div className="min-w-0">
        <h4 className="font-display text-2xl leading-tight">{p.name}</h4>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ivory-muted">
          <span>{p.category}</span>
          <span className="inline-flex items-center gap-1.5 capitalize"><span className="size-3.5 rounded-full border border-ivory/30" style={{ background: p.colour.hex }} aria-hidden />{p.colour.name}</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ivory/80">{p.description}</p>

        <div className="mt-4 border border-line/80 bg-espresso/50 p-3">
          <p className="text-[0.68rem] font-medium uppercase tracking-[0.14em] text-caramel">Demo Price Comparison · Illustrative Prices</p>
          <ul className="mt-2 divide-y divide-line/60 text-sm">
            {p.prices.map((x) => {
              const best = x.platform === p.lowest.platform
              return (
                <li key={x.platform} className={`flex items-center justify-between gap-2 py-1.5 ${best ? 'text-ember' : ''}`}>
                  <span>{x.platform}{best && <span className="ml-1.5 rounded-full bg-ember px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wider text-espresso">Lowest</span>}</span>
                  <span className={`font-display text-lg ${best ? '' : 'text-ivory/85'}`}>₹{x.price}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-xs text-ivory-muted">Lowest on {p.lowest.platform}, ₹{save} less than {p.highest.platform}. Sample prices for illustration, not live retailer prices.</p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {p.prices.map((x) => (
            <a key={x.platform} href={x.url} target="_blank" rel="noopener noreferrer"
              aria-label={`Search ${x.platform} for ${p.query}, opens in a new tab`}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-ivory/25 px-2 py-2 text-xs transition hover:border-ember hover:text-ember">
              Shop on {x.platform} <ExternalLink className="size-3 shrink-0" aria-hidden />
            </a>
          ))}
        </div>
        <p className="mt-1.5 text-[0.7rem] text-ivory-muted">Buttons open each store's search results for “{p.query}”, not one exact listing.</p>
      </div>
    </article>
  )
}
