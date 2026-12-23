import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { PlaceCard } from "@/components/place-card"
import { RepeatedNamesProvider } from "@/components/places/BranchName"
import { BarrioPageJsonLd } from "@/components/seo/BarrioPageJsonLd"
import { Breadcrumbs } from "@/components/seo/Breadcrumbs"
import { getBaseUrl } from "@/lib/base-url"
import { BARRIO_PAGES, barrioPagePath, buildBarrioContent, getBarrioPage } from "@/lib/seo/barrios"
import { getCityBySlug } from "@/lib/seo/cities"
import { decideBarrioPageIndexing, decisionToRobots } from "@/lib/seo/indexing-rules"
import { OG_IMAGE } from "@/lib/seo/og"
import { placeSeoToCardPlace } from "@/lib/seo/place-for-card"
import { getPlacesByBarrio, type PlaceSEO } from "@/lib/seo/places"

// Estática con ISR, solo para los barrios de lib/seo/barrios.ts. Cualquier otro es 404.
export const dynamicParams = false
export const revalidate = 3600

export function generateStaticParams() {
  return BARRIO_PAGES.map((b) => ({ ciudadSlug: b.citySlug, barrioSlug: b.slug }))
}

type Props = { params: Promise<{ ciudadSlug: string; barrioSlug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ciudadSlug, barrioSlug } = await params
  const barrio = getBarrioPage(ciudadSlug, barrioSlug)
  if (!barrio) return { title: "No encontrado" }

  const places = await getPlacesByBarrio(barrio.citySlug, barrio.name)
  const { title, description } = buildBarrioContent(barrio, places)
  const canonical = `${getBaseUrl()}${barrioPagePath(barrio)}`
  const robots = decisionToRobots(decideBarrioPageIndexing(places.length))
  return {
    title,
    description,
    ...(robots ? { robots } : {}),
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", images: [OG_IMAGE] },
  }
}

function PlaceSection({ id, title, places }: { id: string; title: string; places: PlaceSEO[] }) {
  if (places.length === 0) return null
  return (
    <section className="mb-12" aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-[24px] font-extrabold tracking-[-0.025em] text-olive">
        {title}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {places.map((p) => (
          <PlaceCard key={p._id} place={placeSeoToCardPlace(p)} variant="compact" />
        ))}
      </div>
    </section>
  )
}

export default async function BarrioPage({ params }: Props) {
  const { ciudadSlug, barrioSlug } = await params
  const barrio = getBarrioPage(ciudadSlug, barrioSlug)
  const city = getCityBySlug(ciudadSlug)
  if (!barrio || !city) notFound()

  const places = await getPlacesByBarrio(barrio.citySlug, barrio.name)
  const content = buildBarrioContent(barrio, places)
  const cityPath = `/sin-gluten/${city.slug}`

  return (
    <div className="container max-w-5xl px-4 py-8 md:px-5 md:py-12">
      <Breadcrumbs
        items={[
          { label: "Sin gluten Argentina", href: "/sin-gluten-argentina" },
          { label: city.name, href: cityPath },
          { label: barrio.name },
        ]}
      />
      <BarrioPageJsonLd barrio={barrio} cityName={city.name} content={content} />
      <h1 className="mt-5 mb-4 text-[32px] font-extrabold leading-[1.05] tracking-[-0.035em] text-olive [text-wrap:balance] md:text-[46px]">
        {content.h1}
      </h1>
      <p className="mb-4 max-w-3xl text-lg leading-relaxed text-[#5E6A60]">{content.intro}</p>
      <p className="mb-6 max-w-3xl text-[#5E6A60]">
        La información la carga la comunidad y no es una certificación. Antes de comer, preguntá en el local cómo
        evitan la contaminación cruzada.
      </p>
      <div className="mb-10 flex flex-wrap gap-3">
        <Link
          href={`/mapa?search=${encodeURIComponent(barrio.name)}`}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-medium text-primary-foreground"
        >
          Ver {barrio.name} en el mapa
        </Link>
        <Link
          href="/sugerir"
          className="inline-flex min-h-11 items-center rounded-lg bg-muted px-4 font-medium hover:bg-muted/80"
        >
          Sugerir un lugar
        </Link>
      </div>

      <RepeatedNamesProvider names={places.map((p) => p.name)}>
        <PlaceSection id="barrio-100" title={`Lugares 100% sin TACC en ${barrio.name}`} places={content.dedicated} />
        <PlaceSection
          id="barrio-opciones"
          title={`Lugares con opciones sin TACC en ${barrio.name}`}
          places={content.others}
        />
      </RepeatedNamesProvider>

      <section aria-labelledby="barrio-faq">
        <h2 id="barrio-faq" className="mb-2 text-[24px] font-extrabold tracking-[-0.025em] text-olive">
          Preguntas frecuentes
        </h2>
        <dl className="border-b border-[#E2DACB]">
          {content.faqs.map((faq) => (
            <div key={faq.question} className="border-t border-[#E2DACB] py-5">
              <dt className="text-[17px] font-extrabold leading-snug text-olive">{faq.question}</dt>
              <dd className="mt-2 text-[15.5px] leading-relaxed text-[#5E6A60]">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Otros barrios</h2>
        <div className="flex flex-wrap gap-2">
          {BARRIO_PAGES.filter((b) => b.citySlug === city.slug && b.slug !== barrio.slug).map((b) => (
            <Link
              key={b.slug}
              href={barrioPagePath(b)}
              className="inline-flex min-h-11 items-center rounded-lg bg-muted/50 px-3 text-sm hover:bg-muted"
            >
              Sin TACC en {b.name}
            </Link>
          ))}
          <Link
            href={cityPath}
            className="inline-flex min-h-11 items-center rounded-lg bg-muted/50 px-3 text-sm hover:bg-muted"
          >
            Todos los lugares de {city.name}
          </Link>
        </div>
      </section>
    </div>
  )
}
