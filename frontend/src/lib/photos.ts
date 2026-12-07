import { useEffect, useState } from 'react'
import { env } from '@/lib/env'

/** A realistic stock photo for a demo product, found by the backend (Unsplash or Pexels). */
export type StockPhoto = {
  src: string; alt: string; photographer: string; photographer_url: string; url: string
  source?: string; source_url?: string
}

type Entry = StockPhoto | null
const STORE = 'fitcheck-photos-v1'
const WEEK = 7 * 24 * 3600 * 1000

/** Found photos are kept in the browser for a week, so repeat visits don't use up the free photo quota. */
function loadStored(): Map<string, Entry> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, { p: StockPhoto; t: number }>
    return new Map(Object.entries(raw).filter(([, v]) => Date.now() - v.t < WEEK).map(([k, v]) => [k, v.p]))
  } catch { return new Map() }
}
function store(query: string, p: StockPhoto) {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, { p: StockPhoto; t: number }>
    raw[query] = { p, t: Date.now() }
    localStorage.setItem(STORE, JSON.stringify(raw))
  } catch { /* storage full or blocked: fine, just not remembered */ }
}
const cache = loadStored()
const waiting = new Map<string, ((p: Entry) => void)[]>()
let queue: { query: string; color?: string }[] = []
let timer: number | undefined

async function flush() {
  timer = undefined
  const batch = queue.splice(0, 16)
  if (queue.length) timer = window.setTimeout(flush, 0)
  let photos: Record<string, Entry> = {}
  try {
    const res = await fetch(`${env.apiBaseUrl}/api/photos`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: batch.map((b) => ({ key: b.query, query: b.query, color: b.color })) }),
    })
    if (res.ok) photos = (await res.json()).photos ?? {}
  } catch { /* offline or server asleep: the card shows its text tile */ }
  for (const b of batch) {
    const p = photos[b.query] ?? null
    // Only remember real answers, so a rate-limited miss is retried on the next visit.
    if (b.query in photos) cache.set(b.query, p)
    if (p) store(b.query, p)
    for (const cb of waiting.get(b.query) ?? []) cb(p)
    waiting.delete(b.query)
  }
}

function request(query: string, color: string | undefined, cb: (p: Entry) => void) {
  if (cache.has(query)) return cb(cache.get(query)!)
  const list = waiting.get(query)
  if (list) return void list.push(cb)
  waiting.set(query, [cb])
  queue.push({ query, color: color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : undefined })
  if (timer === undefined) timer = window.setTimeout(flush, 30)
}

/** undefined while loading, null when there is no photo. */
export function useStockPhoto(query: string, color?: string): Entry | undefined {
  const [photo, setPhoto] = useState<Entry | undefined>(() => (cache.has(query) ? cache.get(query) : undefined))
  useEffect(() => {
    let live = true
    setPhoto(cache.has(query) ? cache.get(query) : undefined)
    request(query, color, (p) => live && setPhoto(p))
    return () => { live = false }
  }, [query, color])
  return photo
}
