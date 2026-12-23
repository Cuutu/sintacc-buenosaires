jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof import("react")
  return { ...actual, cache: (fn: unknown) => fn }
})

import { getProvincePageData, getProvinceCategoryPageData } from "@/lib/seo/province-pages"
import { getPlacesByProvinceSlug, getProvinceLocalities } from "@/lib/seo/places"

// Mocks de DB para tests puros de composición
jest.mock("@/lib/mongodb", () => jest.fn().mockResolvedValue(undefined))
jest.mock("@/models/Review", () => ({ Review: { aggregate: jest.fn().mockResolvedValue([]) } }))
jest.mock("@/models/ContaminationReport", () => ({ ContaminationReport: { aggregate: jest.fn().mockResolvedValue([]) } }))

const mockPlaces = [
  { _id: "1", name: "Lugar MDP", type: "restaurant", types: ["restaurant"], neighborhood: "Centro", province: "buenos-aires", locality: "mar-del-plata", tags: ["100_gf"], safetyLevel: "dedicated_gf", updatedAt: new Date("2024-01-01") },
  { _id: "2", name: "Lugar Córdoba", type: "cafe", types: ["cafe"], neighborhood: "Centro", province: "cordoba", locality: "cordoba", tags: ["opciones_sin_tacc"], safetyLevel: "gf_options", updatedAt: new Date("2024-02-01") },
  { _id: "3", name: "Lugar Córdoba 2", type: "restaurant", types: ["restaurant"], neighborhood: "Nueva Córdoba", province: "cordoba", locality: "cordoba", tags: [], safetyLevel: "unknown", updatedAt: new Date("2024-03-01") },
  { _id: "4", name: "Lugar Río Cuarto", type: "store", types: ["store"], neighborhood: "Centro", province: "cordoba", locality: "rio-cuarto", tags: [], safetyLevel: "unknown", updatedAt: new Date("2024-04-01") },
  { _id: "5", name: "Lugar Río Cuarto 2", type: "restaurant", types: ["restaurant"], neighborhood: "Centro", province: "cordoba", locality: "rio-cuarto", tags: [], safetyLevel: "unknown", updatedAt: new Date("2024-05-01") },
]

function isDedicated(p: (typeof mockPlaces)[number]): boolean {
  const { inferSafetyLevel } = jest.requireActual("@/components/featured/featured-utils")
  return inferSafetyLevel(p) === "dedicated_gf"
}

function filterPlaces(query: any): any[] {
  return mockPlaces.filter((p) => {
    if (query.province && p.province !== query.province) return false
    if (query.locality && p.locality !== query.locality) return false
    if (query.$or) {
      const type = query.$or[0].type
      if (!(p.type === type || p.types?.includes(type))) return false
    }
    // 100% primero: $and con DISPLAY_DEDICATED_MATCH o con su $nor.
    for (const condition of query.$and ?? []) {
      if (condition.$nor ? isDedicated(p) : !isDedicated(p)) return false
    }
    return true
  })
}

jest.mock("@/models/Place", () => ({
  Place: {
    find: jest.fn((query: any) => {
      const page = (skip: number) => ({
        limit: (limit: number) => ({
          lean: () => Promise.resolve(filterPlaces(query).slice(skip, skip + limit)),
        }),
      })
      return { sort: () => ({ ...page(0), skip: (n: number) => page(n) }) }
    }),
    findOne: jest.fn(() => ({
      sort: () => ({ select: () => ({ lean: () => Promise.resolve({ updatedAt: new Date("2024-05-01") }) }) }),
    })),
    countDocuments: jest.fn((query: any) => Promise.resolve(filterPlaces(query).length)),
    aggregate: jest.fn((pipeline: any[]) => {
      // Conteos de la provincia ($facet): se calculan sobre todos los lugares del mock
      // con la misma regla que los badges (inferSafetyLevel).
      if (pipeline.some((stage) => stage.$facet)) {
        const { inferSafetyLevel } = jest.requireActual("@/components/featured/featured-utils")
        const rows = mockPlaces.filter((p) => p.province === pipeline[0].$match.province)
        const count = (n: number) => (n > 0 ? [{ n }] : [])
        const types: Record<string, number> = {}
        for (const p of rows) {
          for (const t of new Set([...(p.types ?? []), p.type])) types[t] = (types[t] ?? 0) + 1
        }
        return Promise.resolve([
          {
            dedicated: count(rows.filter((p) => inferSafetyLevel(p) === "dedicated_gf").length),
            options: count(rows.filter((p) => inferSafetyLevel(p) === "gf_options").length),
            types: Object.entries(types).map(([_id, c]) => ({ _id, count: c })),
          },
        ])
      }
      return Promise.resolve([
        { _id: "cordoba", count: 3 },
        { _id: "rio-cuarto", count: 2 },
      ])
    }),
  },
}))

describe("lib/seo/province-pages", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("un lugar de Mar del Plata NO aparece en getPlacesByProvinceSlug('cordoba')", async () => {
    const { places } = await getPlacesByProvinceSlug("cordoba")
    expect(places.some((p) => p.locality === "mar-del-plata")).toBe(false)
    expect(places.every((p) => p.province === "cordoba")).toBe(true)
  })

  it("filtra provincia + categoría correctamente", async () => {
    const { places } = await getPlacesByProvinceSlug("cordoba", { categorySlug: "restaurantes" })
    expect(places.length).toBeGreaterThan(0)
    expect(places.every((p) => p.type === "restaurant" || p.types?.includes("restaurant"))).toBe(true)
  })

  it("no tiene duplicados por _id", async () => {
    const { places } = await getPlacesByProvinceSlug("cordoba")
    const ids = places.map((p) => p._id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("total === places.length solo sin limit; con limit total representa todos", async () => {
    const { places, total } = await getPlacesByProvinceSlug("cordoba", { limit: 2 })
    expect(total).toBe(4) // 4 lugares de cordoba en mock
    expect(places.length).toBe(2)
  })

  it("los 100% sin TACC van primero aunque sean más viejos", async () => {
    const { places } = await getPlacesByProvinceSlug("buenos-aires")
    expect(places[0].name).toBe("Lugar MDP")
    const cordoba = await getPlacesByProvinceSlug("cordoba", { limit: 2 })
    expect(cordoba.places.map((p) => p.name)).toEqual(["Lugar Córdoba", "Lugar Córdoba 2"])
  })

  it("getProvinceLocalities agrupa por locality y mapea citySlug", async () => {
    const localities = await getProvinceLocalities("cordoba")
    expect(localities.some((l) => l.slug === "cordoba" && l.citySlug === "cordoba")).toBe(true)
    expect(localities.some((l) => l.slug === "rio-cuarto" && l.citySlug === "rio-cuarto")).toBe(true)
  })

  it("getProvincePageData compone datos SSR", async () => {
    const data = await getProvincePageData("cordoba")
    expect(data.province.slug).toBe("cordoba")
    expect(data.total).toBe(4)
    expect(data.dedicatedGfCount).toBeGreaterThanOrEqual(0)
    expect(data.gfOptionsCount).toBeGreaterThanOrEqual(0)
    expect(data.localities.length).toBeGreaterThan(0)
    expect(data.categories.length).toBeGreaterThan(0)
  })

  it("los conteos de la provincia salen de todos los lugares, no de la lista mostrada", async () => {
    const data = await getProvincePageData("cordoba")
    expect(data.gfOptionsCount).toBe(1)
    expect(data.dedicatedGfCount).toBe(0)
    const byCat = Object.fromEntries(data.categories.map((c) => [c.slug, c.count]))
    expect(byCat).toMatchObject({ restaurantes: 2, cafes: 1, tiendas: 1 })
  })

  it("getProvinceCategoryPageData compone datos de categoría", async () => {
    const data = await getProvinceCategoryPageData("cordoba", "restaurantes", 1)
    expect(data.province.slug).toBe("cordoba")
    expect(data.categorySlug).toBe("restaurantes")
    expect(data.total).toBe(2) // 2 restaurantes de cordoba
    expect(data.pages).toBe(1)
  })

  it("todas las páginas juntas dan todos los lugares, sin repetir", async () => {
    const ids: string[] = []
    for (const page of [1, 2, 3, 4]) {
      ids.push(...(await getPlacesByProvinceSlug("cordoba", { limit: 1, page })).places.map((p) => p._id))
    }
    expect(new Set(ids).size).toBe(4)
    expect((await getPlacesByProvinceSlug("cordoba", { limit: 1, page: 5 })).places).toEqual([])
  })
})