import { inferSafetyLevel } from "@/components/featured/featured-utils"
import { foldLocality } from "@/lib/locality-name"
import { parsePlaceAddress } from "@/lib/place-location-display"
import { CATEGORIES, TYPE_TO_CATEGORY_SLUG } from "@/lib/seo/cities"
import type { PlaceSEO } from "@/lib/seo/places"

/**
 * Barrios con página propia: /sin-gluten/<ciudad>/barrio/<barrio>. Solo los que tienen
 * muchos lugares; el resto sigue en ?barrio= (noindex). Para sumar uno, agregarlo acá:
 * la ruta, el sitemap, los links y la redirección de ?barrio= salen de esta lista.
 *
 * Los textos no llevan números ni clasificaciones a mano: todo se calcula con los
 * lugares cargados. `highlights` y `question` nombran lugares por el comienzo de su
 * nombre, y solo aparecen si hoy figuran como 100% sin TACC en ese barrio.
 */
export type BarrioConfig = {
  citySlug: string
  slug: string
  /** Igual que el campo `neighborhood` de las fichas. */
  name: string
  highlights: string[]
  question: { text: string; places: string[] }
}

export const BARRIO_PAGES: BarrioConfig[] = [
  {
    citySlug: "buenos-aires",
    slug: "palermo",
    name: "Palermo",
    highlights: ["Zero Gluten Pizza", "Alfin", "Pain du Jour Palermo", "Celigourmet Palermo", "Amitié"],
    question: { text: "¿Dónde comer pizza sin TACC en Palermo?", places: ["Zero Gluten Pizza", "Alfin"] },
  },
  {
    citySlug: "buenos-aires",
    slug: "caballito",
    name: "Caballito",
    highlights: ["Goût Gluten Free", "La Unión Gluten Free", "ZeroGluten Market", "Rojas Gluten Free"],
    question: {
      text: "¿Dónde comprar productos sin TACC en Caballito?",
      places: ["Rojas Gluten Free", "ZeroGluten Market"],
    },
  },
  {
    citySlug: "buenos-aires",
    slug: "belgrano",
    name: "Belgrano",
    highlights: ["Pain du Jour Belgrano", "Gluten Free Point", "La Unión Gluten Free"],
    question: {
      text: "¿Qué panaderías sin TACC hay en Belgrano?",
      places: ["Pain du Jour Belgrano", "Gluten Free Point", "La Unión Gluten Free"],
    },
  },
  {
    citySlug: "buenos-aires",
    slug: "recoleta",
    name: "Recoleta",
    highlights: ["Goût Gluten Free", "Pain du Jour", "Celigourmet", "Rica & Celi", "Venekafe"],
    question: {
      text: "¿Dónde merendar sin TACC en Recoleta?",
      places: ["Venekafe", "Pain du Jour", "Goût Gluten Free"],
    },
  },
]

export function getBarrioPage(citySlug: string, barrioSlug: string): BarrioConfig | undefined {
  return BARRIO_PAGES.find((b) => b.citySlug === citySlug && b.slug === barrioSlug)
}

function findByName(citySlug: string, name: string): BarrioConfig | undefined {
  const folded = foldLocality(name)
  return BARRIO_PAGES.find((b) => b.citySlug === citySlug && foldLocality(b.name) === folded)
}

export function barrioPagePath(barrio: Pick<BarrioConfig, "citySlug" | "slug">): string {
  return `/sin-gluten/${barrio.citySlug}/barrio/${barrio.slug}`
}

/** La página propia de un barrio escrito como en ?barrio=, si la tiene. */
export function barrioPagePathByName(citySlug: string, name?: string | null): string | undefined {
  const barrio = name ? findByName(citySlug, name) : undefined
  return barrio && barrioPagePath(barrio)
}

/** Link a un barrio: su página si tiene, y si no, el filtro de la ciudad. */
export function neighborhoodHref(citySlug: string, name: string): string {
  return barrioPagePathByName(citySlug, name) ?? `/sin-gluten/${citySlug}?barrio=${encodeURIComponent(name)}`
}

export type BarrioContent = {
  title: string
  description: string
  h1: string
  intro: string
  dedicated: PlaceSEO[]
  /** Con opciones y sin clasificar. */
  others: PlaceSEO[]
  faqs: { question: string; answer: string }[]
}

const joinNames = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}` : names[0] ?? ""

/** Los lugares nombrados, en ese orden y uno por nombre. */
function pickByName(places: PlaceSEO[], names: string[]): PlaceSEO[] {
  return names.flatMap((name) => {
    const found = places.find((p) => foldLocality(p.name).startsWith(foldLocality(name)))
    return found ? [found] : []
  })
}

function categoryCounts(places: PlaceSEO[]): string {
  const counts = new Map<string, number>()
  for (const p of places) {
    const slug = TYPE_TO_CATEGORY_SLUG[p.types?.[0] || p.type]
    if (slug && slug !== "otros") counts.set(slug, (counts.get(slug) ?? 0) + 1)
  }
  const top = Array.from(counts)
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([slug, n]) => `${n} ${CATEGORIES.find((c) => c.slug === slug)!.name.toLowerCase()}`)
  return top.length > 0 ? ` Incluyen ${joinNames(top)}.` : ""
}

/** Todo el texto de la página, calculado con los lugares del barrio. */
export function buildBarrioContent(barrio: BarrioConfig, places: PlaceSEO[]): BarrioContent {
  const { name } = barrio
  const safety = (p: PlaceSEO) => inferSafetyLevel(p as Parameters<typeof inferSafetyLevel>[0])
  const dedicated = places.filter((p) => safety(p) === "dedicated_gf")
  const others = places.filter((p) => safety(p) !== "dedicated_gf")
  const options = others.filter((p) => safety(p) === "gf_options").length

  const total = `${places.length} ${places.length === 1 ? "lugar" : "lugares"}`
  const n100 = `${dedicated.length} ${dedicated.length === 1 ? "figura" : "figuran"} como 100% sin TACC`
  const split = (verb: string) =>
    [dedicated.length > 0 ? n100 : "", options > 0 ? `${options} ${verb}` : ""].filter(Boolean).join(" y ")
  const withColon = (text: string) => (text ? `: ${text}` : "")

  const named = pickByName(dedicated, barrio.highlights).map((p) => p.name)
  const answers = pickByName(dedicated, barrio.question.places).map((p) => {
    const { street } = parsePlaceAddress(p.address ?? "")
    return street ? `${p.name} (${street})` : p.name
  })

  const faqs: BarrioContent["faqs"] = []
  if (answers.length > 0) {
    faqs.push({
      question: barrio.question.text,
      answer: `${joinNames(answers)} ${answers.length === 1 ? "figura" : "figuran"} como 100% sin TACC en CeliMap. Mirá los horarios en cada ficha y confirmá en el local.`,
    })
  }
  faqs.push({
    question: `¿Hay lugares 100% sin TACC en ${name}?`,
    answer:
      dedicated.length > 0
        ? `Sí. En CeliMap ${dedicated.length === 1 ? "hay 1 que figura así" : `hay ${dedicated.length} que figuran así`}, según la información cargada. No es una certificación: confirmá siempre en el local.`
        : `Por ahora ninguno figura así en CeliMap. Preguntá en cada local cómo evitan la contaminación cruzada.`,
  })

  return {
    title: `Dónde comer sin TACC en ${name}: ${total}`,
    description: `${total} sin TACC en ${name}, CABA${withColon(split("con opciones"))}. Mirá los horarios y cómo llegar, y confirmá en el local.`,
    h1: `Dónde comer sin TACC en ${name}`,
    intro:
      `En ${name} hay ${total} en CeliMap${withColon(split("tienen opciones sin TACC"))}.${categoryCounts(places)}` +
      (named.length > 1 ? ` Entre los que figuran como 100% sin TACC están ${joinNames(named)}.` : ""),
    dedicated,
    others,
    faqs,
  }
}
