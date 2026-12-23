/**
 * @jest-environment node
 */
import { NextRequest } from "next/server"
import { buildSlugRedirects, createSlugRedirectLookup, internalOrigin } from "@/lib/seo/place-slug-redirects"

describe("buildSlugRedirects", () => {
  it("lleva cada slug viejo al actual y nunca tapa una ficha viva", () => {
    const places = [
      { slug: "rapanui-recoleta", previousSlugs: ["rapanui-acf", "rapanui-viejo"] },
      { slug: "otra", previousSlugs: ["ficha-viva", "otra"] },
      { slug: "sin-historial" },
    ]
    expect(buildSlugRedirects(places, (s) => s === "ficha-viva")).toEqual({
      "rapanui-acf": "rapanui-recoleta",
      "rapanui-viejo": "rapanui-recoleta",
    })
  })
})

describe("internalOrigin", () => {
  it("detrás del proxy usa http con la propia app y no toca otros hosts", () => {
    expect(internalOrigin("https://localhost:3000")).toBe("http://localhost:3000")
    expect(internalOrigin("http://localhost:3000")).toBe("http://localhost:3000")
    expect(internalOrigin("https://www.celimap.com.ar")).toBe("https://www.celimap.com.ar")
    expect(internalOrigin("https://localhost.ejemplo.com")).toBe("https://localhost.ejemplo.com")
  })
})

describe("createSlugRedirectLookup", () => {
  afterEach(() => jest.useRealTimers())

  it("pide el mapa una vez por minuto y mientras tanto usa la copia", async () => {
    jest.useFakeTimers({ now: 1_000_000 })
    const load = jest.fn(async () => ({ viejo: "nuevo" }))
    const lookup = createSlugRedirectLookup(load)
    expect(await Promise.all([lookup("viejo", "o"), lookup("nuevo", "o")])).toEqual(["nuevo", undefined])
    await lookup("viejo", "o")
    expect(load).toHaveBeenCalledTimes(1)
    jest.setSystemTime(1_061_000)
    expect(await lookup("viejo", "o")).toBe("nuevo")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("si falla no tira error, no insiste en cada visita y conserva la copia", async () => {
    jest.useFakeTimers({ now: 1_000_000 })
    const load = jest.fn().mockRejectedValueOnce(new Error("sin base")).mockResolvedValueOnce({ viejo: "nuevo" }).mockRejectedValue(new Error("x"))
    const lookup = createSlugRedirectLookup(load)
    expect(await lookup("viejo", "o")).toBeUndefined()
    expect(await lookup("viejo", "o")).toBeUndefined()
    expect(load).toHaveBeenCalledTimes(1)
    jest.setSystemTime(1_061_000)
    expect(await lookup("viejo", "o")).toBe("nuevo")
    jest.setSystemTime(1_130_000)
    await lookup("viejo", "o")
    expect(await lookup("viejo", "o")).toBe("nuevo")
  })
})

describe("middleware en /lugar", () => {
  it("redirige con destino y query; la ficha actual pasa de largo", async () => {
    const original = global.fetch
    global.fetch = jest.fn(async () => new Response(JSON.stringify({ viejo: "nuevo" }))) as never
    try {
      const { middleware } = await import("@/middleware")
      const old = await middleware(new NextRequest("https://www.celimap.com.ar/lugar/viejo?utm_source=x"))
      expect(old.status).toBe(308)
      expect(old.headers.get("location")).toBe("https://www.celimap.com.ar/lugar/nuevo?utm_source=x")
      const current = await middleware(new NextRequest("https://www.celimap.com.ar/lugar/nuevo"))
      expect(current.headers.get("x-middleware-next")).toBe("1")
    } finally {
      global.fetch = original
    }
  })
})
