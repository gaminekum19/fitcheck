import type { Outfit, Product } from '@/lib/api'
import { cn } from '@/lib/cn'
import { demoProduct } from '@/lib/demoProducts'
import { assignPicks } from '@/lib/picks'
import { ProductPhoto } from './ProductPhoto'

function PickTile({ x }: { x: Product }) {
  return (
    <span className="absolute inset-0 bg-white">
      {x.image_url && <img src={x.image_url} alt={x.name} loading="lazy" referrerPolicy="no-referrer"
        onError={(e) => { e.currentTarget.style.display = 'none' }} className="size-full object-cover" />}
    </span>
  )
}

/**
 * The look piece by piece, as product photos: real FitCheck Picks (Meesho) where the catalogue
 * has a match, realistic demo photos for the rest. Each tile says which it is.
 */
export function FlatLay({ outfit, className }: { outfit: Outfit; className?: string }) {
  const { byPiece } = assignPicks(outfit)
  const all = outfit.pieces.map((_, i) => i)
  const shown = [...all.filter((i) => byPiece.has(i)), ...all.filter((i) => !byPiece.has(i))].slice(0, 4).sort((a, b) => a - b)
  const n = shown.length
  return (
    <div className={cn('grid size-full gap-0.5 bg-line', n >= 2 && 'grid-cols-2', n >= 3 && 'grid-rows-2', className)}>
      {shown.map((i, k) => {
        const p = outfit.pieces[i]
        const pick = byPiece.get(i)
        return (
          <div key={p.slot + p.item} className={cn('relative overflow-hidden', n === 3 && k === 0 && 'row-span-2')}>
            {pick ? <PickTile x={pick} /> : <ProductPhoto p={demoProduct(p, outfit.occasion)} className="absolute inset-0" />}
            <span className={cn('absolute right-2 top-2 rounded-full px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.1em] shadow',
              pick ? 'bg-ember text-espresso' : 'bg-white/85 text-[#3B2A20]')}>
              {pick ? 'FitCheck Pick' : 'Demo'}
            </span>
          </div>
        )
      })}
    </div>
  )
}
