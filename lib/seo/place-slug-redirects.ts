/**
 * Slugs viejos de fichas → slug actual, para el middleware (sin Mongo ni React).
 *
 * La ficha ya redirige con permanentRedirect, pero /lugar/[id] es ISR y Next 14.2 no
 * guarda el header Location en la caché: la primera visita redirigía bien y las
 * siguientes recibían un 308 sin destino, que Google toma como error (23/12/2026).
 * Por eso se resuelve antes de llegar a la página. Si esto falla, atiende la ficha.
 */
export type SlugRedirects = Record<string, string>

export const SLUG_REDIRECTS_PATH = "/api/places/redirects"

const FRESH_MS = 60_000
const TIMEOUT_MS = 1500

/**
 * Origen para que la app se consulte a sí misma. Detrás de Caddy, nextUrl.origin es
 * https://localhost:3000 (toma X-Forwarded-Proto), pero ahí la app solo habla http.
 */
export function internalOrigin(origin: string): string {
  return origin.replace(/^https:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=:|$)/, "http://$1")
}

/** Mapa a partir de los lugares publicados. Un slug en uso nunca redirige. */
export function buildSlugRedirects(
  places: { slug?: string | null; previousSlugs?: string[] | null }[],
  isLive: (slug: string) => boolean
): SlugRedirects {
  const redirects: SlugRedirects = {}
  for (const { slug, previousSlugs } of places) {
    if (!slug) continue
    for (const old of previousSlugs ?? []) {
      if (old && old !== slug && !isLive(old)) redirects[old] ??= slug
    }
  }
  return redirects
}

/** Copia en memoria del mapa: se pide como mucho una vez por minuto y nunca tira error. */
export function createSlugRedirectLookup(load: (origin: string, signal: AbortSignal) => Promise<SlugRedirects>) {
  let current: Map<string, string> | null = null
  let checkedAt = 0
  let pending: Promise<void> | null = null

  function refresh(origin: string): Promise<void> {
    pending ??= load(origin, AbortSignal.timeout(TIMEOUT_MS))
      .then((redirects) => {
        current = new Map(Object.entries(redirects))
      })
      .catch(() => {})
      .finally(() => {
        // También si falló: no insistir en cada visita.
        checkedAt = Date.now()
        pending = null
      })
    return pending
  }

  return async function lookup(slug: string, origin: string): Promise<string | undefined> {
    if (Date.now() - checkedAt > FRESH_MS) {
      const done = refresh(origin)
      // Solo espera la primera vez; después usa la copia y actualiza de fondo.
      if (!current) await done
    }
    return current?.get(slug)
  }
}
