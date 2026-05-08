import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 proxy (formerly middleware). Refreshes Supabase auth cookies
 * on every request so server-rendered pages see a valid session.
 *
 * IMPORTANT: Per Next 16 docs, do NOT do real auth checks here — Server
 * Functions can bypass proxy matchers. Auth gating lives in
 * `app/(app)/layout.tsx` and inside each Server Action.
 */
export async function proxy(request: NextRequest) {
  // Forward the pathname so layouts/pages can read it via headers().
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);

  let response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Touch the session so cookies are refreshed if needed.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  // Skip Next internals, static assets, image optimizer, and the favicon.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
