import type { Metadata } from "next"
import { permanentRedirect } from "next/navigation"
import { barrioPagePathByName } from "@/lib/seo/barrios"
import { parsePageParam } from "@/lib/seo/landing-variants"
import { CityLanding, cityLandingMetadata } from "../city-landing"

// /sin-gluten/[ciudad]?page=N y ?barrio=X llegan acá por un rewrite de
// next.config.js (la URL pública no cambia). Es dinámica a propósito: la
// versión limpia de la página queda estática.
export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ ciudadSlug: string }>
  searchParams: Promise<{ page?: string; barrio?: string | string[] }>
}

const barrioParam = (raw?: string | string[]) => (Array.isArray(raw) ? raw[0] : raw) || undefined

/** ?barrio=Palermo → /barrio/palermo, si el barrio tiene página propia. */
function redirectToBarrioPage(ciudadSlug: string, barrio?: string) {
  const path = barrioPagePathByName(ciudadSlug, barrio)
  if (path) permanentRedirect(path)
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { ciudadSlug } = await params
  const search = await searchParams
  const barrio = barrioParam(search.barrio)
  redirectToBarrioPage(ciudadSlug, barrio)
  return cityLandingMetadata(ciudadSlug, parsePageParam(search.page), barrio, true)
}

export default async function SinGlutenCiudadVariantePage({ params, searchParams }: Props) {
  const { ciudadSlug } = await params
  const search = await searchParams
  const barrio = barrioParam(search.barrio)
  redirectToBarrioPage(ciudadSlug, barrio)
  return <CityLanding ciudadSlug={ciudadSlug} page={parsePageParam(search.page)} barrio={barrio} />
}
