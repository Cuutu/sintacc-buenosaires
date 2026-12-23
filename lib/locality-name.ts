import { LOCALITIES, NEIGHBORHOODS } from "./constants"

/**
 * Nombres de barrio o ciudad: cuáles sirven y cómo sacarlos de una dirección.
 *
 * Antes se buscaba el nombre como texto suelto en toda la dirección, y la calle
 * ganaba: "Av. Corrientes 1669, CABA" quedaba en "Corrientes". Ahora se comparan
 * partes completas ("Salta" sí, "Salta 2949" no) y una calle con número, un código
 * postal o una coordenada nunca son una localidad (auditoría 22/12/2026: 47 fichas).
 */

export function foldLocality(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

const BARRIO_FOLDS = new Set(NEIGHBORHOODS.filter((n) => n !== "Otro").map(foldLocality))
const KNOWN_BY_FOLD = new Map(LOCALITIES.filter((n) => n !== "Otro").map((n) => [foldLocality(n), n]))

/** "9 de Julio", "25 de Mayo", "1° de Mayo": ciudades y barrios que empiezan con número. */
const DATE_NAME_RE =
  /^\d{1,2}[°º]?\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)$/
const COORDINATE_RE = /^-?\d+[.,]\d+$/
const POSTAL_RE = /^(?:[a-z]?\d{4}\s?[a-z]{0,3}\s*)+$/i
/** Las tres letras sueltas del código postal largo: "ACF", "CKF". */
const POSTAL_SUFFIX_RE = /^[A-Z]{3}$/
/** "HMF Mar del Plata": las tres letras pegadas al nombre (no "SAN", "LAS", "LOS", "DEL"). */
const POSTAL_SUFFIX_PREFIX_RE = /^(?!SAN |LAS |LOS |DEL )[A-Z]{3}\s+(?=[A-ZÁÉÍÓÚÑ][a-záéíóúñ])/
const POSTAL_PREFIX_RE = /^[a-z]?\d{4}(?:[a-z]{3})?\s+(?=\S)/i
const STREET_PREFIX_RE = /^(av|avda|avenida|calle|diag|diagonal|pje|pasaje|bv|blvd|bulevar|boulevard|ruta)\.?\s+\S/
/** Zonas que llevan número en el nombre ("Km 8", "Villa 31", "Barrio 140 Viviendas"). */
const NUMBERED_AREA_RE = /^(barrio|b°|villa|km|kilometro)\s/
/** Calle con altura: una palabra y un número de 2 a 5 cifras ("Balcarce 901", "Zavalia 506 Yerba buena"). */
const STREET_NUMBER_RE = /[a-z.)]\s+\d{2,5}(?!\d)/

/** ¿Este valor no puede ser un barrio ni una ciudad? (Vacío no cuenta como inválido.) */
export function isInvalidLocalityName(value?: string | null): boolean {
  const raw = value?.trim()
  if (!raw) return false
  const folded = foldLocality(raw)
  if (DATE_NAME_RE.test(folded)) return false
  if (COORDINATE_RE.test(raw) || POSTAL_RE.test(raw)) return true
  if (/^(CABA|PBA|GBA)$/.test(raw)) return false
  if (POSTAL_SUFFIX_RE.test(raw) || POSTAL_SUFFIX_PREFIX_RE.test(raw)) return true
  if (STREET_PREFIX_RE.test(folded)) return true
  if (NUMBERED_AREA_RE.test(folded)) return false
  return STREET_NUMBER_RE.test(folded)
}

/** Una localidad de nuestra lista que no es barrio de CABA ("Corrientes", "Salta"). */
export function isKnownCityOutsideCaba(value?: string | null): boolean {
  if (!value?.trim()) return false
  const folded = foldLocality(value)
  return KNOWN_BY_FOLD.has(folded) && !BARRIO_FOLDS.has(folded)
}

/** El nombre de nuestra lista, solo si el texto es exactamente ese nombre. */
export function matchKnownLocality(value?: string | null): string | undefined {
  return value ? KNOWN_BY_FOLD.get(foldLocality(value)) : undefined
}

/** "Palermo Soho" o "Belgrano R" son Palermo y Belgrano (solo con barrios de CABA). */
export function matchCabaBarrio(value?: string | null): string | undefined {
  if (!value) return undefined
  const folded = foldLocality(value)
  for (const barrio of NEIGHBORHOODS) {
    if (barrio === "Otro") continue
    const b = foldLocality(barrio)
    if (folded === b || folded.startsWith(`${b} `)) return barrio
  }
  return undefined
}

/** Partes de una dirección, sin código postal: "Balcarce 901 - Salta" → ["Balcarce 901", "Salta"]. */
export function splitAddressParts(address: string): string[] {
  // Sin lookbehind: este archivo va al navegador y Safari viejo no lo entiende.
  return address
    .replace(/(\d)\.\s+/g, "$1, ")
    .split(/,|\s[-–]\s/)
    .map((part) => part.trim().replace(POSTAL_PREFIX_RE, "").replace(POSTAL_SUFFIX_PREFIX_RE, "").trim())
    .filter(Boolean)
}

/**
 * Localidad conocida escrita en la dirección, como parte completa. La primera parte
 * suele ser la calle (y puede llamarse "Salta" o "Corrientes"), así que va última.
 */
export function localityFromAddress(address?: string | null): string | undefined {
  if (!address?.trim()) return undefined
  const [first, ...rest] = splitAddressParts(address)
  for (const part of [...rest, first]) {
    const known = matchKnownLocality(part)
    if (known) return known
  }
  return undefined
}

export type LocalityCandidate = {
  /** "area": barrio o zona. "city": ciudad. "district": partido o departamento. */
  kind: "area" | "city" | "district"
  name?: string | null
}

/**
 * Localidad a partir de los datos con tipo (Google o Mapbox), en orden de preferencia.
 * 1. Una de nuestra lista. Un barrio de CABA no vale si la ciudad es otra conocida
 *    ("Belgrano" en Rosario es Rosario).
 * 2. Una de nuestra lista escrita como parte completa de la dirección, si no vino la ciudad.
 * 3. El primer nombre que pueda ser una localidad.
 */
export function pickLocality(candidates: LocalityCandidate[], address?: string | null): string | undefined {
  const city = candidates
    .filter((c) => c.kind === "city")
    .map((c) => c.name)
    .find((name) => isKnownCityOutsideCaba(name))
  if (city) return matchKnownLocality(city)

  for (const { kind, name } of candidates) {
    const known = matchKnownLocality(name) ?? (kind === "area" ? matchCabaBarrio(name) : undefined)
    if (known) return known
  }

  // Con una ciudad concreta (Villa General Belgrano) la provincia de la dirección no gana.
  const hasOwnCity = candidates.some(
    ({ kind, name }) => kind === "city" && name?.trim() && !/buenos aires|^caba$/.test(foldLocality(name))
  )
  const fromAddress = hasOwnCity ? undefined : localityFromAddress(address)
  if (fromAddress) return fromAddress

  return candidates
    .map((c) => c.name?.trim())
    .find((name) => name && !isInvalidLocalityName(name) && !/^comuna\s+\d+$/i.test(name))
}
