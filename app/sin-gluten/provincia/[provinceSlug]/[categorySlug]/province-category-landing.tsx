import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { getProvinceBySlug } from "@/lib/seo/provinces"
import { getProvinceCategoryPageData } from "@/lib/seo/province-pages"
import { getProvinceCategoryTitle, getProvinceCategoryDescription } from "@/lib/seo/templates"
import { decideProvinceCategoryIndexing } from "@/lib/seo/indexing-rules"
import { isValidCategorySlug } from "@/lib/seo/cities"
import { paginatedPath, paginatedTitle } from "@/lib/seo/pagination"
import { ProvinceCategoryPageContent } from "@/components/seo/ProvinceCategoryPageContent"
import { getBaseUrl } from "@/lib/base-url"
import { OG_IMAGE } from "@/lib/seo/og"

const BASE_URL = getBaseUrl()

/** Metadata de provincia + categoría. `variant` = la ruta /filtrado (?page=), como en ciudad + categoría. */
export async function provinceCategoryMetadata(
  provinceSlug: string,
  categorySlug: string,
  page: number,
  variant = false
): Promise<Metadata> {
  const province = getProvinceBySlug(provinceSlug)
  if (!province || !isValidCategorySlug(categorySlug)) return { title: "No encontrado" }

  const { total, pages } = await getProvinceCategoryPageData(provinceSlug, categorySlug, page)
  const decision = decideProvinceCategoryIndexing(total)
  if (decision === "not_found") {
    return { title: "No encontrado", robots: { index: false, follow: true } }
  }

  // ?page=N tiene canónica propia (lib/seo/pagination.ts).
  const canonical = paginatedPath(`${BASE_URL}/sin-gluten/provincia/${provinceSlug}/${categorySlug}`, page)
  const title = paginatedTitle(getProvinceCategoryTitle(province, categorySlug), page)
  const description = getProvinceCategoryDescription(province, categorySlug, total)
  // Fuera de rango, o ?page=1 (la misma página que la limpia): noindex.
  const noindex = decision === "noindex" || page > pages || (variant && page === 1)

  return {
    title,
    description,
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", images: [OG_IMAGE] },
  }
}

/** Cuerpo de provincia + categoría (la estática y la variante /filtrado). */
export async function ProvinceCategoryLanding({
  provinceSlug,
  categorySlug,
  page,
}: {
  provinceSlug: string
  categorySlug: string
  page: number
}) {
  if (!getProvinceBySlug(provinceSlug) || !isValidCategorySlug(categorySlug)) notFound()

  const data = await getProvinceCategoryPageData(provinceSlug, categorySlug, page)
  if (decideProvinceCategoryIndexing(data.total) === "not_found") notFound()

  return <ProvinceCategoryPageContent data={data} />
}
