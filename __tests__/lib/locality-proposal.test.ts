import { proposeNeighborhood } from "@/lib/locality-proposal"

const p = (neighborhood: string, address: string, province: string, locality: string) =>
  proposeNeighborhood({ neighborhood, address, province, locality })

describe("proposeNeighborhood", () => {
  it("no toca lo que está bien", () => {
    expect(p("Palermo", "Thames 1, Palermo, Buenos Aires", "caba", "buenos-aires")).toEqual({ status: "ok" })
    expect(p("Corrientes", "Junín 1200, Corrientes", "corrientes", "corrientes")).toEqual({ status: "ok" })
  })

  it("propone la ciudad fuera de CABA", () => {
    expect(p("Balcarce 901", "Balcarce 901 - Salta", "salta", "salta")).toMatchObject({ status: "fix", proposed: "Salta" })
    expect(
      p("AVW La Plata", "Av. 51 476, B1900AVW La Plata, Provincia de Buenos Aires", "buenos-aires", "la-plata")
    ).toMatchObject({ status: "fix", proposed: "La Plata" })
  })

  it("en CABA solo propone un barrio escrito en la dirección", () => {
    expect(
      p("Corrientes", "Avenida Corrientes 1743, San Nicolás, Buenos Aires, C1042, Argentina", "caba", "buenos-aires")
    ).toMatchObject({ status: "fix", proposed: "San Nicolás" })
    expect(p("ACF", "Uruguay 1284, C1016 ACF, Buenos Aires", "caba", "buenos-aires")).toMatchObject({ status: "review" })
  })

  it("si la dirección y la localidad no coinciden, a revisar", () => {
    expect(p("Mitre 100", "Mitre 100, Rosario", "salta", "salta")).toMatchObject({ status: "review" })
  })
})
