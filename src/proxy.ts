import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs only on account, ordering and admin routes:
 *  1. Refreshes the Supabase session cookie when Supabase is configured.
 *  2. Marks private pages as non-indexable.
 * Authorisation is NOT decided here — every page and action re-checks on the
 * server. Marketing pages never pass through this proxy.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey && process.env.DATA_BACKEND !== "local") {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    await supabase.auth.getUser();
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/order/:path*", "/order", "/account/:path*", "/auth/:path*", "/sign-in", "/sign-up"],
};
