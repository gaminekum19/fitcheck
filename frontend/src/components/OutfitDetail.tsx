import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Lightbulb, Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Outfit } from '@/lib/api'
import type { Media } from '@/lib/media'
import { demoProduct } from '@/lib/demoProducts'
import { DemoItemCard } from '@/components/demo/DemoItemCard'
import { FlatLay } from '@/components/demo/FlatLay'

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

/** Outfit Details: a full-screen panel that zooms in with a motion blur. */
export function OutfitDetail({ outfit, index, onClose, saved, onToggleSave }: {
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
            <div className="relative h-[42vh] md:h-full"><FlatLay outfit={outfit} /><p className="absolute bottom-3 left-3 rounded-full bg-espresso/80 px-3 py-1 text-xs uppercase tracking-[0.16em] text-ivory/85">The look, piece by piece</p></div>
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
                    <span className="w-24 shrink-0 text-xs uppercase tracking-[0.18em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</span>
                    <span className="flex-1 text-lg">{p.colour && <span className="capitalize">{p.colour} </span>}{p.item}</span>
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
                <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.18em] text-caramel"><Search className="size-4" aria-hidden /> Shop this look</p>
                <p className="mt-2 text-sm text-ivory-muted">Every piece of the outfit, plus real FitCheck Picks from our catalogue where one fits.</p>
                <ul className="mt-5 space-y-8">
                  {outfit.pieces.map((p) => {
                    const picks = productsForPiece(outfit, p)
                    return (
                      <li key={'s' + p.slot + p.item}>
                        <p className="mb-2 text-xs uppercase tracking-[0.18em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</p>
                        <DemoItemCard p={demoProduct(p, outfit.occasion)} />
                        {picks.length > 0 && (
                          <div className="mt-3 border-l-2 border-ember bg-ember/5 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ember">Our Pick for You · real product</p>
                            <ul className="mt-3 space-y-3">
                              {picks.map((x) => (
                                <li key={x.id}>
                                  <a href={x.link} target="_blank" rel="sponsored noopener noreferrer" className="group flex gap-4" aria-label={`${x.name}, FitCheck Pick on Meesho, affiliate link, opens in a new tab`}>
                                    <span className="relative block aspect-[3/4] w-24 shrink-0 overflow-hidden border border-line bg-cocoa">
                                      <span className="absolute left-1 top-1 z-10 rounded-full bg-ember px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.1em] text-espresso">FitCheck Pick</span>
                                      {x.image_url && <img src={x.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} className="size-full object-cover transition duration-500 group-hover:scale-105" />}
                                    </span>
                                    <span className="min-w-0">
                                      <span className="line-clamp-2 block text-base leading-snug group-hover:text-ember">{x.name}</span>
                                      <span className="mt-1 flex items-baseline gap-2"><span className="font-display text-xl">{x.price_inr != null ? `₹${x.price_inr}` : 'See price'}</span><span className="text-xs uppercase tracking-[0.12em] text-ivory-muted">Meesho</span></span>
                                      <span className="mt-1 block text-xs capitalize text-ivory-muted">{x.category} · {x.colour}</span>
                                      {x.why.map((w) => <span key={w} className="block text-sm leading-snug text-ivory/75">· {w}</span>)}
                                      <span className="mt-1.5 inline-block text-xs uppercase tracking-[0.14em] text-ember">View on Meesho →</span>
                                    </span>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-6 text-xs leading-relaxed text-ivory-muted">Illustrations and the Demo Price Comparison are samples to show how the outfit could be shopped: they are not live retailer prices or exact listings. “Shop on” buttons open each store's search results. FitCheck Picks are real Meesho products from our catalogue with their listed price; their links are affiliate links, so FitCheck may earn a commission at no extra cost to you.</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
