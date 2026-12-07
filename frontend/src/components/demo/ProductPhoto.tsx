import { cn } from '@/lib/cn'
import type { DemoProduct } from '@/lib/demoProducts'
import { useStockPhoto } from '@/lib/photos'

/**
 * A realistic stock photo of a demo product. While it loads a soft shimmer shows; if there is
 * no photo, a plain tile with the product's name and colour (never a drawing).
 */
export function ProductPhoto({ p, className, credit = false }: { p: DemoProduct; className?: string; credit?: boolean }) {
  const photo = useStockPhoto(p.photoQuery, p.colour.hex)
  return (
    <figure className={cn('relative overflow-hidden bg-[#EFE9E1]', className)}>
      {photo === undefined && <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#F4EFE8] to-[#E4DBCF]" aria-hidden />}
      {photo && (
        <img src={photo.src} alt={photo.alt ? `${p.name}: ${photo.alt}` : p.name} loading="lazy"
          className="absolute inset-0 size-full object-cover" />
      )}
      {photo === null && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F4EFE8] to-[#E4DBCF] p-3 text-center">
          <span className="size-7 rounded-full border border-black/10 shadow-inner" style={{ background: p.colour.hex }} aria-hidden />
          <span className="font-display text-base leading-tight text-[#3B2A20]">{p.name}</span>
        </span>
      )}
      {credit && photo && (
        <figcaption className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-2 pb-1 pt-4 text-[0.6rem] text-white/85">
          Photo: <a href={photo.photographer_url || photo.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{photo.photographer || 'photographer'}</a>
          {' '}on <a href={photo.source_url || photo.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{photo.source ?? 'stock library'}</a>
        </figcaption>
      )}
    </figure>
  )
}
