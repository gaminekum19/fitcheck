import { AlertCircle, LogOut, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { getProfile, type Profile as P } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { MyData } from '@/components/MyData'
import { CircularReveal } from '@/components/motion/CircularReveal'
import { TextMaskReveal } from '@/components/motion/TextMaskReveal'
import { MEDIA } from '@/lib/media'

export function Profile() {
  const { user, session, signOut } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<P | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!session) return
    getProfile(session.access_token)
      .then(setProfile)
      .catch((e: Error) => setError(e.message))
  }, [session])

  const name = profile?.display_name || user?.user_metadata?.display_name || ''
  const initial = (name || user?.email || '?').charAt(0).toUpperCase()
  return (
    <>
      {/* HERO · Circular Reveal */}
      <CircularReveal at="72% 45%" className="relative -mt-20 overflow-hidden md:-mt-24">
        <section className="relative" aria-labelledby="profile-title">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_45%,rgba(232,90,24,0.45),rgba(143,33,13,0.35)_30%,transparent_65%)]" aria-hidden />
          <div className="arch-shadow absolute inset-0 opacity-70" aria-hidden />
          <div className="relative mx-auto grid min-h-[70dvh] max-w-6xl items-center gap-10 px-5 pb-16 pt-32 md:grid-cols-[1.2fr_0.8fr] md:px-10 md:pt-36">
            <div>
              <p className="eyebrow flex items-center gap-4"><span className="h-px w-14 bg-caramel" aria-hidden /> Profile</p>
              <TextMaskReveal as="h1" id="profile-title" delay={0.6} className="display mt-6 text-[clamp(3.2rem,7vw,7rem)]" lines={['Hello,', <em key="n" className="text-ember">{name || 'you.'}</em>]} />
              <p className="mt-6 text-ivory/75">{user?.email}</p>
            </div>
            <div className="relative mx-auto aspect-square w-64 md:w-80">
              <div className="absolute inset-0 overflow-hidden rounded-full border border-caramel/50">
                <img src={MEDIA.arches.src} alt="" aria-hidden className="size-full object-cover opacity-60" />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/40 to-burnt/30" />
              </div>
              <span className="absolute inset-0 grid place-items-center font-display text-[7rem] italic text-ivory md:text-[9rem]" aria-hidden>{initial}</span>
              <span className="absolute -inset-3 rounded-full border border-ember/40" aria-hidden />
            </div>
          </div>
        </section>
      </CircularReveal>

      <section className="mx-auto max-w-6xl px-5 pb-28 md:px-10">
        <dl className="divide-y divide-line border-y border-line">
          <div className="flex justify-between gap-4 py-5">
            <dt className="eyebrow self-center">Email</dt>
            <dd>{user?.email}</dd>
          </div>
          <div className="flex justify-between gap-4 py-5">
            <dt className="eyebrow self-center">Verified by backend</dt>
            <dd aria-live="polite">
              {error ? (
                <span className="inline-flex items-center gap-2 text-danger"><AlertCircle className="size-4" aria-hidden /> {error}</span>
              ) : profile ? (
                <span className="inline-flex items-center gap-2 text-success"><ShieldCheck className="size-4" aria-hidden /> Yes{profile.is_admin ? ' · Admin' : ''}</span>
              ) : (
                'Checking…'
              )}
            </dd>
          </div>
        </dl>

        <Button variant="outline" className="mt-8" onClick={async () => { await signOut(); navigate('/', { replace: true }) }}>
          <LogOut className="size-4" aria-hidden /> Sign out
        </Button>

        <MyData />
      </section>
    </>
  )
}
