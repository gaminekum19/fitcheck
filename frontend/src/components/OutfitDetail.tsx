import { AnimatePresence, motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion'
import { Heart, Lightbulb, Search, X } from 'lucide-react'
import { useEffect, useRef, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Outfit } from '@/lib/api'
import type { Media } from '@/lib/media'

const SLOT_CATEGORY: Record<string, string> = { shoes: 'footwear', accessory: 'accessories' }

/** Catalogue products the backend matched to this look that fit one piece's category. */
function productsForPiece(outfit: Outfit, piece: Outfit['pieces'][number]) {
  const cat = piece.category ?? SLOT_CATEGORY[piece.slot]
  if (!cat) return []
  const cats = new Set([cat])
  if (outfit.occasion === 'traditional' && (cat === 'tops' || cat === 'skirts')) cats.add('ethnic')
  return (outfit.products ?? []).filter((x) => cats.has(x.category))
}

export const SLOT_LABEL: Record<string, string> = {
  top: 'Top', bottom: 'Bottom', dress: 'Dress', set: 'Set', layer: 'Layer', shoes: 'Shoes', accessory: 'Accessory', saree: 'Saree',
}

/** Image Zoom: the photo magnifies toward the pointer. */
function ZoomImage({ media, photo }: { media: Media; photo?: { src: string; alt: string } }) {
  const reduce = useReducedMotion()
  const ox = useMotionValue(0.5)
  const oy = useMotionValue(0.5)
  const s = useMotionValue(1)
  const scale = useSpring(s, { stiffness: 120, damping: 20 })
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    ox.set((e.clientX - r.left) / r.width)
    oy.set((e.clientY - r.top) / r.height)
  }
  return (
    <div
      className="grain relative h-[42vh] cursor-zoom-in overflow-hidden md:h-full"
      onPointerMove={reduce ? undefined : move}
      onPointerEnter={() => !reduce && s.set(1.6)}
      onPointerLeave={() => s.set(1)}
    >
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.3, filter: 'blur(18px)' }}
        animate={{ scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.img src={photo?.src ?? media.src} alt={photo?.alt ?? ''} referrerPolicy="no-referrer" className="size-full object-cover" style={{ scale, originX: ox, originY: oy }} />
      </motion.div>
      {photo && <p className="absolute bottom-4 left-4 z-10 rounded-full bg-espresso/80 px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em] text-ember">FitCheck Pick · {photo.alt}</p>}
      <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-espresso/60" />
    </div>
  )
}

/** Outfit Details: a full-screen panel that zooms in with a motion blur. */
export function OutfitDetail({ outfit, media, index, onClose, saved, onToggleSave }: {
  outfit: Outfit | null; media: Media; index: number; onClose: () => void; budget?: { min?: number | null; max?: number | null }
  /** Module 8: when given, a Save button appears. */
  saved?: boolean; onToggleSave?: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!outfit) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [outfit, onClose])

  return createPortal(
    <AnimatePresence>
      {outfit && (
        <motion.div
          className="fixed inset-0 z-50 flex items-stretch bg-espresso/80 backdrop-blur-md md:p-8"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="detail-title"
            className="relative mx-auto grid w-full max-w-6xl overflow-y-auto border border-line bg-espresso md:grid-cols-[1.05fr_1fr] md:overflow-hidden"
            initial={{ opacity: 0, x: 120, filter: 'blur(24px)', scale: 0.96 }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, x: -120, filter: 'blur(24px)', scale: 0.96 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <ZoomImage media={media} photo={(() => { const x = outfit.products?.find((q) => q.image_url); return x ? { src: x.image_url!, alt: x.name } : undefined })()} />
            <div className="relative flex flex-col p-7 md:overflow-y-auto md:p-12">
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close outfit details"
                className="absolute right-5 top-5 grid size-11 place-items-center rounded-full border border-ivory/30 transition hover:rotate-90 hover:border-ember hover:text-ember">
                <X className="size-5" aria-hidden />
              </button>
              <p className="eyebrow">Look 0{index + 1}</p>
              <h2 id="detail-title" className="display mt-4 pr-12 text-5xl md:text-6xl">{outfit.name}</h2>
              {onToggleSave && (
                <button type="button" onClick={onToggleSave} aria-pressed={!!saved}
                  className={`mt-5 inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-xs uppercase tracking-[0.18em] transition ${saved ? 'border-ember bg-ember text-espresso' : 'border-ivory/30 hover:border-ember hover:text-ember'}`}>
                  <Heart className={`size-4 ${saved ? 'fill-current' : ''}`} aria-hidden /> {saved ? 'Saved' : 'Save this look'}
                </button>
              )}
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {outfit.pieces.map((p, i) => (
                  <motion.li key={p.slot + p.item} className="flex items-baseline gap-5 py-4"
                    initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.07 }}>
                    <span className="w-24 shrink-0 text-[0.65rem] uppercase tracking-[0.2em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</span>
                    <span className="flex-1">{p.colour && <span className="capitalize">{p.colour} </span>}{p.item}</span>
                  </motion.li>
                ))}
              </ul>
              <p className="mt-8 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ember">Why this works</p>
              <ul className="mt-3 space-y-2 leading-relaxed text-ivory/85">
                {outfit.why.map((w) => <li key={w}>{w}</li>)}
              </ul>
              <p className="mt-6 flex gap-3 border-l-2 border-ember bg-cocoa/40 p-4 text-sm text-ivory/85">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden />{outfit.tip}
              </p>
              <div className="mt-10">
                <p className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-caramel"><Search className="size-3.5" aria-hidden /> Shop this look · FitCheck Picks</p>
                <ul className="mt-4 space-y-5">
                  {outfit.pieces.map((p) => {
                    const picks = productsForPiece(outfit, p)
                    return (
                      <li key={'s' + p.slot + p.item} className="border-b border-line pb-5">
                        <p className="text-[0.62rem] uppercase tracking-[0.2em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</p>
                        <p className="mt-1 text-sm">{p.colour && <span className="capitalize">{p.colour} </span>}{p.item}</p>
                        {picks.length > 0 && (
                          <ul className="mt-3 flex gap-3 overflow-x-auto pb-1">
                            {picks.map((x) => (
                              <li key={x.id} className="w-32 shrink-0">
                                <a href={x.link} target="_blank" rel="sponsored noopener noreferrer" className="group block" aria-label={`${x.name}, affiliate link, opens in a new tab`}>
                                  <span className="relative block aspect-[3/4] overflow-hidden border border-line bg-cocoa">
                                    <span className="absolute left-1 top-1 z-10 rounded-full bg-ember px-1.5 py-0.5 text-[0.5rem] font-medium uppercase tracking-[0.12em] text-espresso">FitCheck Pick</span>
                                    {x.image_url && <img src={x.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} className="size-full object-cover transition duration-500 group-hover:scale-105" />}
                                  </span>
                                  <span className="mt-1.5 line-clamp-2 block text-[0.7rem] leading-snug text-ivory/85 group-hover:text-ember">{x.name}</span>
                                  <span className="flex items-baseline gap-1.5"><span className="font-display text-sm">{x.price_inr != null ? `₹${x.price_inr}` : 'See price'}</span><span className="text-[0.55rem] uppercase tracking-[0.14em] text-ivory-muted">Meesho</span></span>
                                  {x.why.map((w) => <span key={w} className="block text-[0.6rem] leading-snug text-ivory-muted">· {w}</span>)}
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ul>
                {!(outfit.products?.length) && <p className="mt-3 text-sm text-ivory-muted">No FitCheck Picks match this look yet. Try “Show other ideas” or another occasion.</p>}
                <p className="mt-3 text-[0.68rem] text-ivory-muted">FitCheck Picks are real Meesho products from our catalogue, chosen for your shape, colours and preferences. Affiliate links: FitCheck may earn a commission and your price is unchanged. Prices are as listed on Meesho when added and may change.</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
