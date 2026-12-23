/**
 * @jest-environment node
 */
const mockFindById = jest.fn()
jest.mock("@/lib/mongodb", () => ({ __esModule: true, default: jest.fn() }))
jest.mock("@/lib/review-stats-index", () => ({ getReviewStatsFor: jest.fn(async () => new Map()) }))
jest.mock("@/models/Place", () => ({}))
jest.mock("@/models/User", () => ({}))
jest.mock("@/models/List", () => ({ List: { findById: (...a: unknown[]) => mockFindById(...a) } }))
jest.mock("next-auth/react", () => ({ useSession: () => ({ data: null, status: "loading" }) }))
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => "/listas/x" }))

import { renderToString } from "react-dom/server"
import { ListDetail } from "@/components/lists/ListDetail"
import { loadPublicListForPage } from "@/lib/lists/load-list"

const ID = "507f1f77bcf86cd799439011"

function stored(overrides: Record<string, unknown>) {
  const doc = {
    _id: ID,
    name: "Merendar en Palermo",
    visibility: "PUBLIC",
    isPublic: true,
    likesCount: 2,
    privateAccessToken: "token-secreto",
    placeNotes: [{ placeId: "p1", note: "nota de la dueña" }],
    createdBy: { _id: "u1", name: "Ana" },
    updatedAt: new Date("2026-12-01T12:00:00Z"),
    placeIds: [
      { _id: "p1", name: "Amitié", slug: "amitie-palermo", type: "cafe", neighborhood: "Palermo", tags: [], photos: [] },
      null,
    ],
    ...overrides,
  }
  const query: Record<string, unknown> = { lean: async () => doc }
  query.select = () => query
  query.populate = () => query
  mockFindById.mockReturnValue(query)
}

describe("lista pública en el HTML del servidor", () => {
  it("trae el título y los links a los lugares", async () => {
    stored({})
    const list = await loadPublicListForPage(ID)
    const html = renderToString(<ListDetail id={ID} initialList={list as never} />)
    expect(html).toMatch(/<h1[^>]*>Merendar en Palermo<\/h1>/)
    expect(html).toContain('href="/lugar/amitie-palermo"')
  })

  it("no lleva el token ni las notas de la dueña", async () => {
    stored({})
    const json = JSON.stringify(await loadPublicListForPage(ID))
    expect(json).not.toContain("token-secreto")
    expect(json).not.toContain("nota de la dueña")
  })

  it("una privada no deja nada en el HTML", async () => {
    stored({ visibility: "PRIVATE_LINK", isPublic: false })
    const list = await loadPublicListForPage(ID)
    expect(list).toBeNull()
    expect(renderToString(<ListDetail id={ID} initialList={list as never} />)).not.toContain("Merendar")
  })

  it("id inválido o error de base: null, sin romper la página", async () => {
    expect(await loadPublicListForPage("no-es-un-id")).toBeNull()
    jest.spyOn(console, "error").mockImplementation(() => {})
    mockFindById.mockImplementation(() => {
      throw new Error("sin base")
    })
    expect(await loadPublicListForPage(ID)).toBeNull()
  })
})
