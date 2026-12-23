import { foldLocality, pickLocality, type LocalityCandidate } from "@/lib/locality-name"

export interface GooglePlacePrediction {
  placeId: string
  text: string
  mainText?: string
  secondaryText?: string
}

export interface GooglePlaceDetails {
  placeId: string
  name?: string
  address: string
  lat: number
  lng: number
  neighborhood?: string
}

interface GoogleAddressComponent {
  longText?: string
  shortText?: string
  types?: string[]
}

interface GoogleAutocompleteSuggestion {
  placePrediction?: {
    placeId?: string
    text?: { text?: string }
    structuredFormat?: {
      mainText?: { text?: string }
      secondaryText?: { text?: string }
    }
  }
}

interface GooglePlaceDetailsResponse {
  id?: string
  displayName?: { text?: string }
  formattedAddress?: string
  location?: {
    latitude?: number
    longitude?: number
  }
  addressComponents?: GoogleAddressComponent[]
}

export function getGoogleMapsApiKey(): string | null {
  return (
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    null
  )
}

export function normalizeGooglePredictions(
  suggestions: GoogleAutocompleteSuggestion[] = []
): GooglePlacePrediction[] {
  return suggestions.reduce<GooglePlacePrediction[]>((items, suggestion) => {
    const prediction = suggestion.placePrediction
    const placeId = prediction?.placeId
    const text = prediction?.text?.text
    if (!placeId || !text) return items

    items.push({
      placeId,
      text,
      mainText: prediction.structuredFormat?.mainText?.text,
      secondaryText: prediction.structuredFormat?.secondaryText?.text,
    })
    return items
  }, [])
}

export function normalizeGooglePlaceDetails(
  place: GooglePlaceDetailsResponse
): GooglePlaceDetails | null {
  const lat = place.location?.latitude
  const lng = place.location?.longitude
  const address = place.formattedAddress
  const placeId = place.id

  if (!placeId || !address || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }

  return {
    placeId,
    name: place.displayName?.text,
    address,
    lat: lat as number,
    lng: lng as number,
    neighborhood: extractLocalityFromGoogle(place.addressComponents, address),
  }
}

const GOOGLE_AREA_TYPES = ["neighborhood", "sublocality", "sublocality_level_1"]

/** Barrio o ciudad según los componentes con tipo de Google; la calle nunca cuenta (lib/locality-name.ts). */
export function extractLocalityFromGoogle(
  components: GoogleAddressComponent[] = [],
  fallbackText = ""
): string | undefined {
  const nameOf = (type: string) => components.find((item) => item.types?.includes(type))?.longText?.trim()
  const province = nameOf("administrative_area_level_1")
  const district = nameOf("administrative_area_level_2")
  // El partido solo sirve como zona conocida en Buenos Aires (Olivos → Vicente López).
  const inBuenosAires = foldLocality(province ?? "").includes("buenos aires")

  const typed: LocalityCandidate[] = [
    ...GOOGLE_AREA_TYPES.map((type) => ({ kind: "area" as const, name: nameOf(type) })),
    { kind: "city", name: nameOf("locality") },
  ]
  if (inBuenosAires) typed.push({ kind: "district", name: district })

  return pickLocality(typed, fallbackText) ?? pickLocality([
    { kind: "district", name: district },
    { kind: "district", name: province },
  ])
}
