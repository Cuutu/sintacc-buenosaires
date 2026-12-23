import { CATEGORIES, CITIES, getCityBySlug } from "@/lib/seo/cities"
import { getProvinceBySlug } from "@/lib/seo/provinces"
import {
  getCityTitle,
  isAbsoluteCityTitle,
  getCityDescription,
  getCityH1,
  getCategoryTitle,
  getCategoryDescription,
  getCategoryH1,
  getCategoryIntro,
  getSEOTextBlock,
  getProvinceCategoryDescription,
  getCityCategoryNavLabel,
  getArgentinaLandingTitle,
  getArgentinaLandingDescription,
} from "@/lib/seo/templates"
import { decideCityPageIndexing } from "@/lib/seo/indexing-rules"

const laPlata = getCityBySlug("la-plata")!
const cordoba = getCityBySlug("cordoba")!

describe("getCityTitle / getCityDescription", () => {
  const laPlataLive = { total: 8, dedicatedGf: 6, gfOptions: 2 }

  it("La Plata hub: título y descripción con los números cargados; H1 corto", () => {
    const title = getCityTitle(laPlata, laPlataLive)
    const description = getCityDescription(laPlata, laPlataLive)
    const h1 = getCityH1(laPlata, laPlataLive)
    expect(title).toBe("Dónde comer sin TACC en La Plata: 8 lugares en el mapa")
    expect(isAbsoluteCityTitle(laPlata, laPlataLive)).toBe(true)
    expect(h1).toBe("Lugares sin TACC en La Plata")
    expect(title).not.toContain("| CeliMap")
    expect(title.length).toBeLessThanOrEqual(60)
    expect(description).toBe(
      "8 lugares sin TACC en La Plata, City Bell y Gonnet: 6 figuran como 100% sin TACC y 2 con opciones. Restaurantes, panaderías, pizzas y cafés."
    )
    expect(description).not.toMatch(/verificado/i)
    expect(description).not.toMatch(/certificado/i)
    expect(description).not.toMatch(/100%\s*libres de gluten/i)
    expect(description).not.toMatch(/100%\s*seguro/i)
  })

  it("stats.total 0 no usa copy rico de inventario", () => {
    const title = getCityTitle(laPlata, { total: 0, dedicatedGf: 0, gfOptions: 0 })
    const description = getCityDescription(laPlata)
    expect(title).toBe("Lugares sin TACC en La Plata — Guía para celíacos")
    expect(isAbsoluteCityTitle(laPlata, { total: 0, dedicatedGf: 0, gfOptions: 0 })).toBe(false)
    expect(title).not.toMatch(/Dónde comer/i)
    expect(description).toMatch(/Todavía no hay lugares aprobados/)
    expect(description).not.toContain("8")
    expect(description).not.toMatch(/mapa y recomendaciones/i)
  })

  it("Córdoba hub: capital en el título y el H1; números cargados", () => {
    const stats = { total: 12, dedicatedGf: 3, gfOptions: 4 }
    const title = getCityTitle(cordoba, stats)
    const description = getCityDescription(cordoba, stats)
    expect(title).toBe("Dónde comer sin TACC en Córdoba capital: 12 lugares")
    expect(getCityH1(cordoba, stats)).toBe("Dónde comer sin TACC en Córdoba capital")
    expect(title).not.toContain("| CeliMap")
    expect(description).toBe(
      "12 lugares sin TACC en Córdoba capital: 3 figuran como 100% sin TACC y 4 con opciones. Panaderías, restaurantes, cafés y tiendas en el mapa."
    )
    expect(description).not.toMatch(/100%\s*libres de gluten/i)
    expect(description).not.toContain("La Plata")
    expect(description).not.toMatch(/(^|[^0-9])8([^0-9]|$)/)
  })

  it("con los números de hoy entran en Google y no inventan clasificaciones", () => {
    const today = [
      ["la-plata", { total: 43, dedicatedGf: 18, gfOptions: 25 }],
      ["buenos-aires", { total: 587, dedicatedGf: 113, gfOptions: 474 }],
      ["cordoba", { total: 57, dedicatedGf: 35, gfOptions: 22 }],
    ] as const
    for (const [slug, stats] of today) {
      expect(getCityTitle(getCityBySlug(slug)!, stats).length).toBeLessThanOrEqual(60)
      expect(getCityDescription(getCityBySlug(slug)!, stats).length).toBeLessThanOrEqual(160)
    }
    expect(getCityDescription(cordoba, { total: 1, dedicatedGf: 0, gfOptions: 0 })).toBe(
      "1 lugar sin TACC en Córdoba capital. Panaderías, restaurantes, cafés y tiendas en el mapa."
    )
  })

  it("ciudad de nombre largo no hereda copy de La Plata ni | CeliMap", () => {
    const smt = getCityBySlug("san-miguel-de-tucuman")!
    const stats = { total: 4, dedicatedGf: 1, gfOptions: 1 }
    const title = getCityTitle(smt, stats)
    expect(title).toContain("San Miguel de Tucumán")
    expect(title).toMatch(/sin TACC/)
    expect(title).not.toContain("| CeliMap")
    expect(title).not.toContain("La Plata")
    expect(title).not.toBe("Lugares sin TACC en La Plata: mapa y guía")
    expect(getCityH1(smt, stats)).toBe(title)
    expect(getCityDescription(smt, stats)).not.toContain("La Plata")
  })

  it("ciudades sin override de H1 siguen el title", () => {
    const stats = { total: 12, dedicatedGf: 3, gfOptions: 4 }
    const mendoza = getCityBySlug("mendoza")!
    expect(getCityH1(mendoza, stats)).toBe(getCityTitle(mendoza, stats))
  })
})

describe("T4 no toca indexación", () => {
  it("decideCityPageIndexing(0, rosario) sigue noindex", () => {
    expect(decideCityPageIndexing(0, "rosario")).toBe("noindex")
    expect(decideCityPageIndexing(0, "san-miguel-de-tucuman")).toBe("noindex")
  })
})

describe("P1 copy: Argentina, categorías nacionales y spokes", () => {
  const ba = getCityBySlug("buenos-aires")!
  const laPlata = getCityBySlug("la-plata")!
  const cordoba = getCityBySlug("cordoba")!

  it("hub nacional: title/H1 sin TACC; description pedida; sin | CeliMap", () => {
    expect(getArgentinaLandingTitle()).toBe("Lugares sin TACC en Argentina")
    expect(getArgentinaLandingTitle()).not.toContain("| CeliMap")
    expect(getArgentinaLandingDescription()).toBe(
      "Listado y mapa de lugares con opciones sin TACC en Argentina: restaurantes, panaderías, cafés y más. Datos de la comunidad CeliMap."
    )
    expect(getArgentinaLandingDescription()).not.toMatch(/100%\s*libres de gluten/i)
    expect(getArgentinaLandingDescription()).not.toMatch(/verificado/i)
  })

  it("restaurantes AR: title/H1/meta; cafés y bares nacionales con sin TACC", () => {
    expect(getCategoryTitle(null, "restaurantes")).toBe("Restaurantes sin TACC en Argentina")
    expect(getCategoryH1(null, "restaurantes")).toBe("Restaurantes sin TACC en Argentina")
    expect(getCategoryDescription(null, "restaurantes")).toBe(
      "Encontrá restaurantes con opciones sin TACC / sin gluten en Argentina. Mapa y fichas colaborativas en CeliMap."
    )
    expect(getCategoryIntro(null, "restaurantes", 12)).toContain("12")
    expect(getCategoryTitle(null, "cafes")).toBe("Cafés sin TACC en Argentina")
    expect(getCategoryH1(null, "cafes")).toBe("Cafés sin TACC en Argentina")
    expect(getCategoryDescription(null, "cafes")).toBe(
      "Cafés y cafeterías con opciones sin TACC en Argentina. Explorá el mapa CeliMap y filtrá por ciudad."
    )
    expect(getCategoryIntro(null, "cafes", 7)).toContain("7")
    expect(getCategoryTitle(null, "bares")).toBe("Bares sin TACC en Argentina")
    expect(getCategoryH1(null, "bares")).toBe("Bares sin TACC en Argentina")
    expect(getCategoryDescription(null, "bares")).toBe(
      "Bares con opciones sin TACC en Argentina. Mapa colaborativo CeliMap."
    )
    expect(getCategoryTitle(null, "heladerias")).toBe("Heladerías sin gluten en Argentina")
  })

  it("panaderías AR: title/H1/meta", () => {
    expect(getCategoryTitle(null, "panaderias")).toBe("Panaderías sin TACC en Argentina")
    expect(getCategoryH1(null, "panaderias")).toBe("Panaderías sin TACC en Argentina")
    expect(getCategoryDescription(null, "panaderias")).toBe(
      "Panaderías con opciones sin TACC en Argentina. Explorá el mapa CeliMap y filtrá por ciudad."
    )
  })

  it("spoke CABA restaurantes y cafés: title con CABA+Buenos Aires; H1 CABA; intro con el total y sin jerga interna", () => {
    expect(getCategoryTitle(ba, "restaurantes")).toBe(
      "Restaurantes sin TACC en CABA (Buenos Aires)"
    )
    expect(getCategoryH1(ba, "restaurantes")).toBe("Restaurantes sin TACC en CABA")
    expect(getCategoryDescription(ba, "restaurantes")).toBe(
      "Restaurantes con opciones sin TACC en CABA. Fichas y mapa colaborativo CeliMap para celíacos en Buenos Aires."
    )
    expect(getCategoryTitle(ba, "cafes")).toBe("Cafés sin TACC en CABA (Buenos Aires)")
    expect(getCategoryH1(ba, "cafes")).toBe("Cafés sin TACC en CABA")
    expect(getCategoryDescription(ba, "cafes")).toBe(
      "Cafés con opciones sin TACC en CABA. Fichas y mapa colaborativo CeliMap."
    )
    const introRest = getCategoryIntro(ba, "restaurantes", 9)
    const introCafe = getCategoryIntro(ba, "cafes", 3)
    expect(introRest).toBe(
      "9 restaurantes con opciones sin TACC en la Ciudad de Buenos Aires, según datos de CeliMap. Confirmá siempre en el local."
    )
    expect(introCafe).toMatch(/^3 cafés .*Ciudad de Buenos Aires/)
    expect(introRest).not.toMatch(/\/caba/)
    expect(getCategoryTitle(ba, "restaurantes")).not.toContain("| CeliMap")
  })

  it("spoke La Plata restaurantes/panaderías/cafés descanibalizan vs hub", () => {
    expect(getCategoryTitle(laPlata, "restaurantes")).toBe("Restaurantes sin TACC en La Plata")
    expect(getCategoryH1(laPlata, "restaurantes")).toBe("Restaurantes sin TACC en La Plata")
    expect(getCategoryDescription(laPlata, "restaurantes")).toBe(
      "Restaurantes con opciones sin TACC en La Plata. Listado y mapa en CeliMap, con datos de la comunidad."
    )
    expect(getCategoryTitle(laPlata, "panaderias")).toBe("Panaderías sin TACC en La Plata")
    expect(getCategoryH1(laPlata, "panaderias")).toBe("Panaderías sin TACC en La Plata")
    expect(getCategoryDescription(laPlata, "panaderias")).toBe(
      "Panaderías con opciones sin TACC en La Plata. Listado y mapa en CeliMap, con datos de la comunidad."
    )
    expect(getCategoryIntro(laPlata, "panaderias", 4)).toContain("4")
    expect(getCategoryTitle(laPlata, "cafes")).toBe("Cafés sin TACC en La Plata")
    expect(getCategoryH1(laPlata, "cafes")).toBe("Cafés sin TACC en La Plata")
    expect(getCategoryDescription(laPlata, "cafes")).toBe(
      "Cafés con opciones sin TACC en La Plata. Listado y mapa en CeliMap."
    )
    expect(getCityCategoryNavLabel("la-plata", "restaurantes", "Restaurantes sin gluten")).toBe(
      "Restaurantes sin TACC en La Plata"
    )
    expect(getCityCategoryNavLabel("la-plata", "panaderias", "Panaderías sin gluten")).toBe(
      "Panaderías sin TACC en La Plata"
    )
    expect(getCityCategoryNavLabel("la-plata", "cafes", "Cafés sin gluten")).toBe(
      "Cafés sin TACC en La Plata"
    )
  })

  it("BA hub dice CABA y los números cargados; anchors CABA; Córdoba spokes sin TACC", () => {
    const baStats = { total: 20, dedicatedGf: 4, gfOptions: 6 }
    expect(getCityDescription(ba, baStats)).toBe(
      "20 lugares sin TACC en la Ciudad de Buenos Aires: 4 figuran como 100% sin TACC y 6 con opciones. Buscá en Palermo, Caballito, Belgrano y más barrios."
    )
    expect(getCityDescription(ba, baStats)).not.toMatch(/100%\s*libres de gluten/i)
    expect(getCityTitle(ba, baStats)).toBe("Dónde comer sin TACC en CABA: 20 lugares por barrio")
    expect(getCityH1(ba, baStats)).toBe("Dónde comer sin TACC en CABA")
    expect(getCityTitle(ba, baStats)).not.toContain("| CeliMap")
    expect(getCityCategoryNavLabel("buenos-aires", "restaurantes", "x")).toBe(
      "Restaurantes sin TACC en CABA"
    )
    expect(getCityCategoryNavLabel("buenos-aires", "panaderias", "x")).toBe(
      "Panaderías sin TACC en CABA"
    )
    expect(getCityCategoryNavLabel("buenos-aires", "cafes", "x")).toBe("Cafés sin TACC en CABA")
    expect(getCategoryTitle(cordoba, "restaurantes")).toBe("Restaurantes sin TACC en Córdoba")
    expect(getCategoryH1(cordoba, "restaurantes")).toBe("Restaurantes sin TACC en Córdoba")
    expect(getCategoryDescription(cordoba, "restaurantes")).toBe(
      "Restaurantes con opciones sin TACC en Córdoba. Listado y mapa CeliMap."
    )
    expect(getCategoryTitle(cordoba, "cafes")).toBe("Cafés sin TACC en Córdoba")
    expect(getCategoryH1(cordoba, "cafes")).toBe("Cafés sin TACC en Córdoba")
    expect(getCategoryDescription(cordoba, "cafes")).toBe(
      "Cafés con opciones sin TACC en Córdoba. Listado y mapa CeliMap."
    )
  })

  it("otras ciudades/categorías no heredan copy CABA ni La Plata", () => {
    expect(getCategoryTitle(cordoba, "panaderias")).toBe("Panaderías sin gluten en Córdoba")
    // Las de CABA dicen "sin TACC" y "CABA": reciben las visitas de /provincia/caba/<categoría>.
    expect(getCategoryTitle(ba, "panaderias")).toBe("Panaderías sin TACC en CABA (Buenos Aires)")
    expect(getCategoryTitle(ba, "heladerias")).toBe("Heladerías sin TACC en CABA (Buenos Aires)")
    const mendoza = getCityBySlug("mendoza")!
    expect(getCategoryTitle(mendoza, "restaurantes")).toBe("Restaurantes sin gluten en Mendoza")
    expect(getCategoryH1(mendoza, "restaurantes")).toBe(getCategoryTitle(mendoza, "restaurantes"))
  })
})

describe("textos visibles de categoría", () => {
  it("la intro no muestra jerga interna (slug, hub) en ninguna ciudad", () => {
    for (const city of CITIES) {
      for (const cat of CATEGORIES) {
        expect(getCategoryIntro(city, cat.slug, 5)).not.toMatch(/\b(slug|hub)\b/i)
      }
    }
  })

  it("el bloque de categoría cuenta la categoría y no la ciudad", () => {
    const ba = getCityBySlug("buenos-aires")!
    const block = getSEOTextBlock(ba, "heladerias", { total: 4, dedicatedGf: 113, gfOptions: 474 })
    expect(block).toContain("En esta página ves 4 heladerías")
  })

  it("CABA no es una provincia en la descripción; las demás sí", () => {
    const caba = getProvinceCategoryDescription(getProvinceBySlug("caba")!, "heladerias", 4)
    expect(caba).toContain("4 heladerías sin TACC en la Ciudad de Buenos Aires.")
    expect(caba).not.toMatch(/provincia/i)
    const cordoba = getProvinceCategoryDescription(getProvinceBySlug("cordoba")!, "heladerias", 4)
    expect(cordoba).toContain("en la provincia de Córdoba.")
  })
})
