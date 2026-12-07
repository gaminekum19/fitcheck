import { AlertCircle, Check, RefreshCw, PartyPopper, Coffee, Briefcase, Snowflake, Sun, Sparkles, Heart, Plane, PenLine, CheckCircle2 } from 'lucide-react'
import { useCallback, useEffect, useState, type ComponentType } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { TextMaskReveal } from '@/components/motion/TextMaskReveal'
import { OutfitDetail, SLOT_LABEL } from '@/components/OutfitDetail'
import { MEDIA, OCCASION_MEDIA } from '@/lib/media'
import { Button, buttonVariants } from '@/components/ui/Button'
import { getRecommendations, saveLook, unsaveLook, type Recommendations } from '@/lib/api'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'
import { BOTTOM_SIZES, COLOUR_CHOICES, COVERAGE, DISLIKES, OCCASIONS, SHAPE_LABEL, TOP_SIZES, UNDERTONE_LABEL, type OccasionId } from '@/lib/fashion'
import { getPreferences, latestProfile, savePreferences, type Preferences, type SavedBody, type SavedColour } from '@/lib/profileData'

const ICONS: Record<OccasionId, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  party: PartyPopper, casual: Coffee, formal: Briefcase, winter: Snowflake, summer: Sun,
  traditional: Sparkles, date: Heart, travel: Plane, custom: PenLine,
}
const EMPTY: Preferences = { preferred_styles: [], colours: [], sizes: {}, budget_min_inr: null, budget_max_inr: null, coverage: null, dislikes: [] }
const TODAY_KEY = 'fitcheck.today'


function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
}

const SWATCH: Record<string, string> = {
  Black: '#111', White: '#f5f5f5', Beige: '#d9c3a0', Brown: '#6b4226', Red: '#c0262d', Maroon: '#6d1a24', Pink: '#e48aa8',
  Orange: '#e86a1f', Yellow: '#e8c21f', Green: '#2f8a4c', Olive: '#6b6b2e', Blue: '#2f5fbf', Navy: '#1c2541', Purple: '#6a3d9a',
  Grey: '#8a8a8a', Gold: '#c9a227',
}

function ChipGroup({ label, hint, options, selected, onToggle, single }: { label: string; hint?: string; options: readonly string[]; selected: string[]; onToggle: (v: string) => void; single?: boolean }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-ivory">{label}</legend>
      {hint && <p className="mt-1.5 text-xs text-ivory-muted">{hint}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5" role={single ? 'radiogroup' : 'group'}>
        {options.map((o) => {
          const on = selected.includes(o)
          return (
            <button key={o} type="button" role={single ? 'radio' : 'checkbox'} aria-checked={on} onClick={() => onToggle(o)}
              className={cn('inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-colors', on ? 'border-ember bg-ember/15 text-ivory' : 'border-ivory/20 text-ivory/75 hover:border-ivory/50 hover:text-ivory')}>
              {SWATCH[o] && <span className="size-3 rounded-full border border-ivory/30" style={{ background: SWATCH[o] }} aria-hidden />}
              {on && !SWATCH[o] && <Check className="size-3.5 text-ember" aria-hidden />}
              {o}
              {on && SWATCH[o] && <Check className="size-3.5 text-ember" aria-hidden />}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** "What are you dressing for today?" plus optional preferences (blueprint §4, §20.6 E). */
export function Looks() {
  const { user, session } = useAuth()
  const location = useLocation()
  const justSaved = Boolean((location.state as { saved?: boolean } | null)?.saved)

  const [profile, setProfile] = useState<{ body: SavedBody | null; colour: SavedColour | null } | null>(null)
  const [prefs, setPrefs] = useState<Preferences>(EMPTY)
  const [today, setToday] = useState<{ occasion: OccasionId | null; custom: string }>(() => {
    try { return JSON.parse(localStorage.getItem(TODAY_KEY) ?? '') } catch { return { occasion: null, custom: '' } }
  })
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [budgetError, setBudgetError] = useState<string | null>(null)
  const [recs, setRecs] = useState<Recommendations | null>(null)
  const [recsBusy, setRecsBusy] = useState(false)
  const [recsError, setRecsError] = useState<string | null>(null)
  const [seed, setSeed] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  /** Module 8: which looks of the current set are saved (outfit index → saved row id). */
  const [savedIds, setSavedIds] = useState<Record<number, string>>({})
  const [saveLookError, setSaveLookError] = useState<string | null>(null)

  async function toggleSave(i: number) {
    if (!session || !recs?.id) return
    setSaveLookError(null)
    const id = savedIds[i]
    try {
      if (id) {
        await unsaveLook(session.access_token, id)
        setSavedIds(({ [i]: _gone, ...rest }) => rest)
      } else {
        const r = await saveLook(session.access_token, recs.id, i)
        setSavedIds((m) => ({ ...m, [i]: r.id }))
      }
    } catch (e) {
      setSaveLookError((e as Error).message)
    }
  }
  const closeDetail = useCallback(() => setOpen(null), [])

  useEffect(() => {
    if (!user) return
    Promise.all([latestProfile(user.id), getPreferences(user.id)])
      .then(([p, pr]) => { setProfile(p); if (pr) setPrefs({ ...EMPTY, ...pr, sizes: pr.sizes ?? {} }) })
      .catch((e: Error) => setLoadError(e.message))
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { localStorage.setItem(TODAY_KEY, JSON.stringify(today)) }, [today])

  const update = (p: Partial<Preferences>) => { setPrefs((x) => ({ ...x, ...p })); setSaveState('idle') }

  async function save() {
    if (!user) return
    const { budget_min_inr: lo, budget_max_inr: hi } = prefs
    if (lo != null && hi != null && lo > hi) return setBudgetError('The minimum budget is higher than the maximum.')
    setBudgetError(null)
    setSaveState('saving')
    try {
      await savePreferences(user.id, { ...prefs, preferred_styles: today.occasion ? Array.from(new Set([...prefs.preferred_styles, today.occasion])) : prefs.preferred_styles })
      setSaveState('saved')
    } catch (e) {
      setSaveError((e as Error).message)
      setSaveState('error')
      return
    }
    await showLooks(0)
  }

  async function showLooks(nextSeed: number) {
    if (!session || !today.occasion) return
    setRecsBusy(true)
    setRecsError(null)
    try {
      const r = await getRecommendations(session.access_token, today.occasion, today.occasion === 'custom' ? today.custom.trim() : null, nextSeed)
      setRecs(r)
      setSavedIds({})
      setSeed(nextSeed)
      requestAnimationFrame(() => document.getElementById('looks-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e) {
      setRecsError((e as Error).message === 'Failed to fetch' ? 'Could not reach the FitCheck server. Is the backend running?' : (e as Error).message)
    } finally {
      setRecsBusy(false)
    }
  }

  const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Math.round(Number(v))))

  const heroMedia = OCCASION_MEDIA[today.occasion ?? 'party']
  return (
    <>
    {/* HERO · the backdrop follows the occasion you pick */}
    <section className="relative -mt-20 overflow-hidden md:-mt-24" aria-labelledby="looks-title">
      <AnimatePresence mode="popLayout">
        <motion.img
          key={heroMedia.src}
          src={heroMedia.src}
          alt=""
          aria-hidden
          initial={{ opacity: 0, scale: 1.15, filter: 'blur(14px)' }}
          animate={{ opacity: 0.55, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 size-full object-cover object-[center_30%]"
        />
      </AnimatePresence>
      <div className="grain absolute inset-0 bg-gradient-to-r from-espresso via-espresso/75 to-espresso/20" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-t from-espresso via-transparent to-espresso/60" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-36 md:px-10 md:pb-20 md:pt-44">
        <p className="eyebrow flex items-center gap-4"><span className="h-px w-14 bg-caramel" aria-hidden /> Looks · Today</p>
        <TextMaskReveal as="h1" id="looks-title" delay={0.15} className="display mt-6 text-[clamp(3rem,7.5vw,7.5rem)]" lines={['What are you', <em key="d" className="text-ember">dressing for?</em>]} />

        {justSaved && (
          <p role="status" className="mt-8 inline-flex gap-3 border border-success/40 bg-success/10 px-4 py-3 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Your fashion profile is saved.
          </p>
        )}
        {loadError && <p role="alert" className="mt-6 flex gap-3 text-sm text-danger"><AlertCircle className="mt-0.5 size-4" aria-hidden />Could not load your profile: {loadError}</p>}

        {profile && (
          <div className="mt-10 flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full border border-ivory/25 bg-espresso/50 px-4 py-2 backdrop-blur"><span className="text-ivory-muted">Shape · </span>{profile.body ? SHAPE_LABEL[profile.body.body_shape_estimate] : 'not set'}</span>
            <span className="rounded-full border border-ivory/25 bg-espresso/50 px-4 py-2 backdrop-blur"><span className="text-ivory-muted">Undertone · </span>{profile.colour ? UNDERTONE_LABEL[profile.colour.undertone_estimate] : 'not set'}</span>
            {profile.colour?.palette?.length ? (
              <span className="flex -space-x-1.5 rounded-full border border-ivory/25 bg-espresso/50 px-3 py-2 backdrop-blur" aria-hidden>
                {profile.colour.palette.map((c) => <span key={c.hex} className="size-5 rounded-full border border-espresso" style={{ background: c.hex }} />)}
              </span>
            ) : null}
            <Link to="/analyze" className="px-2 text-[0.68rem] uppercase tracking-[0.2em] underline underline-offset-4 hover:text-ember">
              {profile.body || profile.colour ? 'Update' : 'Set up your profile'}
            </Link>
          </div>
        )}
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 pb-28 md:px-10">
      {/* Occasion filmstrip */}
      <div role="radiogroup" aria-label="Occasion" className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-9 md:overflow-visible md:px-0">
        {OCCASIONS.map((o, i) => {
          const Icon = ICONS[o.id]
          const on = today.occasion === o.id
          const m = OCCASION_MEDIA[o.id]
          return (
            <motion.button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setToday((t) => ({ ...t, occasion: o.id }))}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={cn('group relative h-72 w-40 shrink-0 snap-start overflow-hidden border text-left transition-all duration-500 md:w-auto',
                on ? 'border-ember shadow-[0_20px_60px_-15px_rgba(232,90,24,0.7)] md:-translate-y-3' : 'border-line hover:-translate-y-1.5 hover:border-ivory/40')}>
              <img src={m.src} alt="" aria-hidden loading="lazy" className={cn('absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110', on ? 'brightness-90' : 'brightness-[0.45] grayscale-[40%] group-hover:brightness-75 group-hover:grayscale-0')} />
              <span className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/30 to-transparent" aria-hidden />
              <Icon className={cn('absolute left-4 top-4 size-5 stroke-[1.25]', on ? 'text-ember' : 'text-ivory/70')} aria-hidden />
              <span className="absolute inset-x-4 bottom-4">
                <span className="display block text-xl leading-[1.05] [overflow-wrap:anywhere]">{o.label}</span>
                <span className="mt-1 block text-[0.68rem] leading-snug text-ivory/70">{o.hint}</span>
              </span>
              {on && <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-ember text-espresso"><Check className="size-4" aria-hidden /><span className="sr-only">Selected</span></span>}
            </motion.button>
          )
        })}
      </div>
      {today.occasion === 'custom' && (
        <div className="mt-6 max-w-xl">
          <Field label="Describe the occasion or look" placeholder="e.g. Haldi ceremony, college farewell, beach brunch" maxLength={120}
            value={today.custom} onChange={(e) => setToday((t) => ({ ...t, custom: e.target.value }))} />
        </div>
      )}

      {/* Optional refinements */}
      <details className="group mt-12 rounded-sm border border-line" open={Boolean(prefs.budget_max_inr || prefs.colours.length || prefs.dislikes.length)}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 md:p-8">
          <span>
            <span className="block text-sm font-semibold uppercase tracking-[0.16em]">Refine your look</span>
            <span className="mt-1 block text-sm text-ivory-muted">Optional: budget, sizes, colours and things to avoid</span>
          </span>
          <span className="text-2xl text-ember transition-transform group-open:rotate-45" aria-hidden>+</span>
        </summary>
        <div className="divide-y divide-line border-t border-line">
          <div className="grid gap-10 p-6 md:grid-cols-2 md:gap-16 md:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">Budget per item</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Field label="From (₹)" type="number" inputMode="numeric" min={0} placeholder="0" value={prefs.budget_min_inr ?? ''} onChange={(e) => update({ budget_min_inr: num(e.target.value) })} />
                <Field label="Up to (₹)" type="number" inputMode="numeric" min={0} placeholder="Any" value={prefs.budget_max_inr ?? ''} error={budgetError ?? undefined} onChange={(e) => update({ budget_max_inr: num(e.target.value) })} />
              </div>
            </div>
            <div className="space-y-8">
              <ChipGroup label="Top size" single options={TOP_SIZES} selected={prefs.sizes.top ? [prefs.sizes.top] : []} onToggle={(v) => update({ sizes: { ...prefs.sizes, top: prefs.sizes.top === v ? undefined : v } })} />
              <ChipGroup label="Bottom (waist) size" single options={BOTTOM_SIZES} selected={prefs.sizes.bottom ? [prefs.sizes.bottom] : []} onToggle={(v) => update({ sizes: { ...prefs.sizes, bottom: prefs.sizes.bottom === v ? undefined : v } })} />
            </div>
          </div>
          <div className="p-6 md:p-8">
            <ChipGroup label="Colours you love" hint="Pick as many as you like." options={COLOUR_CHOICES} selected={prefs.colours} onToggle={(v) => update({ colours: toggle(prefs.colours, v) })} />
          </div>
          <div className="grid gap-10 p-6 md:grid-cols-[1fr_2fr] md:gap-16 md:p-8">
            <ChipGroup label="Coverage" single options={COVERAGE.map((c) => c.label)} selected={COVERAGE.filter((c) => c.id === prefs.coverage).map((c) => c.label)} onToggle={(v) => update({ coverage: COVERAGE.find((c) => c.label === v)!.id })} />
            <ChipGroup label="Things you'd rather avoid" hint="We'll leave these out of your looks." options={DISLIKES} selected={prefs.dislikes} onToggle={(v) => update({ dislikes: toggle(prefs.dislikes, v) })} />
          </div>
        </div>
      </details>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={save} loading={saveState === 'saving' || recsBusy} disabled={!today.occasion || (today.occasion === 'custom' && !today.custom.trim())}>
          Show my looks
        </Button>
        {!today.occasion && <p className="text-sm text-ivory-muted">Pick an occasion first.</p>}
        {saveState === 'saved' && !recsBusy && <p role="status" className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" aria-hidden />Choices saved.</p>}
        {saveState === 'error' && <p role="alert" className="text-sm text-danger">Could not save: {saveError}</p>}
      </div>

      {recsError && (
        <p role="alert" className="mt-6 flex gap-3 border border-danger/50 bg-danger/10 p-4 text-sm"><AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{recsError}</p>
      )}

      {recs && (
        <div id="looks-results" className="mt-20 scroll-mt-8" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Your edit</p>
              <h2 className="display mt-3 text-4xl md:text-6xl">Looks for <em className="text-ember">{OCCASIONS.find((o) => o.id === recs.occasion)?.label ?? recs.occasion}</em></h2>
            </div>
            <Button variant="outline" onClick={() => showLooks(seed + 1)} loading={recsBusy}>
              <RefreshCw className="size-4" aria-hidden /> Show other ideas
            </Button>
          </div>
          {recs.notes.length > 0 && (
            <ul className="mt-6 space-y-1 text-sm text-ivory-muted">{recs.notes.map((n) => <li key={n}>• {n}</li>)}</ul>
          )}
          <ul className="mt-14 grid gap-5 md:grid-cols-3">
            {recs.outfits.map((o, i) => {
              const photos = (o.products ?? []).filter((x) => x.image_url).slice(0, 3)
              return (
                <motion.li key={o.name + seed} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  <button type="button" onClick={() => setOpen(i)} aria-label={`Open ${o.name}`}
                    className="group flex h-full w-full flex-col overflow-hidden border border-line bg-espresso text-left transition duration-500 hover:-translate-y-1 hover:border-ember/70 hover:shadow-[0_30px_80px_-30px_rgba(232,90,24,0.6)]">
                    <div className="relative aspect-[4/5] overflow-hidden bg-cocoa">
                      {photos.length ? (
                        <div className={cn('grid size-full gap-0.5', photos.length > 1 && 'grid-cols-[2fr_1fr] grid-rows-2')}>
                          {photos.map((x, k) => (
                            <img key={x.id} src={x.image_url!} alt={x.name} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
                              className={cn('size-full object-cover transition duration-700 group-hover:scale-105', k === 0 && photos.length > 1 && 'row-span-2', photos.length === 2 && k === 1 && 'row-span-2')} />
                          ))}
                        </div>
                      ) : (
                        <div className="relative size-full"><img src={MEDIA.silkTexture.src} alt="" aria-hidden className="size-full object-cover opacity-60" /><span className="absolute inset-0 grid place-items-center px-6 text-center font-display text-2xl italic text-ivory/80">{o.name}</span></div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent" />
                      <p className="absolute left-4 top-3 font-display text-4xl italic text-ivory drop-shadow">0{i + 1}</p>
                      <span className="absolute bottom-3 left-4 text-[0.58rem] uppercase tracking-[0.2em] text-ivory/80">{photos.length ? `${o.products!.length} FitCheck Pick${o.products!.length === 1 ? '' : 's'}` : 'No matching pick yet'}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="display text-3xl">{o.name}</h3>
                      <ul className="mt-4 space-y-1.5 text-sm text-ivory/80">
                        {o.pieces.map((p) => (
                          <li key={p.slot + p.item} className="flex gap-3"><span className="w-20 shrink-0 text-[0.62rem] uppercase tracking-[0.18em] text-caramel">{SLOT_LABEL[p.slot] ?? p.slot}</span><span>{p.colour && <span className="capitalize">{p.colour} </span>}{p.item}</span></li>
                        ))}
                      </ul>
                      <span className="mt-auto pt-5 text-[0.65rem] uppercase tracking-[0.22em] text-ember">Open the look →</span>
                    </div>
                  </button>
                </motion.li>
              )
            })}
          </ul>
          <p className="mt-6 text-xs text-ivory-muted">
            Photos are FitCheck Picks: real Meesho products from our catalogue (affiliate links). Open a look to shop matching products or save it. Every set is kept in your history on the Profile page.
          </p>
          {saveLookError && <p role="alert" className="mt-3 text-sm text-danger">{saveLookError}</p>}
          <OutfitDetail outfit={open != null ? recs.outfits[open] : null} media={MEDIA.silkTexture} index={open ?? 0} onClose={closeDetail} budget={{ min: prefs.budget_min_inr, max: prefs.budget_max_inr }}
            saved={open != null && !!savedIds[open]} onToggleSave={recs.id && open != null ? () => toggleSave(open) : undefined} />
        </div>
      )}

      <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-l-2 border-caramel bg-gradient-to-r from-cocoa/60 to-transparent p-6">
        <p className="text-sm text-ivory-muted">Your saved looks and past sets live on your profile.</p>
        <div className="flex gap-4">
          <Link to="/profile#saved" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'px-0' })}>Saved looks</Link>
          <Link to="/analyze" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'px-0' })}>Update my profile</Link>
        </div>
      </div>
    </section>
    </>
  )
}
