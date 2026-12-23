/**
 * @jest-environment node
 */
import { readFileSync } from "fs"
import path from "path"

jest.mock("react", () => ({ ...jest.requireActual("react"), cache: <T,>(fn: T) => fn }))
jest.mock("@/lib/mongodb", () => ({ __esModule: true, default: jest.fn() }))
jest.mock("@/lib/review-stats-index", () => ({ getReviewStatsFor: jest.fn(async () => new Map()) }))
const mockPlaces = jest.fn()
jest.mock("@/lib/seo/places", () => ({ getPlacesByBarrio: (...a: unknown[]) => mockPlaces(...a) }))
const mockRedirect = jest.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
  permanentRedirect: (url: string) => mockRedirect(url),
}))
jest.mock("@/app/sin-gluten/[ciudadSlug]/city-landing", () => ({
  CityLanding: () => null,
  cityLandingMetadata: jest.fn(async () => ({ title: "ciudad" })),
}))
jest.mock("@/components/place-card", () => ({ PlaceCard: () => null }))

import { renderToStaticMarkup } from "react-dom/server"
import BarrioPage, { dynamicParams, generateMetadata, generateStaticParams, revalidate } from "@/app/sin-gluten/[ciudadSlug]/barrio/[barrioSlug]/page"
import * as filtrado from "@/app/sin-gluten/[ciudadSlug]/filtrado/page"
import { getBaseUrl } from "@/lib/base-url"
import { BARRIO_PAGES, buildBarrioContent, getBarrioPage, neighborhoodHref } from "@/lib/seo/barrios"
import { buildSeoPages } from "@/lib/seo/sitemap-pages"

const palermo = getBarrioPage("buenos-aires", "palermo")!
const place = (name: string, safetyLevel: string, type = "restaurant", address = "Calle 1, CABA") => ({
  _id: name,
  slug: name.toLowerCase().replace(/\W+/g, "-"),
  name,
  type,
  types: [type],
  neighborhood: "Palermo",
  address,
  tags: [],
  safetyLevel,
})
const places = [
  place("Zero Gluten Pizza", "dedicated_gf", "restaurant", "Arenales 3770, C1425 CABA"),
  place("Amitié Cafeteria", "dedicated_gf", "cafe"),
  ...Array.from({ length: 10 }, (_, i) => place(`Opciones ${i}`, "gf_options", "cafe")),
] as never[]

describe("texto de una página de barrio", () => {
  it("los números salen de los lugares cargados", () => {
    const c = buildBarrioContent(palermo, places)
    expect(c.title).toBe("Dónde comer sin TACC en Palermo: 12 lugares")
    expect(c.intro).toContain("2 figuran como 100% sin TACC y 10 tienen opciones sin TACC")
    expect(c.intro).toContain("Incluyen 11 cafés.")
    expect(c.intro).toContain("están Zero Gluten Pizza y Amitié Cafeteria")
    expect(c.faqs[0].answer).toContain("Zero Gluten Pizza (Arenales 3770) figura como 100% sin TACC")
  })

  it("un lugar que deja de ser 100% deja de nombrarse", () => {
    const c = buildBarrioContent(palermo, [place("Zero Gluten Pizza", "gf_options")] as never[])
    expect(JSON.stringify([c.intro, c.faqs])).not.toContain("Zero Gluten")
    expect(c.faqs).toHaveLength(1)
  })

  it("título y descripción entran en Google con 100 lugares", () => {
    for (const barrio of BARRIO_PAGES) {
      const many = Array.from({ length: 100 }, (_, i) => place(`L${i}`, i < 20 ? "dedicated_gf" : "gf_options"))
      const c = buildBarrioContent(barrio, many as never[])
      expect(`${c.title} | CeliMap`.length).toBeLessThanOrEqual(62)
      expect(c.description.length).toBeLessThanOrEqual(160)
    }
  })
})

describe("ruta", () => {
  const params = (barrioSlug: string, ciudadSlug = "buenos-aires") => Promise.resolve({ ciudadSlug, barrioSlug })
  beforeEach(() => mockPlaces.mockReset().mockResolvedValue(places))

  it("solo existen los cuatro barrios; el resto es 404", async () => {
    expect(generateStaticParams().map((p) => p.barrioSlug)).toEqual(["palermo", "caballito", "belgrano", "recoleta"])
    expect(dynamicParams).toBe(false)
    expect(revalidate).toBe(3600)
    await expect(BarrioPage({ params: params("flores") })).rejects.toThrow("NOT_FOUND")
    await expect(BarrioPage({ params: params("palermo", "cordoba") })).rejects.toThrow("NOT_FOUND")
  })

  it("indexable con canónica propia; con pocos lugares, noindex", async () => {
    const meta = await generateMetadata({ params: params("palermo") })
    expect(meta.alternates?.canonical).toBe(`${getBaseUrl()}/sin-gluten/buenos-aires/barrio/palermo`)
    expect(meta.robots).toBeUndefined()
    mockPlaces.mockResolvedValue(places.slice(0, 3))
    expect((await generateMetadata({ params: params("palermo") })).robots).toEqual({ index: false, follow: true })
  })

  it("el HTML trae un h1 y las dos secciones", async () => {
    const html = renderToStaticMarkup(await BarrioPage({ params: params("palermo") }))
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain("Lugares 100% sin TACC en Palermo")
    expect(html).toContain("Lugares con opciones sin TACC en Palermo")
    expect(html).toContain("/lugar/zero-gluten-pizza")
  })
})

describe("links, redirección y sitemap", () => {
  it("los links van a la página propia o al filtro", () => {
    expect(neighborhoodHref("buenos-aires", "Palermo")).toBe("/sin-gluten/buenos-aires/barrio/palermo")
    expect(neighborhoodHref("buenos-aires", "Villa Crespo")).toBe("/sin-gluten/buenos-aires?barrio=Villa%20Crespo")
    expect(neighborhoodHref("rosario", "Belgrano")).toBe("/sin-gluten/rosario?barrio=Belgrano")
  })

  it("?barrio=palermo redirige; los demás siguen igual", async () => {
    const page = (barrio: string) =>
      filtrado.default({
        params: Promise.resolve({ ciudadSlug: "buenos-aires" }),
        searchParams: Promise.resolve({ barrio }),
      })
    await expect(page("palermo")).rejects.toThrow("REDIRECT /sin-gluten/buenos-aires/barrio/palermo")
    await expect(page("Villa Crespo")).resolves.toBeTruthy()
  })

  it("entra al sitemap con 10 lugares o más", () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      _id: String(i),
      type: "cafe",
      neighborhood: "Palermo",
      province: "caba",
      locality: "buenos-aires",
    }))
    const urls = (n: number) => buildSeoPages("https://x", rows.slice(0, n)).map((p) => p.url)
    expect(urls(10)).toContain("https://x/sin-gluten/buenos-aires/barrio/palermo")
    expect(urls(9)).not.toContain("https://x/sin-gluten/buenos-aires/barrio/palermo")
    expect(urls(10)).toContain("https://x/sin-gluten/buenos-aires/cafes")
    expect(urls(10).some((u) => u.includes("/provincia/caba/"))).toBe(false)
  })

  it("se regenera al cambiar lugares", () => {
    const src = readFileSync(path.join(__dirname, "../../../lib/api-cache.ts"), "utf8")
    expect(src).toContain('"/sin-gluten/[ciudadSlug]/barrio/[barrioSlug]"')
  })
})
