import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. Bypasses RLS — server-only.
 * Never import from a Client Component or expose via NEXT_PUBLIC_.
 * Use sparingly: only when you must read/write across users (e.g. uploading
 * an image to Storage on behalf of a user during a Server Action where the
 * user is already authenticated).
 */
export function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
