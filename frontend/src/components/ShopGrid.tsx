import { useEffect, useState } from 'react'
import { listProducts, type CatalogueItem } from '@/lib/api'
import { cn } from '@/lib/cn'

const CATS = [
  ['', 'All'], ['tops', 'Tops'], ['bottoms', 'Bottoms'], ['dresses', 'Dresses'], ['coords', 'Co-ords'], ['skirts', 'Skirts'],
  ['ethnic', 'Ethnic'], ['winterwear', 'Winterwear'], ['footwear', 'Footwear'], ['accessories', 'Accessories'],
] as const

/** Discover: every FitCheck Pick in the catalogue, filterable, cheapest first. */
export function ShopGrid() {
  const [category, setCategory] = useState('')
  const [gender, setGender] = useState('')
  const [sort, setSort] = useState('price_asc')
  const [items, setItems] = useState<CatalogueItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    listProducts({ category, gender, sort })
      .then((r) => live && (setItems(r), setError(null)))
      .catch((e: Error) => live && setError(e.message === 'Failed to fetch' ? 'Could not reach the FitCheck server.' : e.message))
    return () => { live = false }
  }, [category, gender, sort])

  const chip = (on: boolean) => cn('rounded-full border px-3.5 py-1.5 text-xs transition', on ? 'border-ember bg-ember text-espresso' : 'border-ivory/25 hover:border-ember hover:text-ember')
  return (
    <div className="mt-10">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        {CATS.map(([id, label]) => <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={chip(category === id)}>{label}</button>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2 text-ivory-muted">For
          <select value={gender} onChange={(e) => setGender(e.target.value)} className="border border-line bg-espresso px-2 py-1 text-ivory">
            <option value="">Everyone</option><option value="women">Women</option><option value="men">Men</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-ivory-muted">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="border border-line bg-espresso px-2 py-1 text-ivory">
            <option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select>
        </label>
        {items && <span className="text-ivory-muted">{items.length} products</span>}
      </div>
      {error && <p role="alert" className="mt-6 text-sm text-danger">{error}</p>}
      {items && items.length === 0 && <p className="mt-6 text-sm text-ivory-muted">No products in this category yet.</p>}
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {items?.map((x) => (
          <li key={x.id}>
            <a href={x.link} target="_blank" rel="sponsored noopener noreferrer" className="group block" aria-label={`${x.name}, ₹${x.price_inr ?? ''} on ${x.platform}, affiliate link, opens in a new tab`}>
              <span className="relative block aspect-[3/4] overflow-hidden border border-line bg-cocoa">
                <span className="absolute left-2 top-2 z-10 rounded-full bg-ember px-2 py-0.5 text-[0.55rem] font-medium uppercase tracking-[0.12em] text-espresso">FitCheck Pick</span>
                {x.image_url && <img src={x.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} className="size-full object-cover transition duration-500 group-hover:scale-105" />}
              </span>
              <span className="mt-2 line-clamp-2 block text-sm leading-snug group-hover:text-ember">{x.name}</span>
              <span className="mt-1 flex items-baseline gap-2"><span className="font-display text-lg">{x.price_inr != null ? `₹${x.price_inr}` : 'See price'}</span><span className="text-[0.6rem] uppercase tracking-[0.14em] text-ivory-muted">{x.platform}</span></span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs text-ivory-muted">Real Meesho products with direct affiliate links. FitCheck may earn a commission; your price is unchanged. Prices are as listed when added and may have changed. Comparing the same product across Flipkart, Amazon and Myntra needs their affiliate data feeds and isn't switched on yet.</p>
    </div>
  )
}
