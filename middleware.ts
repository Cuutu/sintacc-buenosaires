import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"
import {
  buildWwwRedirectUrl,
  isApexCelimapHost,
  resolveTopSinGlutenRedirect,
} from "@/lib/seo/canonical-redirects"
import { LANDING_VARIANT_SEGMENT } from "@/lib/seo/landing-variants"
import { SLUG_REDIRECTS_PATH, createSlugRedirectLookup, internalOrigin } from "@/lib/seo/place-slug-redirects"

const PLACE_PATTERN = /^\/lugar\/([^/]+)$/
const findPlaceSlugRedirect = createSlugRedirectLookup(async (origin, signal) => {
  const res = await fetch(`${internalOrigin(origin)}${SLUG_REDIRECTS_PATH}`, { signal })
  if (!res.ok) throw new Error(`redirects ${res.status}`)
  return res.json()
})

const CATEGORY_CITY_PATTERN = /^\/([a-z0-9-]+)-sin-gluten\/([a-z0-9-]+)$/i
const CATEGORY_PATTERN = /^\/([a-z0-9-]+)-sin-gluten$/i

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const host = request.headers.get("host")

  // Apex → www (301 permanente; conserva path + query)
  if (isApexCelimapHost(host)) {
    const target = buildWwwRedirectUrl({
      pathname: request.nextUrl.pathname,
      search: request.nextUrl.search,
    })
    return NextResponse.redirect(target, 301)
  }

  // Ficha renombrada → 308 al slug actual, antes de la caché ISR (lib/seo/place-slug-redirects.ts).
  const placeSlug = pathname.match(PLACE_PATTERN)?.[1]
  if (placeSlug) {
    const target = await findPlaceSlugRedirect(placeSlug, request.nextUrl.origin)
    if (!target) return NextResponse.next()
    const url = request.nextUrl.clone()
    url.pathname = `/lugar/${target}`
    return NextResponse.redirect(url, 308)
  }

  if (pathname.startsWith("/admin")) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })
    if (!token || token.role !== "admin") {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = "/login"
      loginUrl.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  const categoryCityMatch = pathname.match(CATEGORY_CITY_PATTERN)
  if (categoryCityMatch) {
    const [, category, ciudadSlug] = categoryCityMatch
    const url = request.nextUrl.clone()
    url.pathname = `/sin-gluten/${ciudadSlug}/${category}`
    return NextResponse.redirect(url, 301)
  }

  const categoryMatch = pathname.match(CATEGORY_PATTERN)
  if (categoryMatch) {
    const [, category] = categoryMatch
    const url = request.nextUrl.clone()
    url.pathname = `/categoria/${category}`
    // ?page= va a la variante dinámica; la página 1 queda estática (ISR).
    if (url.searchParams.has("page")) url.pathname += `/${LANDING_VARIANT_SEGMENT}`
    return NextResponse.rewrite(url)
  }

  // Sin ranking real → 301 a página de ciudad (no rewrite)
  const topTarget = resolveTopSinGlutenRedirect(pathname)
  if (topTarget) {
    const url = request.nextUrl.clone()
    url.pathname = topTarget
    return NextResponse.redirect(url, 301)
  }

  if (pathname.startsWith("/listas/privadas")) {
    const response = NextResponse.next()
    response.headers.set("Cache-Control", "private, no-store")
    response.headers.set("Referrer-Policy", "no-referrer")
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive")
    return response
  }

  return NextResponse.next()
}

// Correr solo donde alguna rama de arriba hace algo.
// Si agregás una rama, sumala acá (__tests__/middleware-matcher.test.ts lo controla).
export const config = {
  matcher: [
    // Apex → www. Hoy Vercel ya redirige el apex a nivel dominio; esto queda de respaldo.
    {
      source: "/((?!_next|api|.*\\..*).*)",
      has: [{ type: "host", value: "celimap\\.com\\.ar" }],
    },
    // Fichas: slugs viejos.
    "/lugar/((?!.*\\..*)[^/]+)",
    // /admin*, /listas/privadas* y URLs viejas "*-sin-gluten" (incluye top-sin-gluten-*).
    // [sS][iI]… porque los patrones de arriba son case-insensitive (/i).
    "/((?!_next|api|.*\\..*)(?:admin|listas/privadas|[^/]*-[sS][iI][nN]-[gG][lL][uU][tT][eE][nN]).*)",
  ],
}
