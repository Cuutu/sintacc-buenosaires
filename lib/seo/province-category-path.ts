/**
 * CABA es una provincia de una sola ciudad: /sin-gluten/provincia/caba/<categoría> y
 * /sin-gluten/buenos-aires/<categoría> mostraban los mismos lugares y competían entre
 * sí. Queda la de la ciudad; la otra redirige (redirects de next.config.js).
 */
const CITY_WITH_THE_CATEGORIES: Record<string, string> = { caba: "buenos-aires" }

/** ¿Las categorías de esta provincia están en la página de su ciudad? */
export function provinceCategoriesLiveInCity(provinceSlug: string): boolean {
  return provinceSlug in CITY_WITH_THE_CATEGORIES
}

/** Dónde está la categoría de una provincia. Usar siempre esto para enlazarla. */
export function provinceCategoryPath(provinceSlug: string, categorySlug: string): string {
  const city = CITY_WITH_THE_CATEGORIES[provinceSlug]
  return city ? `/sin-gluten/${city}/${categorySlug}` : `/sin-gluten/provincia/${provinceSlug}/${categorySlug}`
}
