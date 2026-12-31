import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";

/**
 * 1. Locale routing: Uzbek (default) has no prefix; every other language has its own (/en, /ru, /zh-Hans, …).
 *    Unprefixed paths are rewritten to /uz/*. A persisted non-default language redirects.
 * 2. Supabase session refresh (cookies).
 * 3. Coarse gate for /dashboard and /admin (real checks: server layouts, services, RLS).
 */

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  // /uz/... -> canonical unprefixed URL
  if (first === "uz") {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/uz/, "") || "/";
    return NextResponse.redirect(url, 308);
  }

  let response: NextResponse;
  let localPath = pathname;
  if (isLocale(first)) {
    localPath = pathname.slice(first.length + 1) || "/";
    response = NextResponse.next({ request });
  } else {
    const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
    if (preferred && preferred !== "uz" && isLocale(preferred) && request.method === "GET" && request.headers.get("sec-fetch-dest") === "document") {
      const url = request.nextUrl.clone();
      url.pathname = `/${preferred}${pathname === "/" ? "" : pathname}`;
      return NextResponse.redirect(url);
    }
    const url = request.nextUrl.clone();
    url.pathname = `/uz${pathname === "/" ? "" : pathname}`;
    response = NextResponse.rewrite(url, { request });
  }

  let authed = Boolean(request.cookies.get("ts_demo_session")?.value);
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    authed = Boolean(data.user);
  }

  if (!authed && (localPath.startsWith("/dashboard") || localPath.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    const prefix = isLocale(first) && first !== "uz" ? `/${first}` : "";
    url.pathname = `${prefix}/login`;
    url.search = `?next=${encodeURIComponent(localPath + search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!campus/|api|_next/static|_next/image|favicon.ico|images/|brand/|fonts/|models/|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml|webmanifest)$).*)"],
};
