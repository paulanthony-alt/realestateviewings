import { NextResponse, type NextRequest } from "next/server";
import { getBackend } from "@/lib/backend";
import { safeNext } from "@/lib/domain/schemas";

/** Completes Supabase email links (confirmation and password recovery). */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const backend = await getBackend();
  if (code && backend?.auth.exchangeCode) {
    const result = await backend.auth.exchangeCode(code);
    if (result.ok) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/sign-in?error=link", url.origin));
}
