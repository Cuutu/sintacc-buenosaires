import type { Metadata } from "next"
import { parsePageParam } from "@/lib/seo/landing-variants"
import { ProvinceCategoryLanding, provinceCategoryMetadata } from "../province-category-landing"

// /sin-gluten/provincia/[provincia]/[categoria]?page=N llega acá por un rewrite de
// next.config.js (la URL pública no cambia). Dinámica a propósito.
export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ provinceSlug: string; categorySlug: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { provinceSlug, categorySlug } = await params
  return provinceCategoryMetadata(provinceSlug, categorySlug, parsePageParam((await searchParams).page), true)
}

export default async function ProvinceCategoryVariantPage({ params, searchParams }: Props) {
  const { provinceSlug, categorySlug } = await params
  return (
    <ProvinceCategoryLanding
      provinceSlug={provinceSlug}
      categorySlug={categorySlug}
      page={parsePageParam((await searchParams).page)}
    />
  )
}
