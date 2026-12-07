/**
 * "Find it" search links for an outfit piece on Indian shopping sites.
 * These open the site's own search results. They are NOT verified products or prices,
 * and the UI labels them that way. Verified listings come only from the catalogue.
 */
export type SearchLink = { platform: string; url: string }

export function searchQuery(item: string, colour: string) {
  return `${colour ? colour + ' ' : ''}${item}`.replace(/\(.*?\)/g, '').replace(/\s+or\s+.*$/i, '').replace(/\s+/g, ' ').trim()
}

export function searchLinks(item: string, colour: string, budget?: { min?: number | null; max?: number | null }): SearchLink[] {
  const q = searchQuery(item, colour)
  const enc = encodeURIComponent(q)
  let amazon = `https://www.amazon.in/s?k=${enc}`
  if (budget?.min || budget?.max) amazon += `&rh=p_36%3A${(budget.min ?? 0) * 100}-${budget.max ? budget.max * 100 : ''}`
  return [
    { platform: 'Myntra', url: `https://www.myntra.com/${q.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}?rawQuery=${enc}` },
    { platform: 'Meesho', url: `https://www.meesho.com/search?q=${enc}` },
    { platform: 'Amazon', url: amazon },
    { platform: 'Flipkart', url: `https://www.flipkart.com/search?q=${enc}` },
  ]
}
