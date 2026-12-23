import { cache } from "react"
import { getProvinceBySlug, type ProvinceConfig } from "./provinces"
import {
  PER_PAGE,
  getPlacesByProvinceSlug,
  getProvinceCounts,
  getProvinceLocalities,
  getProvinceLastUpdated,
  type PlaceSEO,
} from "./places"
import { CATEGORIES, CATEGORY_SLUG_TO_TYPE } from "./cities"
import { isProvinceCategoryIndexable } from "./indexing-rules"

/**
 * Lugares que se listan en la página de provincia. Eran 200 tarjetas de cliente:
 * en CABA el HTML tardaba 111–149 ms aun cacheado y había que hidratarlas todas.
 * El resto se ve en el mapa (link debajo de la lista).
 */
export const PROVINCE_LIST_LIMIT = 60

export type ProvinceLocalities = {
  name: string
  slug: string
  count: number
  citySlug?: string
}

export type ProvinceCategorySummary = {
  slug: string
  name: string
  emoji: string
  count: number
  indexable: boolean
}

export type ProvincePageData = {
  province: ProvinceConfig
  places: PlaceSEO[]
  total: number
  dedicatedGfCount: number
  gfOptionsCount: number
  localities: ProvinceLocalities[]
  categories: ProvinceCategorySummary[]
  lastUpdated: Date | null
}

export type ProvinceCategoryPageData = {
  province: ProvinceConfig
  categorySlug: string
  /** Los lugares de esta página; `total` son todos. */
  places: PlaceSEO[]
  total: number
  page: number
  pages: number
  localities: ProvinceLocalities[]
  lastUpdated: Date | null
}

async function loadProvincePageData(provinceSlug: string): Promise<ProvincePageData> {
  const province = getProvinceBySlug(provinceSlug)
  if (!province) {
    return {
      province: { name: provinceSlug, slug: provinceSlug, aliases: [], countryCode: "AR" },
      places: [],
      total: 0,
      dedicatedGfCount: 0,
      gfOptionsCount: 0,
      localities: [],
      categories: [],
      lastUpdated: null,
    }
  }

  // La lista muestra los más recientes; los conteos salen de todos.
  const [{ places, total }, localities, lastUpdated, counts] = await Promise.all([
    getPlacesByProvinceSlug(provinceSlug, { limit: PROVINCE_LIST_LIMIT }),
    getProvinceLocalities(provinceSlug),
    getProvinceLastUpdated(provinceSlug),
    getProvinceCounts(provinceSlug),
  ])

  const dedicatedGfCount = counts.dedicatedGf
  const gfOptionsCount = counts.gfOptions

  const categories: ProvinceCategorySummary[] = []
  for (const cat of CATEGORIES) {
    const type = CATEGORY_SLUG_TO_TYPE[cat.slug]
    const count = counts.byType[type] ?? 0
    if (count > 0) {
      categories.push({
        slug: cat.slug,
        name: cat.name,
        emoji: cat.emoji,
        count,
        indexable: isProvinceCategoryIndexable(count),
      })
    }
  }

  return {
    province,
    places,
    total,
    dedicatedGfCount,
    gfOptionsCount,
    localities,
    categories,
    lastUpdated,
  }
}

/** Deduplica generateMetadata + page en el mismo request. */
export const getProvincePageData = cache(loadProvincePageData)

async function loadProvinceCategoryPageData(
  provinceSlug: string,
  categorySlug: string,
  page: number
): Promise<ProvinceCategoryPageData> {
  const province = getProvinceBySlug(provinceSlug)
  if (!province) {
    return {
      province: { name: provinceSlug, slug: provinceSlug, aliases: [], countryCode: "AR" },
      categorySlug,
      places: [],
      total: 0,
      page,
      pages: 0,
      localities: [],
      lastUpdated: null,
    }
  }

  const [{ places, total }, localities, lastUpdated] = await Promise.all([
    getPlacesByProvinceSlug(provinceSlug, { categorySlug, limit: PER_PAGE, page }),
    getProvinceLocalities(provinceSlug, categorySlug),
    getProvinceLastUpdated(provinceSlug),
  ])

  return {
    province,
    categorySlug,
    places,
    total,
    page,
    pages: Math.ceil(total / PER_PAGE),
    localities,
    lastUpdated,
  }
}

export const getProvinceCategoryPageData = cache(loadProvinceCategoryPageData)