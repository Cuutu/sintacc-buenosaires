import { ListDetail } from "@/components/lists/ListDetail"
import type { ListWithDetails } from "@/components/lists/ListCard"
import { loadPublicListForPage } from "@/lib/lists/load-list"

// Sin caché a propósito: una lista que pasa a privada deja de estar en el HTML al instante.
export const dynamic = "force-dynamic"

export default async function ListaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Solo listas públicas. Las privadas las pide el navegador, con la sesión de la dueña.
  const initialList = (await loadPublicListForPage(id)) as ListWithDetails | null
  return <ListDetail key={id} id={id} initialList={initialList} />
}
