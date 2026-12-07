import { Heart, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'
import { NAV } from './nav'
import { Wordmark } from './Wordmark'

export function Header() {
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const initial = (user?.user_metadata?.display_name || user?.email || '?').charAt(0).toUpperCase()
  return (
    <header className={cn('sticky top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-500', scrolled ? 'border-b border-line bg-espresso/75 backdrop-blur-xl' : 'border-b border-transparent')}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:h-24 md:px-10">
        <Wordmark />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-10">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={'end' in item ? item.end : false}
                  className={({ isActive }) =>
                    cn(
                      'relative py-2 text-[0.72rem] font-medium uppercase tracking-[0.22em] transition-colors',
                      'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:bg-ember after:transition-transform after:duration-300',
                      isActive ? 'text-ivory after:scale-x-100' : 'text-ivory/70 hover:text-ivory after:scale-x-0 hover:after:scale-x-100',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/profile#saved"
            aria-label="Saved looks and products"
            className="grid size-11 place-items-center rounded-full text-ivory/85 transition-colors hover:text-ember"
          >
            <Heart className="size-5" strokeWidth={1.5} />
          </Link>
          <Link
            to={user ? '/profile' : '/login'}
            aria-label={user ? `Your account (${user.email})` : 'Sign in'}
            className="grid size-11 place-items-center rounded-full border border-ivory/40 text-ivory/90 transition-colors hover:border-ember hover:text-ember"
          >
            {user ? <span className="font-display text-lg">{initial}</span> : <UserRound className="size-5" strokeWidth={1.5} />}
          </Link>
        </div>
      </div>
    </header>
  )
}
