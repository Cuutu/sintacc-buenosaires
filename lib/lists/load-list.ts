import mongoose from "mongoose"
import connectDB from "@/lib/mongodb"
import { isPublicListVisibility } from "@/lib/lists/access"
import { LIST_VISIBLE_PLACES_MATCH } from "@/lib/lists/card-places"
import { serializeListForCommunity } from "@/lib/lists/serialize"
import { PUBLIC_PLACE_LIST_SELECT } from "@/lib/places-public-select"
import { getReviewStatsFor } from "@/lib/review-stats-index"
import { List } from "@/models/List"
import "@/models/Place"
import "@/models/User"

/**
 * Lista con sus lugares publicados y solo campos públicos de cada uno. Trae también
 * datos de la dueña (token): antes de mandarla, pasarla por lib/lists/serialize.
 */
export async function loadListWithPlaces(id: string) {
  await connectDB()
  const raw = await List.findById(id)
    .select("+privateAccessToken")
    .populate("createdBy", "name image")
    .populate({ path: "placeIds", select: PUBLIC_PLACE_LIST_SELECT, match: LIST_VISIBLE_PLACES_MATCH })
    .lean()
  if (!raw) return null

  const places = ((raw.placeIds ?? []) as unknown as Array<{ _id: { toString(): string } } | null>).filter(
    (place): place is { _id: { toString(): string } } => Boolean(place)
  )
  const stats = await getReviewStatsFor(places.map((place) => place._id))
  return {
    ...raw,
    placeIds: places.map((place) => ({ ...place, stats: stats.get(place._id.toString()) })),
    placesCount: places.length,
  }
}

/**
 * La lista para el HTML de /listas/[id]: lo mismo que responde /api/lists/[id] a
 * alguien sin sesión. Privada, inexistente o con error → null, y no queda ningún
 * dato en el HTML (la dueña la carga después, con su sesión).
 */
export async function loadPublicListForPage(id: string): Promise<Record<string, unknown> | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) return null
  try {
    const list = await loadListWithPlaces(id)
    if (!list || !isPublicListVisibility(list.visibility, list.isPublic)) return null
    // Ids y fechas a texto: va como prop de un componente cliente.
    return JSON.parse(JSON.stringify(serializeListForCommunity(list as never)))
  } catch (error) {
    console.error("[listas] No se pudo cargar la lista en el servidor:", error)
    return null
  }
}
