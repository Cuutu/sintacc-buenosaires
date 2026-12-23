import Link from "next/link"
import { PlaceCard } from "@/components/place-card"
import { RepeatedNamesProvider } from "@/components/places/BranchName"
import type { PlaceSEO } from "@/lib/seo/places"
import { placeSeoToCardPlace } from "@/lib/seo/place-for-card"
import { neighborhoodHref } from "@/lib/seo/barrios"
import { CATEGORIES } from "@/lib/seo/cities"
import { getCityCategoryNavLabel } from "@/lib/seo/templates"
import { CategoryIcon } from "@/components/seo/CategoryIcon"

interface PlaceListWithFiltersProps {
  places: PlaceSEO[]
  citySlug: string
  cityName: string
  currentCategory?: string
  topNeighborhoods?: { name: string; count: number }[]
  basePath?: string
  provinceSlug?: string
  provinceName?: string
  /** "compact" en listados largos (hubs nacionales de categoría). */
  cardVariant?: "default" | "compact"
}

export function PlaceListWithFilters({
  places,
  citySlug,
  cityName,
  currentCategory,
  topNeighborhoods = [],
  basePath = "/sin-gluten",
  provinceSlug,
  provinceName,
  cardVariant = "default",
}: PlaceListWithFiltersProps) {
  return (
    // Los lugares van primero: antes había que pasar barrios, "Ver también" y la
    // provincia para llegar a la lista.
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold mb-4">
          {currentCategory
            ? `${CATEGORIES.find((c) => c.slug === currentCategory)?.name ?? currentCategory} en ${cityName}`
            : `Lugares en ${cityName}`}
        </h2>
        {/* Sucursales con el mismo nombre: el barrio al lado del nombre. */}
        <RepeatedNamesProvider names={places.map((p) => p.name)}>
        <div className={cardVariant === "compact" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
          {places.map((p, index) => (
            <PlaceCard
              key={p._id}
              place={placeSeoToCardPlace(p) as Parameters<typeof PlaceCard>[0]["place"]}
              cityName={citySlug ? cityName : undefined}
              variant={cardVariant}
              cityClickAnalytics={{
                city_slug: citySlug,
                position: index + 1,
                source: currentCategory
                  ? `city_category:${currentCategory}`
                  : "city_page",
              }}
            />
          ))}
        </div>
        </RepeatedNamesProvider>
      </section>
      {topNeighborhoods.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Barrios con más opciones sin gluten</h2>
          <div className="flex flex-wrap gap-2">
            {topNeighborhoods.map((n) => (
              <Link
                key={n.name}
                href={neighborhoodHref(citySlug, n.name)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/50 hover:bg-muted text-sm"
              >
                {n.name} ({n.count})
              </Link>
            ))}
          </div>
        </section>
      )}

      {!currentCategory && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Ver también</h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.slug !== "otros").map((cat) => (
              <Link
                key={cat.slug}
                href={citySlug ? `${basePath}/${citySlug}/${cat.slug}` : `/${cat.slug}-sin-gluten`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-sm font-medium"
              >
                <CategoryIcon category={cat.slug} />
                {getCityCategoryNavLabel(citySlug, cat.slug, `${cat.name} sin TACC en ${cityName}`)}
              </Link>
            ))}
          </div>
        </section>
      )}

      {provinceSlug && provinceName && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Toda la provincia</h2>
          <Link
            href={`/sin-gluten/provincia/${provinceSlug}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted text-sm font-medium transition-colors"
          >
            Ver todos los lugares sin TACC en la provincia de {provinceName}
          </Link>
        </section>
      )}

    </div>
  )
}