import { NextResponse } from "next/server"
import { getOrSetApiCache } from "@/lib/api-cache"
import { logApiError } from "@/lib/logger"
import connectDB from "@/lib/mongodb"
import { buildSlugRedirects, type SlugRedirects } from "@/lib/seo/place-slug-redirects"
import { Place } from "@/models/Place"

export const dynamic = "force-dynamic"

const TTL_MS = 15 * 60 * 1000

async function loadSlugRedirects(): Promise<SlugRedirects> {
  await connectDB()
  const places = await Place.find({ status: "approved", "previousSlugs.0": { $exists: true } })
    .select("slug previousSlugs")
    .lean()
  const old = places.flatMap((p) => p.previousSlugs ?? [])
  const live = new Set<string>(await Place.distinct("slug", { status: "approved", slug: { $in: old } }))
  return buildSlugRedirects(places, (slug) => live.has(slug))
}

/** Slugs viejos → actuales. Lo usa el middleware; se renueva con toda escritura de lugares. */
export async function GET() {
  try {
    return NextResponse.json(await getOrSetApiCache("public:places:slug-redirects", TTL_MS, loadSlugRedirects))
  } catch (error) {
    logApiError("/api/places/redirects", error)
    return NextResponse.json({ error: "Error al obtener redirecciones" }, { status: 500 })
  }
}
