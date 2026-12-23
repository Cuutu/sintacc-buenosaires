import type { Metadata } from "next"
import { CATEGORIES } from "@/lib/seo/cities"
import { PROVINCES } from "@/lib/seo/provinces"
import { provinceCategoriesLiveInCity } from "@/lib/seo/province-category-path"
import { ProvinceCategoryLanding, provinceCategoryMetadata } from "./province-category-landing"

// Estática con ISR: página 1. ?page= lo atiende ./filtrado (rewrite en
// next.config.js), así esta no lee searchParams y no pasa a dinámica.
export const dynamicParams = true
export const revalidate = 3600

export async function generateStaticParams() {
  return PROVINCES.filter((p) => !provinceCategoriesLiveInCity(p.slug)).flatMap((p) =>
    CATEGORIES.map((cat) => ({ provinceSlug: p.slug, categorySlug: cat.slug }))
  )
}

type Props = { params: Promise<{ provinceSlug: string; categorySlug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { provinceSlug, categorySlug } = await params
  return provinceCategoryMetadata(provinceSlug, categorySlug, 1)
}

export default async function ProvinceCategoryPage({ params }: Props) {
  const { provinceSlug, categorySlug } = await params
  return <ProvinceCategoryLanding provinceSlug={provinceSlug} categorySlug={categorySlug} page={1} />
}
