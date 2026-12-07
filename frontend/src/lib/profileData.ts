/**
 * Reads and writes the signed-in user's fashion profile directly in Supabase.
 * Row Level Security guarantees each user can only touch their own rows.
 */
import type { BodyEstimate, ColourEstimate } from './api'
import { supabase } from './supabase'

export type SavedBody = { id: string; body_shape_estimate: string; confidence: number | null; user_corrected: boolean; created_at: string }
export type SavedColour = { id: string; undertone_estimate: string; palette: { name: string; hex: string }[]; confidence: number | null; user_corrected: boolean; created_at: string }
export type Preferences = {
  preferred_styles: string[]
  colours: string[]
  sizes: { top?: string; bottom?: string }
  budget_min_inr: number | null
  budget_max_inr: number | null
  coverage: string | null
  dislikes: string[]
}

function db() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export async function latestProfile(userId: string) {
  const [b, c] = await Promise.all([
    db().from('body_analyses').select('id, body_shape_estimate, confidence, user_corrected, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
    db().from('color_analyses').select('id, undertone_estimate, palette, confidence, user_corrected, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
  ])
  return { body: (check(b) as SavedBody[])[0] ?? null, colour: (check(c) as SavedColour[])[0] ?? null }
}

export async function saveProfile(
  userId: string,
  body: { shape: string; estimate: BodyEstimate | null },
  colour: { undertone: string; palette: { name: string; hex: string }[]; estimate: ColourEstimate | null },
) {
  const bodyCorrected = !body.estimate || body.estimate.shape !== body.shape
  const colourCorrected = !colour.estimate || colour.estimate.undertone !== colour.undertone
  const [b, c] = await Promise.all([
    db().from('body_analyses').insert({
      user_id: userId,
      body_shape_estimate: body.shape,
      confidence: bodyCorrected ? null : body.estimate?.confidence ?? null,
      quality: { reasons: body.estimate?.reasons ?? [], detected: body.estimate?.shape ?? null },
      proportions: bodyCorrected ? null : body.estimate?.proportions ?? null,
      user_corrected: bodyCorrected,
    }).select('id').single(),
    db().from('color_analyses').insert({
      user_id: userId,
      undertone_estimate: colour.undertone,
      palette: colour.palette,
      confidence: colourCorrected ? null : colour.estimate?.confidence ?? null,
      quality: { reasons: colour.estimate?.reasons ?? [], detected: colour.estimate?.undertone ?? null },
      user_corrected: colourCorrected,
    }).select('id').single(),
  ])
  return { bodyId: (check(b) as { id: string }).id, colourId: (check(c) as { id: string }).id }
}

export async function getPreferences(userId: string): Promise<Preferences | null> {
  const r = await db().from('fashion_preferences').select('preferred_styles, colours, sizes, budget_min_inr, budget_max_inr, coverage, dislikes').eq('user_id', userId).maybeSingle()
  return check(r) as Preferences | null
}

export async function savePreferences(userId: string, p: Preferences) {
  check(await db().from('fashion_preferences').upsert({ user_id: userId, ...p }, { onConflict: 'user_id' }))
}
