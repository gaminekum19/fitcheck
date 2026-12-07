import type { Outfit } from '@/lib/api'
import { cn } from '@/lib/cn'
import { garmentKind, pieceColour } from '@/lib/demoProducts'
import { GarmentArt } from './GarmentArt'

/** The whole outfit laid out piece by piece, each drawn in its recommended colour. */
export function FlatLay({ outfit, className }: { outfit: Outfit; className?: string }) {
  const pieces = outfit.pieces.slice(0, 4)
  const n = pieces.length
  return (
    <div className={cn('grid size-full gap-0.5 bg-line', n >= 2 && 'grid-cols-2', n >= 3 && 'grid-rows-2', className)}>
      {pieces.map((p, i) => (
        <div key={p.slot + p.item} className={cn('relative overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#FBF6EF,#E9DDCD)]', n === 3 && i === 0 && 'row-span-2')}>
          <GarmentArt kind={garmentKind(p.item, p.slot)} hex={pieceColour(p.colour, p.item).hex} bare className="absolute inset-[6%] size-[88%]" label={`${p.colour} ${p.item}`.trim()} />
        </div>
      ))}
    </div>
  )
}
