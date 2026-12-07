import { Heart, History, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { OutfitDetail } from '@/components/OutfitDetail'
import { Button, buttonVariants } from '@/components/ui/Button'
import {
  deleteHistoryItem, deleteMyAccount, deleteMyData, getSummary, listHistory, listSaved, unsaveLook,
  type HistoryItem, type Outfit, type SavedLook, type Summary,
} from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { SHAPE_LABEL, UNDERTONE_LABEL } from '@/lib/fashion'
import { MEDIA } from '@/lib/media'

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

function Thumb({ outfit }: { outfit: Outfit }) {
  const photo = outfit.products?.find((x) => x.image_url)
  return (
    <span className="relative block aspect-[4/5] overflow-hidden bg-cocoa">
      <img src={MEDIA.silkTexture.src} alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-50" />
      {photo && <img src={photo.image_url!} alt={photo.name} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} className="relative size-full object-cover transition duration-700 group-hover:scale-105" />}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent" />
    </span>
  )
}

/** Module 8: dashboard, saved looks, history and data controls on the Profile page. */
export function MyData() {
  const { session, signOut } = useAuth()
  const navigate = useNavigate()
  const token = session?.access_token
  const [summary, setSummary] = useState<Summary | null>(null)
  const [saved, setSaved] = useState<SavedLook[] | null>(null)
  const [history, setHistory] = useState<HistoryItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<{ outfit: Outfit; index: number; savedId?: string } | null>(null)
  const [confirm, setConfirm] = useState<'data' | 'account' | null>(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setError(null)
    try {
      const [s, sv, h] = await Promise.all([getSummary(token), listSaved(token), listHistory(token)])
      setSummary(s); setSaved(sv); setHistory(h)
    } catch (e) {
      setError((e as Error).message === 'Failed to fetch' ? 'Could not reach the FitCheck server.' : (e as Error).message)
    }
  }, [token])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (saved && location.hash === '#saved') document.getElementById('saved')?.scrollIntoView({ behavior: 'smooth' })
  }, [saved])

  async function act(fn: () => Promise<unknown>) {
    setError(null)
    try { await fn(); await load() } catch (e) { setError((e as Error).message) }
  }

  async function runDelete() {
    if (!token || !confirm) return
    setBusy(true); setError(null)
    try {
      if (confirm === 'account') {
        await deleteMyAccount(token)
        await signOut()
        navigate('/', { replace: true })
        return
      }
      await deleteMyData(token)
      setDone('Your analyses, looks, saved looks and preferences have been deleted.')
      setConfirm(null); setTyped('')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const prefs = summary?.preferences
  const tiles = [
    { k: 'Body shape', v: summary?.body_shape ? SHAPE_LABEL[summary.body_shape] ?? summary.body_shape : 'Not set' },
    { k: 'Undertone', v: summary?.undertone ? UNDERTONE_LABEL[summary.undertone] ?? summary.undertone : 'Not set' },
    { k: 'Looks created', v: summary ? String(summary.looks_generated) : '…' },
    { k: 'Looks saved', v: summary ? String(summary.looks_saved) : '…' },
  ]

  return (
    <div className="mt-16 space-y-20">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      {/* Dashboard */}
      <section aria-labelledby="dash-title">
        <p className="eyebrow">Your style dashboard</p>
        <h2 id="dash-title" className="display mt-3 text-4xl md:text-5xl">At a glance</h2>
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden border border-line bg-line md:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.k} className="bg-espresso p-6">
              <dt className="text-xs uppercase tracking-[0.2em] text-caramel">{t.k}</dt>
              <dd className="mt-2 font-display text-3xl">{t.v}</dd>
            </div>
          ))}
        </dl>
        {summary && (
          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 text-base text-ivory-muted">
            {summary.palette.length > 0 && (
              <span className="flex items-center gap-2">Palette
                {summary.palette.slice(0, 8).map((c) => <span key={c.name} title={c.name} className="size-6 rounded-full border border-ivory/20" style={{ background: c.hex }} />)}
              </span>
            )}
            {prefs?.colours?.length ? <span>Loves {prefs.colours.join(', ')}</span> : null}
            {prefs?.budget_max_inr ? <span>Budget up to ₹{prefs.budget_max_inr}</span> : null}
            {summary.last_analysis_at && <span>Last analysed {when(summary.last_analysis_at)}</span>}
            <Link to="/analyze" className="text-ember hover:underline">Update analysis</Link>
          </div>
        )}
      </section>

      {/* Saved looks */}
      <section id="saved" aria-labelledby="saved-title" className="scroll-mt-28">
        <p className="eyebrow flex items-center gap-2"><Heart className="size-3.5" aria-hidden /> Saved looks</p>
        <h2 id="saved-title" className="display mt-3 text-4xl md:text-5xl">Your edit</h2>
        {saved === null ? <p className="mt-6 text-base text-ivory-muted">Loading…</p> : saved.length === 0 ? (
          <p className="mt-6 text-base text-ivory-muted">Nothing saved yet. Open a look on the <Link to="/looks" className="text-ember hover:underline">Looks</Link> page and tap “Save this look”.</p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3">
            {saved.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => setOpen({ outfit: s.outfit, index: s.outfit_index, savedId: s.id })} className="group block w-full border border-line text-left transition hover:border-ember/70">
                  <Thumb outfit={s.outfit} />
                  <span className="block p-4">
                    <span className="block font-display text-2xl leading-tight">{s.outfit.name}</span>
                    <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-caramel">{s.occasion} · {when(s.saved_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* History */}
      <section aria-labelledby="history-title">
        <p className="eyebrow flex items-center gap-2"><History className="size-3.5" aria-hidden /> History</p>
        <h2 id="history-title" className="display mt-3 text-4xl md:text-5xl">Past looks</h2>
        {history === null ? <p className="mt-6 text-base text-ivory-muted">Loading…</p> : history.length === 0 ? (
          <p className="mt-6 text-base text-ivory-muted">No looks yet. Your sets from the Looks page will appear here.</p>
        ) : (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {history.slice(0, 3).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                <span className="w-28 shrink-0 text-xs uppercase tracking-[0.18em] text-caramel">{when(h.created_at)}</span>
                <span className="w-32 shrink-0 text-lg capitalize">{h.occasion}</span>
                <span className="flex flex-1 flex-wrap gap-2">
                  {h.outfits.map((o, i) => (
                    <button key={o.name + i} type="button" onClick={() => setOpen({ outfit: o, index: i })} className="rounded-full border border-ivory/25 px-4 py-1.5 text-sm transition hover:border-ember hover:text-ember">{o.name}</button>
                  ))}
                </span>
                <button type="button" onClick={() => token && act(() => deleteHistoryItem(token, h.id))} aria-label={`Delete the ${h.occasion} set from ${when(h.created_at)}`} className="grid size-9 place-items-center rounded-full text-ivory-muted transition hover:text-danger">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link to="/profile/history" className={buttonVariants({ variant: 'outline', className: 'mt-6' })}>
          See full history{history && history.length > 3 ? ` (${history.length})` : ''} →
        </Link>
      </section>

      {/* Data controls */}
      <section aria-labelledby="data-title" className="border border-danger/30 p-6 md:p-8">
        <p className="eyebrow text-danger">Your data</p>
        <h2 id="data-title" className="display mt-3 text-3xl md:text-4xl">Delete your data</h2>
        <p className="mt-3 max-w-2xl text-base text-ivory-muted">Photos are never stored. What FitCheck keeps is your body-shape and colour results, preferences, generated looks and saved looks. You can wipe them here, or delete your whole account.</p>
        {done && <p role="status" className="mt-4 text-sm text-success">{done}</p>}
        {confirm ? (
          <div className="mt-6 max-w-md space-y-3">
            <label className="block text-base" htmlFor="confirm-delete">
              {confirm === 'account' ? 'This deletes your login and everything linked to it. It cannot be undone.' : 'This deletes your analyses, preferences, looks and saved looks. It cannot be undone.'}
              {' '}Type <strong>DELETE</strong> to confirm.
            </label>
            <input id="confirm-delete" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="h-11 w-full border border-line bg-cocoa/40 px-3 text-ivory outline-none focus:border-ember" />
            <div className="flex gap-3">
              <Button variant="danger" disabled={typed !== 'DELETE'} loading={busy} onClick={runDelete}>Delete permanently</Button>
              <Button variant="ghost" onClick={() => { setConfirm(null); setTyped('') }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="danger" onClick={() => { setConfirm('data'); setDone(null) }}><Trash2 className="size-4" aria-hidden /> Delete my data</Button>
            <Button variant="danger" onClick={() => { setConfirm('account'); setDone(null) }}>Delete my account</Button>
          </div>
        )}
      </section>

      <OutfitDetail
        outfit={open?.outfit ?? null} media={MEDIA.silkTexture} index={open?.index ?? 0} onClose={() => setOpen(null)}
        saved={!!open?.savedId}
        onToggleSave={open?.savedId ? () => token && act(async () => { await unsaveLook(token, open.savedId!); setOpen(null) }) : undefined}
      />
      <p className="text-sm text-ivory-muted">Need help? <Link to="/privacy" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'h-auto px-0' })}>Privacy</Link></p>
    </div>
  )
}
