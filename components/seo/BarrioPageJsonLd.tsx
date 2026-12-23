import { getBaseUrl } from "@/lib/base-url"
import { getPlacePath } from "@/lib/place-url"
import { barrioPagePath, type BarrioConfig, type BarrioContent } from "@/lib/seo/barrios"
import { serializeJsonLd } from "@/lib/seo/json-ld"

interface BarrioPageJsonLdProps {
  barrio: BarrioConfig
  cityName: string
  content: BarrioContent
}

/** Migas, lista de lugares y preguntas: lo mismo que se ve en la página. */
export function BarrioPageJsonLd({ barrio, cityName, content }: BarrioPageJsonLdProps) {
  const base = getBaseUrl()
  const places = [...content.dedicated, ...content.others]
  const crumbs = [
    { name: "Inicio", item: base },
    { name: "Sin gluten Argentina", item: `${base}/sin-gluten-argentina` },
    { name: cityName, item: `${base}/sin-gluten/${barrio.citySlug}` },
    { name: barrio.name, item: `${base}${barrioPagePath(barrio)}` },
  ]
  const schemas: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: content.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ]
  if (places.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: content.h1,
      numberOfItems: places.length,
      itemListElement: places.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${base}${getPlacePath(p)}`,
      })),
    })
  }
  return (
    <>
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      ))}
    </>
  )
}
