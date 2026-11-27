// Server-side only (used by app/api routes).
import { createClient } from '@supabase/supabase-js'

/**
 * The signed-in StudyBuddy user behind this request, or null.
 * The browser sends its Supabase access token as `Authorization: Bearer <token>`;
 * we ask Supabase to verify it. Routes that spend Anthropic credits must call this
 * first so strangers can't use the server's API key.
 */
export async function getUserFromRequest(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
  const { data, error } = await supabase.auth.getUser(token)
  return error ? null : data.user
}
