import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/Button'

export function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-24 text-center md:px-10">
      <p className="eyebrow">404</p>
      <h1 className="display mt-4 text-6xl">This page is <em className="text-ember">off the rack.</em></h1>
      <Link to="/" className={buttonVariants({ className: 'mt-10' })}>Go home</Link>
    </section>
  )
}
