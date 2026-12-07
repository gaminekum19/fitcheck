import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { FabricFlow } from '@/components/motion/FabricFlow'
import { MEDIA } from '@/lib/media'

type Mode = 'signin' | 'signup'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Login() {
  const { user, configured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/profile'

  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  function validate() {
    const e: Record<string, string> = {}
    if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address.'
    if (password.length < 8) e.password = 'Use at least 8 characters.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault()
    setFormError(null)
    setNotice(null)
    if (!supabase || !validate()) return
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        navigate(from, { replace: true })
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/login` },
        })
        if (error) throw error
        if (data.session) navigate(from, { replace: true })
        else {
          setNotice(`We sent a confirmation link to ${email.trim()}. Open it, then sign in here.`)
          setMode('signin')
          setPassword('')
        }
      }
    } catch (err) {
      setFormError(friendly((err as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="relative -mt-20 overflow-hidden md:-mt-24">
      <FabricFlow className="opacity-40" sheen={false} />
      <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/85 to-espresso/60" aria-hidden />
      <img src={MEDIA.crimsonGown.src} alt="" aria-hidden className="absolute inset-y-0 right-0 hidden h-full w-[38%] object-cover opacity-50 [mask-image:linear-gradient(to_right,transparent,black_40%)] lg:block" />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-24 pt-32 md:grid-cols-2 md:px-10 md:pt-40">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="display mt-4 text-5xl md:text-7xl">
          {mode === 'signin' ? (
            <>
              Welcome <em className="text-ember">back.</em>
            </>
          ) : (
            <>
              Make it <em className="text-ember">yours.</em>
            </>
          )}
        </h1>
        <ul className="mt-10 space-y-4 text-ivory/85">
          {['Keep your fashion profile and corrections', 'Save looks and products you love', 'See your previous analyses and recommendations'].map((t, i) => (
            <li key={t} className="flex items-baseline gap-4"><span className="font-display text-xl italic text-ember">0{i + 1}</span>{t}</li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ivory-muted">
          You can delete your account and data at any time. <Link to="/privacy" className="underline underline-offset-4 hover:text-ember">Privacy</Link>
        </p>
      </div>

      <div className="border border-line bg-espresso/70 p-6 shadow-[0_40px_120px_-40px_rgba(232,90,24,0.45)] backdrop-blur-xl md:p-10">
        <div role="tablist" aria-label="Sign in or create account" className="mb-8 grid grid-cols-2 border-b border-line">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m)
                setErrors({})
                setFormError(null)
              }}
              className={cn(
                '-mb-px border-b-2 pb-3 text-xs font-semibold uppercase tracking-[0.16em] transition-colors',
                mode === m ? 'border-ember text-ivory' : 'border-transparent text-ivory/60 hover:text-ivory',
              )}
            >
              {m === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        {!configured ? (
          <p role="alert" className="flex gap-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Sign-in is not set up yet: add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env.local and
            restart the dev server.
          </p>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            {notice && (
              <p role="status" className="flex gap-3 border border-success/40 bg-success/10 p-3 text-sm text-ivory">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {notice}
              </p>
            )}
            {mode === 'signup' && (
              <Field label="Name (optional)" autoComplete="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            )}
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              error={errors.email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Field
              label="Password"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              value={password}
              error={errors.password}
              hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
              onChange={(e) => setPassword(e.target.value)}
            />
            {formError && (
              <p role="alert" className="flex gap-3 text-sm text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {formError}
              </p>
            )}
            <Button type="submit" loading={busy} className="w-full">
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>
        )}
      </div>
      </div>
    </section>
  )
}

function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'That email and password do not match. Please try again.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first. Check your inbox for the link.'
  if (/already registered/i.test(msg)) return 'An account with this email already exists. Try signing in.'
  if (/rate limit/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.'
  return msg
}
