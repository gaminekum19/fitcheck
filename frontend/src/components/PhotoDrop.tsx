import { ImagePlus, RefreshCw, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type DragEvent } from 'react'
import { cn } from '@/lib/cn'
import { ScanLine } from '@/components/motion/ScanLine'

export const MAX_BYTES = 8 * 1024 * 1024
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const EXT = /\.(jpe?g|png|webp|heic|heif)$/i

export function checkFile(f: File): string | null {
  if (!ACCEPT.includes(f.type) && !EXT.test(f.name)) return 'Please choose a JPG, PNG, WebP or HEIC photo.'
  if (f.size > MAX_BYTES) return 'This photo is larger than 8 MB. Please choose a smaller one.'
  return null
}

type Props = {
  title: string
  purpose: string
  tips: string[]
  file: File | null
  onChange: (f: File | null) => void
  disabled?: boolean
  scanning?: boolean
  index?: string
}

/** Drag-and-drop or file-picker photo slot with preview, replace and remove. */
export function PhotoDrop({ title, purpose, tips, file, onChange, disabled, scanning = false, index }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(f: File | undefined) {
    if (!f) return
    const err = checkFile(f)
    setError(err)
    if (!err) onChange(f)
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    if (!disabled) pick(e.dataTransfer.files[0])
  }

  const isHeic = file && /heic|heif/i.test(file.type + file.name)

  return (
    <div className="flex flex-col">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id={`${id}-t`} className="display text-3xl">
          {index && <span className="mr-3 text-lg italic text-ember">{index}</span>}
          {title}
        </h3>
        <span className="eyebrow">{purpose}</span>
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          'relative mt-4 grid aspect-[4/5] max-h-[520px] w-full place-items-center overflow-hidden border transition-all duration-500',
          over ? 'scale-[1.01] border-ember bg-ember/10 shadow-[0_0_60px_-10px_rgba(232,90,24,0.6)]' : 'border-ivory/20 bg-gradient-to-b from-cocoa/50 to-espresso',
          file && 'border-line bg-espresso',
        )}
      >
        {file ? (
          preview && !isHeic ? (
            <img src={preview} alt={`Your ${title.toLowerCase()} preview`} className={cn('absolute inset-0 size-full object-contain transition-[filter] duration-700', scanning && 'brightness-75 sepia-[.35]')} />
          ) : (
            <p className="px-6 text-center text-sm text-ivory-muted">{file.name}<br />(preview not available for HEIC)</p>
          )
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => input.current?.click()}
            aria-describedby={`${id}-tips`}
            className="group flex size-full flex-col items-center justify-center gap-4 p-6 text-center text-ivory/80 hover:text-ivory disabled:opacity-50"
          >
            <span className="grid size-16 place-items-center rounded-full border border-ivory/25 transition group-hover:border-ember">
              <ImagePlus className="size-6 stroke-1" aria-hidden />
            </span>
            <span className="text-sm">
              <span className="hidden md:inline">Drag a photo here or </span>
              <span className="underline underline-offset-4">choose a file</span>
            </span>
            <span className="text-xs text-ivory-muted">JPG, PNG, WebP or HEIC · up to 8 MB</span>
          </button>
        )}
        <ScanLine active={scanning} />
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        className="sr-only"
        tabIndex={-1}
        aria-labelledby={`${id}-t`}
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {file && (
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="inline-flex items-center gap-2 px-2 py-1 text-xs uppercase tracking-[0.14em] text-ivory/85 hover:text-ember disabled:opacity-50">
            <RefreshCw className="size-3.5" aria-hidden /> Replace
          </button>
          <button type="button" disabled={disabled} onClick={() => { onChange(null); setError(null) }} className="inline-flex items-center gap-2 px-2 py-1 text-xs uppercase tracking-[0.14em] text-ivory/85 hover:text-danger disabled:opacity-50">
            <X className="size-3.5" aria-hidden /> Remove
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <ul id={`${id}-tips`} className="mt-3 space-y-1 text-xs text-ivory-muted">
        {tips.map((t) => <li key={t}>• {t}</li>)}
      </ul>
    </div>
  )
}
