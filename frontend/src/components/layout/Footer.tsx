import { Link } from 'react-router-dom'
import { Wordmark } from './Wordmark'

export function Footer() {
  return (
    <footer className="border-t border-line pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div className="space-y-3">
          <Wordmark className="text-2xl md:text-3xl" />
          <p className="max-w-sm text-sm text-ivory-muted">
            Your AI fashion stylist and smart shopping assistant. Suggestions, not rules.
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="eyebrow">Trust</p>
          <ul className="space-y-2 text-ivory/85">
            <li><Link className="hover:text-ember" to="/privacy">Photo privacy</Link></li>
            <li><Link className="hover:text-ember" to="/affiliate-disclosure">Affiliate disclosure</Link></li>
          </ul>
        </div>
        <div className="space-y-3 text-sm">
          <p className="eyebrow">Developers</p>
          <ul className="space-y-2 text-ivory/85">
            <li><Link className="hover:text-ember" to="/status">System status</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line px-5 py-5 text-center text-xs text-ivory-muted md:px-10">
        FitCheck may earn a commission if you purchase through certain links. This does not affect the price you pay.
      </p>
    </footer>
  )
}
