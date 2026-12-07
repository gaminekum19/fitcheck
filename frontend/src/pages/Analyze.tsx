import { motion } from 'framer-motion'
import { AlertCircle, ArrowRight, Info, RotateCcw, ShieldCheck } from 'lucide-react'
import { ScanLine } from '@/components/motion/ScanLine'
import { SpotlightSweep } from '@/components/motion/SpotlightSweep'
import { SplitReveal } from '@/components/motion/SplitReveal'
import { TextMaskReveal } from '@/components/motion/TextMaskReveal'
import { ProgressRing } from '@/components/motion/ProgressRing'
import { MEDIA } from '@/lib/media'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PhotoDrop } from '@/components/PhotoDrop'
import { ProfileReview } from '@/components/ProfileReview'
import { Button } from '@/components/ui/Button'
import { analysePhotos, type Analysis } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { SHAPE_LABEL, SHAPE_NOTE, UNDERTONE_LABEL, confidenceLabel } from '@/lib/fashion'
import { supabase } from '@/lib/supabase'

type Phase = 'idle' | 'working' | 'done' | 'error'

export function Analyze() {
  const { session, user } = useAuth()
  const [consent, setConsent] = useState(false)
  const [fullBody, setFullBody] = useState<File | null>(null)
  const [selfie, setSelfie] = useState<File | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Analysis | null>(null)
  const [manual, setManual] = useState(false)
  const ctrl = useRef<AbortController | null>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => ctrl.current?.abort(), [])

  async function run() {
    if (!session || (!fullBody && !selfie) || !consent) return
    setPhase('working')
    setError(null)
    ctrl.current = new AbortController()
    try {
      if (supabase && user) {
        // Record when consent was given (own row only, enforced by RLS).
        await supabase.from('profiles').update({ photo_consent_at: new Date().toISOString() }).eq('user_id', user.id)
      }
      const r = await analysePhotos(session.access_token, { fullBody: fullBody ?? undefined, selfie: selfie ?? undefined }, ctrl.current.signal)
      setResult(r)
      setPhase('done')
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setError((e as Error).message === 'Failed to fetch' ? 'Could not reach the FitCheck server. Is the backend running?' : (e as Error).message)
      setPhase('error')
    }
  }

  function reset() {
    setFullBody(null)
    setSelfie(null)
    setResult(null)
    setPhase('idle')
    setError(null)
  }

  const busy = phase === 'working'
  return (
    <>
      {/* HERO · Spotlight Sweep + Scanning Line */}
      <section className="relative -mt-20 overflow-hidden md:-mt-24" aria-labelledby="an-title">
        <div className="relative mx-auto grid max-w-7xl items-end gap-10 px-5 pb-16 pt-32 md:min-h-[86dvh] md:grid-cols-[1.15fr_0.85fr] md:items-center md:px-10 md:pt-36">
          <SpotlightSweep follow />
          <div className="relative z-10">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="eyebrow flex items-center gap-4">
              <span className="h-px w-14 bg-caramel" aria-hidden /> Analyze · Step 01
            </motion.p>
            <TextMaskReveal as="h1" id="an-title" delay={0.25} className="display mt-6 text-[clamp(3.4rem,8vw,8rem)]" lines={['Read your', <em key="s" className="text-ember">silhouette.</em>]} />
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8 }} className="mt-8 max-w-lg text-ivory/85">
              A full-body photo estimates your body-shape category. A clear, naturally lit face photo reads your undertone
              and palette. One photo is enough to start.
            </motion.p>
            <motion.a href="#upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-10 inline-flex items-center gap-3 text-[0.7rem] uppercase tracking-[0.24em] text-ivory/80 hover:text-ember">
              Begin <ArrowRight className="size-4" aria-hidden />
            </motion.a>
          </div>
          <motion.figure
            initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1], delay: 0.2 }}
            className="grain relative aspect-[4/3] overflow-hidden border border-line md:aspect-[4/5]"
          >
            <img src={MEDIA.leatherNoir.src} alt={MEDIA.leatherNoir.alt} className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 to-transparent" />
            <ScanLine active />
            <figcaption className="absolute bottom-6 left-6 right-6 flex justify-between text-[0.62rem] uppercase tracking-[0.24em] text-ivory/80">
              <span>Shoulders · Waist · Hips</span><span className="text-ember">Undertone</span>
            </figcaption>
          </motion.figure>
        </div>
      </section>

      <section id="upload" className="mx-auto max-w-7xl scroll-mt-24 px-5 pb-28 md:px-10">
        {/* Consent */}
        <div className="relative overflow-hidden border-l-2 border-ember bg-gradient-to-r from-cocoa/70 to-transparent p-6 md:p-8">
          <div className="flex gap-4">
            <ShieldCheck className="mt-0.5 size-6 shrink-0 text-ember" aria-hidden />
            <div className="space-y-3 text-sm text-ivory/85">
              <p className="display text-2xl text-ivory">Your photos stay yours.</p>
              <p>
                Photos are processed on the FitCheck server and are <strong>not stored</strong> or sent to any other AI
                service. Only the estimates are kept, once you choose to save them.{' '}
                <Link to="/privacy" className="underline underline-offset-4 hover:text-ember">Photo privacy</Link>
              </p>
              <label className="flex cursor-pointer items-start gap-3 pt-1 text-ivory">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-ember)]" />
                I agree to FitCheck processing my photos to estimate my body shape and colouring.
              </label>
            </div>
          </div>
        </div>

        {/* Upload slots */}
        <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-16">
          <PhotoDrop
            index="i." title="Full body" purpose="For body shape" file={fullBody} scanning={busy && Boolean(fullBody)}
            onChange={(f) => { setFullBody(f); setPhase('idle') }} disabled={busy}
            tips={['Head to feet in the frame, facing the camera, standing straight', 'Arms held slightly away from your sides', 'Fitted clothing and a plain background work best']}
          />
          <PhotoDrop
            index="ii." title="Face" purpose="For colour · optional" file={selfie} scanning={busy && Boolean(selfie)}
            onChange={(f) => { setSelfie(f); setPhase('idle') }} disabled={busy}
            tips={['Daylight near a window, no filters or beauty mode', 'Face the camera with cheeks clearly visible', 'If you skip this, we try your full-body photo instead']}
          />
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={run} loading={busy} disabled={!consent || (!fullBody && !selfie)}>
            {busy ? 'Scanning…' : 'Analyse my photos'}
            {!busy && <ArrowRight className="size-4" aria-hidden />}
          </Button>
          {(fullBody || selfie || result) && !busy && (
            <Button variant="ghost" onClick={reset}><RotateCcw className="size-4" aria-hidden /> Start over</Button>
          )}
          {!consent && (fullBody || selfie) && <p className="text-sm text-ivory-muted">Please tick the consent box first.</p>}
        </div>
        {busy && <p role="status" className="mt-4 text-sm text-ivory-muted">Reading proportions and skin tone. This usually takes a few seconds; the first run after the server starts can take longer.</p>}
        {phase === 'error' && error && (
          <p role="alert" className="mt-6 flex gap-3 border border-danger/50 bg-danger/10 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /><span>{error}</span>
          </p>
        )}

        {!result && !busy && (
          <p className="mt-8 text-sm text-ivory-muted">
            Prefer not to upload a photo?{' '}
            <button type="button" onClick={() => setManual(true)} className="underline underline-offset-4 hover:text-ember">Choose your body shape and undertone yourself</button>
          </p>
        )}
        {manual && !result && user && <ProfileReview userId={user.id} analysis={null} />}

        {/* RESULTS · Split Reveal + Animated Progress */}
        {result && phase === 'done' && (
          <div ref={resultsRef} className="mt-24 scroll-mt-24">
            <p className="eyebrow">Your estimate</p>
            <TextMaskReveal onView className="display mt-4 text-5xl md:text-7xl" lines={['The reading.']} />
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <SplitReveal className="border border-line">
                <article className="relative h-full overflow-hidden bg-gradient-to-br from-cocoa to-espresso p-7 md:p-10" aria-labelledby="body-h">
                  <div className="arch-shadow absolute inset-0 opacity-60" aria-hidden />
                  <div className="relative flex items-start justify-between gap-6">
                    <div>
                      <p className="eyebrow">Body shape</p>
                      <h2 id="body-h" className="display mt-4 text-5xl md:text-6xl">{SHAPE_LABEL[result.body.shape]}</h2>
                      <p className="mt-3 text-xs uppercase tracking-[0.16em] text-ember">{confidenceLabel(result.body.confidence)}</p>
                    </div>
                    {result.body.confidence > 0 && <ProgressRing value={result.body.confidence} label="Confidence" size={108} />}
                  </div>
                  <p className="relative mt-6 leading-relaxed text-ivory/85">{SHAPE_NOTE[result.body.shape]}</p>
                  <ul className="relative mt-5 space-y-2 text-sm text-ivory-muted">
                    {result.body.reasons.map((r) => <li key={r} className="flex gap-2"><Info className="mt-0.5 size-3.5 shrink-0 text-caramel" aria-hidden />{r}</li>)}
                  </ul>
                </article>
              </SplitReveal>
              <SplitReveal className="border border-line" delay={0.2}>
                <article className="relative h-full overflow-hidden bg-gradient-to-bl from-burnt/50 to-espresso p-7 md:p-10" aria-labelledby="colour-h">
                  <div className="relative flex items-start justify-between gap-6">
                    <div>
                      <p className="eyebrow">Undertone</p>
                      <h2 id="colour-h" className="display mt-4 text-5xl md:text-6xl">{UNDERTONE_LABEL[result.colour.undertone]}</h2>
                      <p className="mt-3 text-xs uppercase tracking-[0.16em] text-ember">{confidenceLabel(result.colour.confidence)}</p>
                    </div>
                    {result.colour.confidence > 0 && <ProgressRing value={result.colour.confidence} label="Confidence" size={108} />}
                  </div>
                  {result.colour.palette.length > 0 && (
                    <motion.ul initial="h" whileInView="s" viewport={{ once: true }} className="mt-8 grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-8" aria-label="Suggested colours">
                      {result.colour.palette.map((c, i) => (
                        <motion.li key={c.hex} className="text-center" variants={{ h: { opacity: 0, y: 20, scale: 0.8 }, s: { opacity: 1, y: 0, scale: 1 } }} transition={{ delay: 0.9 + i * 0.07, duration: 0.6 }}>
                          <span className="mx-auto block size-11 rounded-full border border-ivory/20 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)]" style={{ background: c.hex }} aria-hidden />
                          <span className="mt-2 block text-[0.62rem] leading-tight text-ivory/80">{c.name}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}
                  <ul className="mt-6 space-y-2 text-sm text-ivory-muted">
                    {result.colour.reasons.map((r) => <li key={r} className="flex gap-2"><Info className="mt-0.5 size-3.5 shrink-0 text-caramel" aria-hidden />{r}</li>)}
                  </ul>
                </article>
              </SplitReveal>
            </div>
            <p className="mt-4 text-xs text-ivory-muted">The confidence score is the analyser's own estimate of how clearly it could read your photo, not a measure of you.</p>
            {result.quality.some((q) => q.issues.length) && (
              <p className="mt-3 text-sm text-ivory-muted">Photo notes: {result.quality.flatMap((q) => q.issues).join(' ')}</p>
            )}
            <p className="mt-3 text-sm text-ivory-muted">{result.disclaimer}</p>

            {user && <ProfileReview key={JSON.stringify(result)} userId={user.id} analysis={result} />}
          </div>
        )}
      </section>
    </>
  )
}
