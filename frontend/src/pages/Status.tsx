import { CheckCircle2, CircleAlert, CircleDashed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { getHealth, type Health } from '@/lib/api'
import { env, supabaseConfigured } from '@/lib/env'

type State = { kind: 'loading' } | { kind: 'ok'; data: Health } | { kind: 'error'; message: string }

function Row({ ok, label, detail }: { ok: boolean | null; label: string; detail: string }) {
  const Icon = ok === null ? CircleDashed : ok ? CheckCircle2 : CircleAlert
  return (
    <li className="flex items-start gap-4 border-b border-line py-4">
      <Icon className={ok ? 'mt-0.5 size-5 text-success' : ok === null ? 'mt-0.5 size-5 text-ivory-muted' : 'mt-0.5 size-5 text-danger'} aria-hidden />
      <div>
        <p className="font-medium">
          {label}: <span className="text-ivory-muted">{ok === null ? 'checking' : ok ? 'yes' : 'no'}</span>
        </p>
        <p className="text-sm text-ivory-muted">{detail}</p>
      </div>
    </li>
  )
}

/** Developer page that proves the frontend can reach the backend. */
export function Status() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    getHealth(ctrl.signal)
      .then((data) => setState({ kind: 'ok', data }))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setState({ kind: 'error', message: e.message })
      })
    return () => ctrl.abort()
  }, [tick])

  const h = state.kind === 'ok' ? state.data : null
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-10 md:px-10 md:pt-16">
      <p className="eyebrow">Developers</p>
      <h1 className="display mt-4 text-5xl md:text-6xl">System status</h1>
      <ul className="mt-10" aria-live="polite">
        <Row
          ok={state.kind === 'loading' ? null : state.kind === 'ok'}
          label="Backend reachable"
          detail={
            state.kind === 'error'
              ? `Could not reach ${env.apiBaseUrl}/health (${state.message}). Is the backend running?`
              : `${env.apiBaseUrl}${h ? ` · ${h.service} v${h.version} · ${h.environment}` : ''}`
          }
        />
        <Row ok={supabaseConfigured} label="Supabase keys set in frontend" detail="VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (set up in Module 2)." />
        <Row ok={h ? h.supabase_configured : null} label="Supabase keys set in backend" detail="SUPABASE_URL and the server key (set up in Module 2)." />
        <Row ok={h ? h.vision_available : null} label="Photo analysis libraries installed" detail="MediaPipe, OpenCV and Pillow in the backend (pip install -r requirements.txt)." />
        <Row ok={h ? h.gemini_configured : null} label="Gemini key set in backend" detail="Optional. Without it, the rules engine still gives recommendations." />
      </ul>
      <Button variant="outline" className="mt-8" onClick={() => { setState({ kind: 'loading' }); setTick((t) => t + 1) }}>
        Check again
      </Button>
    </section>
  )
}
