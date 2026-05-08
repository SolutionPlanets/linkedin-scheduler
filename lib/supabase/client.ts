"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for browser/client components. RLS applies. */
export function getSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
