import type { Outfit, Product } from '@/lib/api'

const SLOT_CATEGORY: Record<string, string> = { shoes: 'footwear', accessory: 'accessories' }
const CATALOGUE: Record<string, string> = { skirts: 'bottoms' }

/**
 * Which real FitCheck Pick (Meesho) stands in for which outfit piece. The backend says so with
 * piece_index; looks saved before that existed are matched here by category.
 */
export function assignPicks(outfit: Outfit): { byPiece: Map<number, Product>; extras: Product[] } {
  const byPiece = new Map<number, Product>()
  const extras: Product[] = []
  const pending: Product[] = []
  for (const x of outfit.products ?? []) {
    if (x.piece_index != null && x.piece_index < outfit.pieces.length && !byPiece.has(x.piece_index)) byPiece.set(x.piece_index, x)
    else if (x.piece_index === undefined) pending.push(x)
    else extras.push(x)
  }
  for (const x of pending) {
    const i = outfit.pieces.findIndex((p, k) => {
      if (byPiece.has(k)) return false
      const raw = p.category ?? SLOT_CATEGORY[p.slot]
      const cat = raw ? CATALOGUE[raw] ?? raw : undefined
      return cat === x.category || (outfit.occasion === 'traditional' && x.category === 'ethnic' && ['tops', 'bottoms', 'dresses'].includes(cat ?? ''))
    })
    if (i >= 0) byPiece.set(i, x)
    else extras.push(x)
  }
  return { byPiece, extras }
}
