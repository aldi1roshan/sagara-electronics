import { createServerClient, type CookieOptions } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { env, isSupabaseConfigured, sessionCookieOptions } from "@/lib/env";

const handleI18n = createMiddleware(routing);
const STAFF_PATH = /^\/(id|en)\/(admin|sales)(\/|$)/;
const SESSION_PATH = /^\/(id|en)\/(admin|sales|login|reset-password)(\/|$)/;

let cachedDefault: { locale: Locale; expires: number } | null = null;

/** Default locale from Website Settings, cached in memory for a minute. */
async function defaultLocale(): Promise<Locale> {
  if (!isSupabaseConfigured) return routing.defaultLocale;
  if (cachedDefault && cachedDefault.expires > Date.now()) return cachedDefault.locale;
  let locale: Locale = routing.defaultLocale;
  try {
    const response = await fetch(`${env.supabaseUrl}/rest/v1/website_settings?select=default_locale`, {
      headers: { apikey: env.supabaseKey }, signal: AbortSignal.timeout(1500), cache: "no-store",
    });
    const value = (await response.json())?.[0]?.default_locale;
    if (isLocale(value)) locale = value;
  } catch {
    // The site stays reachable when the database is not.
  }
  cachedDefault = { locale, expires: Date.now() + 60_000 };
  return locale;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isLocale(pathname.split("/")[1])) {
    const remembered = request.cookies.get("NEXT_LOCALE")?.value;
    const locale = isLocale(remembered) ? remembered : await defaultLocale();
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (!isSupabaseConfigured || !SESSION_PATH.test(pathname)) return handleI18n(request);

  // Refresh the session here because Server Components cannot write cookies. The
  // refreshed cookies go to both the page (request) and the browser (response).
  const pending: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        for (const item of items) request.cookies.set(item.name, item.value);
        pending.push(...items);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  // Convenience redirect only. Real authorization happens in requirePageRole and in the database.
  const response = !data && STAFF_PATH.test(pathname)
    ? NextResponse.redirect(new URL(`/${pathname.split("/")[1]}/login`, request.url))
    : handleI18n(request);
  for (const { name, value, options } of pending) response.cookies.set(name, value, { ...options, ...sessionCookieOptions });
  return response;
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
