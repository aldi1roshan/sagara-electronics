import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Landing point of password reset emails. Accepts the token_hash and the PKCE code link formats. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  // Only same-site paths, to prevent an open redirect.
  const match = /^\/(id|en)\/reset-password$/.exec(params.get("next") ?? "");
  const next = match ? match[0] : "/id/reset-password";
  const locale = match ? match[1] : "id";
  const supabase = await createSessionClient();
  const tokenHash = params.get("token_hash"), code = params.get("code");
  const { error } = tokenHash && params.get("type") === "recovery"
    ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash })
    : code ? await supabase.auth.exchangeCodeForSession(code) : { error: new Error("Missing token") };
  // Relative, so the visitor stays on the host that just received the session cookies.
  return new NextResponse(null, { status: 303, headers: { Location: error ? `/${locale}/forgot-password?expired=1` : next } });
}
