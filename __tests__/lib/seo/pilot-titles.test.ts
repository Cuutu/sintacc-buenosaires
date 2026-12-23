/**
 * @jest-environment node
 */
import { buildPlaceMetadata, buildPlaceTitle, type PlaceMetadataInput } from "@/lib/seo/place-metadata"
import { PLACE_PILOT_COPY, placePilotCopy } from "@/lib/seo/pilot-titles"

const HOURS = PLACE_PILOT_COPY["la-bocheria-colegiales"].when.hours!
const bocheria: PlaceMetadataInput = {
  slug: "la-bocheria-colegiales",
  name: "La Bochería",
  type: "restaurant",
  neighborhood: "Colegiales",
  address: "Vidal 1418",
  safetyLevel: "gf_options",
  tags: [],
  // Como está en la base: saltos de línea y tildes rotas.
  openingHours: HOURS.replace(/ (?=Martes|Jueves|Domingo)/g, "\n").replace("Miércoles", "MiÃ©rcoles").replace("Sábado", "SÃ¡bado"),
}

describe("títulos de prueba en 10 fichas", () => {
  it("usa el texto escrito, sin la marca, mientras la ficha coincida", () => {
    const meta = buildPlaceMetadata(bocheria)
    expect(meta.title).toEqual({ absolute: "La Bochería, Colegiales: opciones sin TACC y horarios" })
    expect(meta.description).toContain("Miércoles a viernes desde las 16 h")
    expect(meta.openGraph?.title).toBe("La Bochería, Colegiales: opciones sin TACC y horarios")
  })

  it.each([
    ["dirección", { address: "Otra calle 10" }],
    ["horario", { openingHours: "Lunes a domingo 10 a 20" }],
    ["clasificación", { safetyLevel: "dedicated_gf" as const }],
    ["riesgo", { safetyLevel: "cross_contamination_risk" as const }],
  ])("si cambia %s vuelve al texto automático", (_, change) => {
    const place = { ...bocheria, ...change }
    expect(placePilotCopy(place)).toBeNull()
    expect(buildPlaceMetadata(place).title).toBe(buildPlaceTitle(place))
  })

  it("las demás fichas no cambian", () => {
    expect(buildPlaceMetadata({ ...bocheria, slug: "otra" }).title).toBe(buildPlaceTitle(bocheria))
  })

  it("son 10, entran en Google y solo dicen 100% en la que figura así", () => {
    const all = Object.values(PLACE_PILOT_COPY)
    expect(all).toHaveLength(10)
    for (const { title, description, when } of all) {
      expect(title.length).toBeLessThanOrEqual(62)
      expect(description.length).toBeLessThanOrEqual(160)
      expect(`${title} ${description}`.includes("100%")).toBe(when.safety === "dedicated_gf")
    }
  })
})
