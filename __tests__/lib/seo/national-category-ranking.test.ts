/**
 * @jest-environment node
 */
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof import("react")
  return { ...actual, cache: (fn: unknown) => fn }
})
jest.mock("@/lib/mongodb", () => jest.fn().mockResolvedValue(undefined))
jest.mock("@/lib/review-stats-index", () => ({ getReviewStatsFor: jest.fn(async () => new Map()) }))

// unstable_cache no existe fuera de Next: una caché en memoria con la misma firma.
const memo = new Map<string, unknown>()
jest.mock("@/lib/api-cache", () => ({
  getOrSetApiCache: jest.fn(async (key: string, _ttl: number, loader: () => Promise<unknown>) => {
    if (!memo.has(key)) memo.set(key, await loader())
    return memo.get(key)
  }),
}))

type Row = { _id: string; name: string; type: string; photos: string[]; province: string; status: string }

/** 30 restaurantes; los de índice par tienen foto (suman puntaje), los impares no. */
const ROWS: Row[] = Array.from({ length: 30 }, (_, i) => ({
  _id: `p${String(i).padStart(2, "0")}`,
  name: `Lugar ${String(i).padStart(2, "0")}`,
  type: "restaurant",
  photos: i % 2 === 0 ? ["https://res.cloudinary.com/x.jpg"] : [],
  province: "cordoba",
  status: "approved",
}))

const unpublished = new Set<string>()

jest.mock("@/models/Place", () => ({
  Place: {
    find: jest.fn((query: any) => ({
      lean: async () => {
        if (query._id?.$in) {
          const ids = new Set<string>(query._id.$in)
          return ROWS.filter((r) => ids.has(r._id) && !unpublished.has(r._id))
        }
        return ROWS.filter((r) => r.type === query.type)
      },
    })),
  },
}))

import { Place } from "@/models/Place"
import { getPlacesByCategory } from "@/lib/seo/places"

const rankingQueries = () =>
  (Place.find as jest.Mock).mock.calls.filter(([q]) => !q._id).length

beforeEach(() => {
  memo.clear()
  unpublished.clear()
  ;(Place.find as jest.Mock).mockClear()
})

describe("páginas por tipo: ranking nacional en caché", () => {
  it("arma el ranking una sola vez y cada página solo trae sus lugares", async () => {
    const first = await getPlacesByCategory("restaurantes", 1)
    const second = await getPlacesByCategory("restaurantes", 2)

    expect(rankingQueries()).toBe(1)
    expect(first.total).toBe(30)
    expect(first.pages).toBe(2)
    expect(first.places).toHaveLength(24)
    expect(second.places).toHaveLength(6)
    const ids = [...first.places, ...second.places].map((p) => p._id)
    expect(new Set(ids).size).toBe(30)
  })

  it("respeta el orden del puntaje: los 15 con foto van primero", async () => {
    const { places } = await getPlacesByCategory("restaurantes", 1)
    expect(places.slice(0, 15).every((p) => (p.photos?.length ?? 0) > 0)).toBe(true)
    expect(places.slice(15).every((p) => (p.photos?.length ?? 0) === 0)).toBe(true)
  })

  it("un lugar despublicado después de armar el ranking no aparece", async () => {
    await getPlacesByCategory("restaurantes", 1)
    unpublished.add("p00")
    const { places } = await getPlacesByCategory("restaurantes", 1)
    expect(places.map((p) => p._id)).not.toContain("p00")
    const pageQuery = (Place.find as jest.Mock).mock.calls.find(([q]) => q._id)?.[0]
    expect(pageQuery.status).toBe("approved")
  })

  it("categoría inexistente: vacío y sin consultar la base", async () => {
    expect(await getPlacesByCategory("inventada", 1)).toEqual({ places: [], total: 0, pages: 0 })
    expect(Place.find).not.toHaveBeenCalled()
  })
})
