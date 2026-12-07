import { env } from './env'

export type Health = {
  status: 'ok'
  service: string
  version: string
  environment: string
  gemini_configured: boolean
  supabase_configured: boolean
  vision_available: boolean
}

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch(`${env.apiBaseUrl}/health`, { signal })
  if (!res.ok) throw new Error(`Backend answered ${res.status}`)
  return res.json()
}

export type Profile = { user_id: string; email: string | null; display_name: string | null; is_admin: boolean }

export async function getProfile(accessToken: string): Promise<Profile> {
  const res = await fetch(`${env.apiBaseUrl}/api/profile`, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.detail ?? `Backend answered ${res.status}`)
  }
  return res.json()
}

export type BodyEstimate = {
  shape: 'pear' | 'rectangle' | 'hourglass' | 'inverted_triangle' | 'apple' | 'uncertain'
  confidence: number
  reasons: string[]
  proportions?: Record<string, number> | null
}
export type ColourEstimate = {
  undertone: 'warm' | 'neutral' | 'cool' | 'uncertain'
  confidence: number
  palette: { name: string; hex: string }[]
  reasons: string[]
}
export type Analysis = {
  body: BodyEstimate
  colour: ColourEstimate
  quality: { role: 'full_body' | 'selfie'; issues: string[] }[]
  disclaimer: string
}

export async function analysePhotos(accessToken: string, files: { fullBody?: File; selfie?: File }, signal?: AbortSignal): Promise<Analysis> {
  const form = new FormData()
  if (files.fullBody) form.append('full_body', files.fullBody)
  if (files.selfie) form.append('selfie', files.selfie)
  const res = await fetch(`${env.apiBaseUrl}/api/analysis/photo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
    signal,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : `The analysis failed (${res.status}). Please try again.`
    throw new Error(detail)
  }
  return res.json()
}

export type OutfitPiece = { slot: string; item: string; colour: string; category: string | null }
export type Product = { id: string; /** Which outfit piece this real product stands in for. */ piece_index?: number | null; name: string; link: string; image_url: string | null; price_inr: number | null; category: string; colour: string; affiliate: boolean; why: string[] }
export type Outfit = { name: string; occasion: string; pieces: OutfitPiece[]; why: string[]; tip: string; products?: Product[] }
export type Recommendations = {
  id: string | null
  occasion: string
  outfits: Outfit[]
  notes: string[]
  source: string
  profile_used: { body_shape: string; undertone: string }
}

export async function getRecommendations(accessToken: string, occasion: string, customOccasion: string | null, seed = 0): Promise<Recommendations> {
  const res = await fetch(`${env.apiBaseUrl}/api/recommendations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ occasion, custom_occasion: customOccasion, seed }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Could not get outfit ideas (${res.status}).`)
  }
  return res.json()
}

// ---- Module 8: my data ----
async function meCall<T>(accessToken: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${env.apiBaseUrl}/api/me${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Request failed (${res.status}).`)
  }
  return (res.status === 204 ? null : await res.json()) as T
}

export type SavedLook = { id: string; recommendation_id: string; outfit_index: number; occasion: string; saved_at: string; outfit: Outfit }
export type HistoryItem = { id: string; occasion: string; created_at: string; outfits: Outfit[] }
export type Summary = {
  body_shape: string | null
  undertone: string | null
  palette: { name: string; hex: string }[]
  last_analysis_at: string | null
  preferences: { colours?: string[]; budget_min_inr?: number | null; budget_max_inr?: number | null; coverage?: string | null; dislikes?: string[] }
  looks_generated: number
  looks_saved: number
}

export const listSaved = (t: string) => meCall<SavedLook[]>(t, '/saved')
export const saveLook = (t: string, recommendationId: string, outfitIndex: number) =>
  meCall<{ id: string }>(t, '/saved', { method: 'POST', body: JSON.stringify({ recommendation_id: recommendationId, outfit_index: outfitIndex }) })
export const unsaveLook = (t: string, id: string) => meCall<null>(t, `/saved/${id}`, { method: 'DELETE' })
export const listHistory = (t: string) => meCall<HistoryItem[]>(t, '/history')
export const deleteHistoryItem = (t: string, id: string) => meCall<null>(t, `/history/${id}`, { method: 'DELETE' })
export const getSummary = (t: string) => meCall<Summary>(t, '/summary')
export const deleteMyData = (t: string) => meCall<{ deleted: boolean }>(t, '/data', { method: 'DELETE' })
export const deleteMyAccount = (t: string) => meCall<{ deleted: boolean }>(t, '/account', { method: 'DELETE' })

export type CatalogueItem = { id: string; name: string; link: string; image_url: string | null; price_inr: number | null; category: string; colour: string; gender: string; platform: string }
export async function listProducts(params: { category?: string; gender?: string; sort?: string } = {}): Promise<CatalogueItem[]> {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][])
  const res = await fetch(`${env.apiBaseUrl}/api/products?${q}`)
  if (!res.ok) throw new Error(`Could not load products (${res.status}).`)
  return res.json()
}
