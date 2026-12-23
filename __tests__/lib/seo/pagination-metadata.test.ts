/**
 * @jest-environment node
 *
 * Metadata real de las landings paginadas (con la base simulada): canónica,
 * robots y título por página.
 */
// react cache() solo existe en el runtime de Server Components.
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: <T,>(fn: T) => fn }))
jest.mock("@/lib/mongodb", () => ({ __esModule: true, default: jest.fn() }))
jest.mock("@/lib/seo/places", () => ({
  PER_PAGE: 24,
  getPlacesByProvinceSlug: jest.fn(async () => ({ places: [], total: 330 })),
  getProvinceLocalities: jest.fn(async () => []),
  getProvinceLastUpdated: jest.fn(async () => null),
  getPlacesByCity: jest.fn(async () => ({ places: [], total: 240, pages: 10 })),
  getPlacesByCityAndCategory: jest.fn(async () => ({ places: [], total: 120, pages: 5 })),
  getPlacesByCategory: jest.fn(async () => ({ places: [], total: 900, pages: 38 })),
  getCityPageStats: jest.fn(async () => ({ total: 240, dedicatedCount: 40, byType: {} })),
  getCityPlaceIndex: jest.fn(async () => []),
  getRecentReviewsForCity: jest.fn(async () => []),
  getTopNeighborhoods: jest.fn(async () => []),
}))

import { cityLandingMetadata } from "@/app/sin-gluten/[ciudadSlug]/city-landing"
import { categoryLandingMetadata } from "@/app/sin-gluten/[ciudadSlug]/[categoriaSlug]/category-landing"
import { nationalCategoryMetadata } from "@/app/categoria/[category]/national-category-landing"
import { provinceCategoryMetadata } from "@/app/sin-gluten/provincia/[provinceSlug]/[categorySlug]/province-category-landing"
import { getBaseUrl } from "@/lib/base-url"

const BASE = getBaseUrl()
/** Las tres ciudades de la prueba usan título absoluto (sin la marca). */
const titleText = (t: unknown) => (typeof t === "string" ? t : (t as { absolute: string }).absolute)
const NOINDEX = { index: false, follow: true }

describe("ciudad", () => {
  it("página 1: canónica limpia e indexable", async () => {
    const meta = await cityLandingMetadata("cordoba", 1)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/cordoba`)
    expect(meta.robots).toBeUndefined()
    expect(meta.title).toEqual({ absolute: "Dónde comer sin TACC en Córdoba capital: 240 lugares" })
  })

  it("?page=3 (variante): canónica propia, indexable y título con la página", async () => {
    const meta = await cityLandingMetadata("cordoba", 3, undefined, true)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/cordoba?page=3`)
    expect(meta.openGraph?.url).toBe(`${BASE}/sin-gluten/cordoba?page=3`)
    expect(meta.robots).toBeUndefined()
    expect(titleText(meta.title)).toMatch(/– página 3$/)
  })

  it("?page=1 explícito: noindex con la canónica limpia", async () => {
    const meta = await cityLandingMetadata("cordoba", 1, undefined, true)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/cordoba`)
    expect(meta.robots).toEqual(NOINDEX)
  })

  it("?barrio=: noindex con la canónica limpia, aunque tenga ?page=", async () => {
    const meta = await cityLandingMetadata("cordoba", 2, "Nueva Córdoba", true)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/cordoba`)
    expect(meta.robots).toEqual(NOINDEX)
  })

  it("página fuera de rango: noindex", async () => {
    const meta = await cityLandingMetadata("cordoba", 99, undefined, true)
    expect(meta.robots).toEqual(NOINDEX)
  })
})

describe("ciudad + categoría", () => {
  it("?page=2: canónica propia e indexable", async () => {
    const meta = await categoryLandingMetadata("buenos-aires", "restaurantes", 2, true)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/buenos-aires/restaurantes?page=2`)
    expect(meta.robots).toBeUndefined()
    expect(String(meta.title)).toMatch(/– página 2$/)
  })

  it("página 1: canónica limpia", async () => {
    const meta = await categoryLandingMetadata("buenos-aires", "restaurantes", 1)
    expect(meta.alternates?.canonical).toBe(`${BASE}/sin-gluten/buenos-aires/restaurantes`)
    expect(meta.robots).toBeUndefined()
  })
})

describe("provincia + categoría", () => {
  const url = `${BASE}/sin-gluten/provincia/buenos-aires/restaurantes`

  it("página 1 limpia; ?page=14 (la última) con canónica propia", async () => {
    const first = await provinceCategoryMetadata("buenos-aires", "restaurantes", 1)
    expect(first.alternates?.canonical).toBe(url)
    expect(first.robots).toBeUndefined()
    const last = await provinceCategoryMetadata("buenos-aires", "restaurantes", 14, true)
    expect(last.alternates?.canonical).toBe(`${url}?page=14`)
    expect(last.robots).toBeUndefined()
    expect(String(last.title)).toMatch(/– página 14$/)
  })

  it("?page=1 y fuera de rango: noindex", async () => {
    expect((await provinceCategoryMetadata("buenos-aires", "restaurantes", 1, true)).robots).toEqual(NOINDEX)
    expect((await provinceCategoryMetadata("buenos-aires", "restaurantes", 15, true)).robots).toEqual(NOINDEX)
  })
})

describe("categoría nacional", () => {
  it("?page=4: canónica propia y título con la página", async () => {
    const meta = await nationalCategoryMetadata("restaurantes", 4, true)
    expect(meta.alternates?.canonical).toBe(`${BASE}/restaurantes-sin-gluten?page=4`)
    expect(meta.robots).toBeUndefined()
    expect(String(meta.title)).toMatch(/– página 4$/)
  })
})
