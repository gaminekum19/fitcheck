import { AlertCircle, Check } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import type { Analysis } from '@/lib/api'
import { cn } from '@/lib/cn'
import { PALETTES, SHAPE_LABEL, SHAPES, UNDERTONE_LABEL, UNDERTONES } from '@/lib/fashion'
import { saveProfile } from '@/lib/profileData'

function Chips<T extends string>({ label, options, value, onChange, labels, detected }: {
  label: string
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  labels: Record<string, string>
  detected?: string
}) {
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-[0.16em]">{label}</legend>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={cn(
              'inline-flex items-center gap-2 rounded-sm border px-4 py-2.5 text-sm transition-colors',
              value === o ? 'border-ember bg-ember/15 text-ivory' : 'border-ivory/25 text-ivory/80 hover:border-ivory/60',
            )}
          >
            {value === o && <Check className="size-3.5 text-ember" aria-hidden />}
            {labels[o]}
            {detected === o && <span className="text-[0.65rem] uppercase tracking-wider text-ivory-muted">· detected</span>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Lets the user confirm or correct the estimate, then saves it to their profile. */
export function ProfileReview({ userId, analysis }: { userId: string; analysis: Analysis | null }) {
  const navigate = useNavigate()
  const [shape, setShape] = useState<string>(analysis?.body.shape ?? 'uncertain')
  const [undertone, setUndertone] = useState<string>(analysis?.colour.undertone ?? 'uncertain')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const shapeOptions = [...SHAPES, 'uncertain'] as const
  const toneOptions = [...UNDERTONES, 'uncertain'] as const
  const palette = PALETTES[undertone] ?? []

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await saveProfile(
        userId,
        { shape, estimate: analysis?.body ?? null },
        { undertone, palette, estimate: analysis?.colour ?? null },
      )
      navigate('/looks', { state: { saved: true } })
    } catch (e) {
      setError(`Could not save your profile: ${(e as Error).message}`)
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="review-h" className="mt-12 border border-line p-6 md:p-8">
      <p className="eyebrow">Step 2</p>
      <h2 id="review-h" className="display mt-3 text-4xl md:text-5xl">Does this feel <em className="text-ember">right?</em></h2>
      <p className="mt-3 max-w-2xl text-sm text-ivory-muted">
        You know yourself best. Keep the estimate or pick something else. Choosing "Not sure yet" is fine too; we will keep
        suggestions broad.
      </p>
      <div className="mt-8 space-y-8">
        <Chips label="Body shape" options={shapeOptions} value={shape as (typeof shapeOptions)[number]} onChange={setShape} labels={SHAPE_LABEL} detected={analysis?.body.shape} />
        <Chips label="Undertone" options={toneOptions} value={undertone as (typeof toneOptions)[number]} onChange={setUndertone} labels={UNDERTONE_LABEL} detected={analysis?.colour.undertone} />
        {palette.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Palette that will be saved">
            {palette.map((c) => (
              <li key={c.hex} title={c.name} className="size-8 rounded-sm border border-line" style={{ background: c.hex }}>
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-6 flex gap-3 text-sm text-danger"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{error}</p>
      )}
      <Button size="lg" className="mt-8" onClick={save} loading={busy}>
        Save to my profile & choose today's look
      </Button>
    </section>
  )
}
