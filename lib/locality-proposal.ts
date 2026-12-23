import { isCityFromStreetName, isCabaBarrio, type PlaceLocationFields } from "@/lib/place-location-display"
import { isInvalidLocalityName, localityFromAddress, splitAddressParts } from "@/lib/locality-name"
import { getCityBySlug } from "@/lib/seo/cities"

export type LocalityProposal =
  | { status: "ok" }
  | { status: "fix"; proposed: string; from: "dirección" | "localidad cargada" }
  | { status: "review"; reason: string }

/**
 * Qué barrio o ciudad corresponde a una ficha mal cargada, sin inventar: sale de la
 * dirección o de la localidad ya cargada. Si no alcanza, queda para revisar a mano.
 */
export function proposeNeighborhood(place: PlaceLocationFields): LocalityProposal {
  const current = place.neighborhood?.trim()
  const fromStreet = isCityFromStreetName(place, current)
  if (!current || (!isInvalidLocalityName(current) && !fromStreet)) return { status: "ok" }

  const address = place.addressText || place.address || ""
  const inCaba = place.province === "caba"
  // La calle (primera parte) no propone barrio: "Palermo 500" no es Palermo.
  const parts = splitAddressParts(address).slice(1)
  const barrio = parts.find((part) => isCabaBarrio(part))
  if (inCaba) {
    if (barrio) return { status: "fix", proposed: barrio, from: "dirección" }
    return { status: "review", reason: "la dirección no dice el barrio de CABA" }
  }

  const city = place.locality ? getCityBySlug(place.locality) : undefined
  const written = localityFromAddress(address)
  if (city && city.slug !== "buenos-aires") {
    if (written && !isCabaBarrio(written) && written !== city.name) {
      return { status: "review", reason: `la dirección dice ${written} y la localidad cargada es ${city.name}` }
    }
    return { status: "fix", proposed: city.name, from: written ? "dirección" : "localidad cargada" }
  }
  if (written && !isCabaBarrio(written)) return { status: "fix", proposed: written, from: "dirección" }
  return { status: "review", reason: "no se puede deducir de la dirección" }
}
