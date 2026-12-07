import { ArrowLeft, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { OutfitDetail, SLOT_LABEL } from '@/components/OutfitDetail'
import { deleteHistoryItem, listHistory, listSaved, saveLook, unsaveLook, type HistoryItem, type Outfit, type SavedLook } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { MEDIA } from '@/lib/media'

const fmt = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Profile > History: every set of looks the user has generated, newest first. */
export function History() {
  const { session } = useAuth()
  const token = session?.access_token
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  const [saved, setSaved] = useState<SavedLook[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<{ rec: string; index: number; outfit: Outfit } | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const [h, s] = await Promise.all([listHistory(token), listSaved(token)])
      setItems(h); setSaved(s); setError(null)
    } catch (e) {
      setError((e as Error).message === 'Failed to fetch' ? 'Could not reach the FitCheck server.' : (e as Error).message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  const savedId = (rec: string, i: number) => saved.find((s) => s.recommendation_id === rec && s.outfit_index === i)?.id
  async function run(fn: () => Promise<unknown>) {
    try { await fn(); await load() } catch (e) { setError((e as Error).message) }
  }

  return (
    <section className="mx-auto max-w-6xl px-5 pb-28 pt-12 md:px-10 md:pt-16" aria-labelledby="history-page-title">
      <Link to="/profile" className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.18em] text-ivory/80 transition hover:text-ember"><ArrowLeft className="size-4" aria-hidden /> Back to profile</Link>
      <p className="eyebrow mt-8">Profile · History</p>
      <h1 id="history-page-title" className="display mt-4 text-5xl md:text-7xl">Every look, <em className="text-ember">remembered.</em></h1>
      <p className="mt-5 max-w-2xl text-lg text-ivory/75">Each time you ask for looks, the set is kept here. Open any look again, save it, or delete sets you don't need.</p>

      {error && <p role="alert" className="mt-8 text-base text-danger">{error}</p>}
      {items === null && !error && <p className="mt-10 text-lg text-ivory-muted">Loading…</p>}
      {items?.length === 0 && (
        <p className="mt-10 text-lg text-ivory-muted">No looks yet. <Link to="/looks" className="text-ember hover:underline">Get your first looks</Link>.</p>
      )}

      <ol className="mt-14 space-y-16">
        {items?.map((h, hi) => (
          <motion.li key={h.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(hi, 5) * 0.06 }}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-caramel">{fmt(h.created_at)}</p>
                <h2 className="display mt-2 text-3xl capitalize md:text-4xl">{h.occasion}</h2>
              </div>
              <button type="button" onClick={() => token && run(() => deleteHistoryItem(token, h.id))}
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-ivory-muted transition hover:text-danger">
                <Trash2 className="size-4" aria-hidden /> Delete this set
              </button>
            </div>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {h.outfits.map((o, i) => {
                const photo = o.products?.find((x) => x.image_url)
                return (
                  <li key={o.name + i}>
                    <button type="button" onClick={() => setOpen({ rec: h.id, index: i, outfit: o })}
                      className="group flex h-full w-full flex-col overflow-hidden border border-line text-left transition hover:-translate-y-1 hover:border-ember/70">
                      <span className="relative block aspect-[4/3] overflow-hidden bg-cocoa">
                        <img src={MEDIA.silkTexture.src} alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-50" />
                        {photo && <img src={photo.image_url!} alt={photo.name} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} className="relative size-full object-cover transition duration-700 group-hover:scale-105" />}
                        {savedId(h.id, i) && <span className="absolute right-3 top-3 rounded-full bg-ember px-2.5 py-1 text-xs font-medium text-espresso">Saved</span>}
                      </span>
                      <span className="flex flex-1 flex-col p-5">
                        <span className="font-display text-2xl">{o.name}</span>
                        <span className="mt-3 space-y-1 text-base text-ivory/80">
                          {o.pieces.map((p) => (
                            <span key={p.slot + p.item} className="block"><span className="text-xs uppercase tracking-[0.16em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</span> {p.colour && <span className="capitalize">{p.colour} </span>}{p.item}</span>
                          ))}
                        </span>
                        <span className="mt-auto pt-4 text-sm uppercase tracking-[0.18em] text-ember">Open the look →</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </motion.li>
        ))}
      </ol>

      <OutfitDetail
        outfit={open?.outfit ?? null} media={MEDIA.silkTexture} index={open?.index ?? 0} onClose={() => setOpen(null)}
        saved={!!(open && savedId(open.rec, open.index))}
        onToggleSave={open && token ? () => run(async () => {
          const id = savedId(open.rec, open.index)
          if (id) await unsaveLook(token, id)
          else await saveLook(token, open.rec, open.index)
        }) : undefined}
      />
    </section>
  )
}
