import { extractLocalityFromGoogle } from "@/lib/google-places"
import { extractLocality } from "@/lib/geocode"
import { isInvalidLocalityName, localityFromAddress, splitAddressParts } from "@/lib/locality-name"
import { displayableNeighborhoods, formatPlaceAreaLine, getCanonicalPlaceArea } from "@/lib/place-location-display"

const g = (longText: string, ...types: string[]) => ({ longText, shortText: longText, types })

describe("localidad desde Google", () => {
  it("Av. Corrientes en CABA no es la ciudad de Corrientes", () => {
    const components = [
      g("1669", "street_number"),
      g("Avenida Corrientes", "route"),
      g("San Nicolás", "sublocality_level_1", "sublocality"),
      g("Buenos Aires", "locality"),
      g("Ciudad Autónoma de Buenos Aires", "administrative_area_level_1"),
    ]
    expect(extractLocalityFromGoogle(components, "Av. Corrientes 1669, C1042AAC Cdad. Autónoma de Buenos Aires")).toBe(
      "San Nicolás"
    )
  })

  it("Corrientes capital sí es Corrientes", () => {
    const components = [
      g("Junín", "route"),
      g("Corrientes", "locality"),
      g("Corrientes", "administrative_area_level_1"),
    ]
    expect(extractLocalityFromGoogle(components, "Junín 1200, W3400 Corrientes")).toBe("Corrientes")
  })

  it("una calle con nombre de barrio no gana sobre la ciudad", () => {
    const components = [g("Belgrano", "route"), g("Tandil", "locality"), g("Provincia de Buenos Aires", "administrative_area_level_1")]
    expect(extractLocalityFromGoogle(components, "Gral. Belgrano 500, Tandil")).toBe("Tandil")
  })

  it("un barrio Belgrano en Rosario es Rosario", () => {
    expect(extractLocalityFromGoogle([g("Belgrano", "neighborhood"), g("Rosario", "locality")], "")).toBe("Rosario")
  })

  it("Palermo Soho sigue siendo Palermo y Olivos, Vicente López", () => {
    expect(extractLocalityFromGoogle([g("Palermo Soho", "neighborhood"), g("Buenos Aires", "locality")], "")).toBe("Palermo")
    expect(
      extractLocalityFromGoogle(
        [
          g("Olivos", "locality"),
          g("Vicente López", "administrative_area_level_2"),
          g("Provincia de Buenos Aires", "administrative_area_level_1"),
        ],
        ""
      )
    ).toBe("Vicente López")
  })

  it("Villa General Belgrano no es Belgrano ni Córdoba capital", () => {
    const components = [g("Villa General Belgrano", "locality"), g("Córdoba", "administrative_area_level_1")]
    expect(extractLocalityFromGoogle(components, "Av. San Martín 10, X5194 Villa General Belgrano, Córdoba")).toBe(
      "Villa General Belgrano"
    )
  })
})

describe("localidad desde Mapbox", () => {
  it("usa el contexto y no la calle", () => {
    expect(
      extractLocality("Avenida Corrientes 1743, San Nicolás, Buenos Aires, C1042, Argentina", [
        { id: "neighborhood.1", text: "San Nicolás" },
        { id: "place.2", text: "Buenos Aires" },
      ])
    ).toBe("San Nicolás")
  })

  it("sin contexto compara partes completas de la dirección", () => {
    expect(extractLocality("Salta 2949, Rosario, Santa Fe")).toBe("Rosario")
    expect(extractLocality("Salta 2949")).toBeUndefined()
  })
})

describe("dirección escrita a mano", () => {
  it("separa por coma, guion y código postal", () => {
    expect(localityFromAddress("Balcarce 901 - Salta")).toBe("Salta")
    expect(localityFromAddress("Castelli 2720, B7600HMF Mar del Plata, Provincia de Buenos Aires")).toBe("Mar del Plata")
    expect(localityFromAddress("Rivadavia 3580. Mar del Plata")).toBe("Mar del Plata")
    expect(splitAddressParts("Uruguay 1284, C1016 ACF, Buenos Aires")).toEqual(["Uruguay 1284", "ACF", "Buenos Aires"])
  })
})

describe("isInvalidLocalityName", () => {
  it.each([
    "Balcarce 901",
    "Junin 155",
    "Paula Albarracín de Sarmiento 517 (S)",
    "Rivadavia 3580. Mar del Plata",
    "Zavalia 506 Yerba buena",
    "Diag. 9 de Julio 95",
    "Av. los Caudillos",
    "C1426DAD",
    "1425",
    "ACF",
    "HMF Mar del Plata",
    "-65.2080000",
  ])("rechaza %s", (value) => expect(isInvalidLocalityName(value)).toBe(true))

  it.each([
    "9 de Julio",
    "25 de Mayo",
    "1 de Mayo",
    "Palermo",
    "CABA",
    "San Juan",
    "SAN Juan",
    "Km 8",
    "Villa 31",
    "Los Boulevares",
    "Avellaneda",
    "Diagonal",
    "Callejones",
    "",
  ])("acepta %s", (value) => expect(isInvalidLocalityName(value)).toBe(false))
})

describe("protección al mostrar", () => {
  const ficha = (neighborhood: string, address: string, province: string, locality: string) => ({
    neighborhood,
    address,
    province,
    locality,
  })

  it("usa la ciudad cuando el barrio es una calle o un código postal", () => {
    expect(getCanonicalPlaceArea(ficha("Balcarce 901", "Balcarce 901 - Salta", "salta", "salta"))).toBe("Salta")
    expect(
      getCanonicalPlaceArea(
        ficha("HMF Mar del Plata", "Castelli 2720, B7600HMF Mar del Plata, Provincia de Buenos Aires", "buenos-aires", "mar-del-plata")
      )
    ).toBe("Mar del Plata")
  })

  it("no muestra ACF ni Corrientes en CABA", () => {
    expect(formatPlaceAreaLine(ficha("ACF", "Uruguay 1284, C1016 ACF, Buenos Aires", "caba", "buenos-aires"))).not.toContain("ACF")
    const corrientes = ficha("Corrientes", "Avenida Corrientes 1743, San Nicolás, Buenos Aires, C1042, Argentina", "caba", "buenos-aires")
    expect(getCanonicalPlaceArea(corrientes)).toBe("San Nicolás")
  })

  it("Corrientes capital y 9 de Julio quedan igual", () => {
    expect(getCanonicalPlaceArea(ficha("Corrientes", "Junín 1200, Corrientes", "corrientes", "corrientes"))).toBe("Corrientes")
    expect(getCanonicalPlaceArea(ficha("9 de Julio", "Mitre 100, 9 de Julio", "buenos-aires", "9-de-julio"))).toBe("9 de Julio")
  })

  it("los barrios de una ciudad salen sin valores rotos", () => {
    const rows = ["Palermo", "Corrientes", "ACF", null, "Otro", "Provincia de Buenos Aires", "Bartolomé Mitre 4400"].map(
      (name) => ({ name, count: 1 })
    )
    expect(displayableNeighborhoods(rows, "buenos-aires").map((r) => r.name)).toEqual(["Palermo"])
  })
})
