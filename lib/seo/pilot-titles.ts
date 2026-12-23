import { inferSafetyLevel } from "@/components/featured/featured-utils"
import { foldLocality } from "@/lib/locality-name"
import { repairUtf8Mojibake } from "@/lib/opening-hours"

/**
 * PRUEBA (22/12/2026): título y descripción escritos a mano para las 10 fichas con más
 * impresiones en Google. A las 4 semanas se compara el CTR en Search Console y se borra
 * este archivo (y su uso en place-metadata.ts) o se pasa la fórmula a todas las fichas.
 *
 * Son títulos absolutos: sin " | CeliMap", que en estos casos se cortaba en Google.
 * Si la ficha cambia (dirección, horario o 100% / opciones) vuelve sola al texto automático.
 */
type PilotCopy = {
  title: string
  description: string
  /** Lo que el texto da por cierto. `hours` va solo si la descripción menciona horarios. */
  when: { safety: "dedicated_gf" | "gf_options"; address: string; hours?: string }
}

export const PLACE_PILOT_COPY: Record<string, PilotCopy> = {
  "silva-cafe-haedo-moron": {
    title: "Silva Café Haedo: opciones sin TACC, horarios y dirección",
    description:
      "Silva Café Haedo figura con opciones sin TACC en CeliMap. Carlos Tejedor 1187, todos los días de 7 a 24 h. Mirá cómo llegar y confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "Carlos Tejedor 1187",
      hours:
        "lunes: 7:00 a.m. – 12:00 a.m.; martes: 7:00 a.m. – 12:00 a.m.; miércoles: 7:00 a.m. – 12:00 a.m.; jueves: 7:00 a.m. – 12:00 a.m.; viernes: 7:00 a.m. – 12:00 a.m.; sábado: 7:00 a.m. – 12:00 a.m.; domingo: 7:00 a.m. – 12:00 a.m.",
    },
  },
  "el-almacen-del-celiaco-rosario": {
    title: "El Almacén del Celiaco Rosario: tienda 100% sin TACC",
    description:
      "Tienda 100% sin TACC en Rosario, según datos de CeliMap. Salta 2949. Lunes a viernes de 9 a 20 h y sábados de 9 a 13 h. Confirmá siempre en el local.",
    when: {
      safety: "dedicated_gf",
      address: "Salta 2949",
      hours:
        "Minorista: Lun–Vie 09:00–20:00; Sáb 09:00–13:00 (domingo no publicado = cerrado). Mayorista distinto (ver sitio).",
    },
  },
  "buffet-club-gimnasia-esgrima-de-velez-sarsfield-villa-santa-rita": {
    title: "Buffet Club Gimnasia Esgrima Vélez Sarsfield: ¿hay sin TACC?",
    description:
      "El buffet de GEVS figura con opciones sin TACC en CeliMap. Joaquín V. González 1511, CABA. Lunes a sábado de 7:30 a 24 h. Confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "Joaquín V. González 1511",
      hours:
        "Lunes - 7.30 a 0 horas Martes - 7.30 a 0 horas Miércoles - 7.30 a 0 horas Jueves - 7.30 a 0 horas Viernes - 7.30 a 0 horas Sábado - 7.30 a 0 horas Domingo - Cerrado",
    },
  },
  "la-bocheria-colegiales": {
    title: "La Bochería, Colegiales: opciones sin TACC y horarios",
    description:
      "La Bochería figura con opciones sin TACC en CeliMap. Vidal 1418, Colegiales. Miércoles a viernes desde las 16 h; sábados y domingos desde las 12 h.",
    when: {
      safety: "gf_options",
      address: "Vidal 1418",
      hours:
        "Lunes - Cerrado Martes - Cerrado Miércoles - 16 a 23.30 horas Jueves - 16 a 23.30 horas Viernes - 16 a 23.30 horas Sábado - 12 a 23.30 horas Domingo - 12 a 23.30 horas",
    },
  },
  "parrilla-don-benito-soho-palermo": {
    title: "Parrilla Don Benito Soho: opciones sin TACC en Palermo",
    description:
      "¿Buscás parrilla con opciones sin TACC en Palermo? Don Benito Soho, Armenia 1810, abre todos los días desde las 12 h. Confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "Armenia 1810",
      hours:
        "Lunes - 12 a 1 horas Martes - 12 a 1 horas Miércoles - 12 a 1 horas Jueves - 12 a 1 horas Viernes - 12 a 2 horas Sábado - 12 a 2 horas Domingo - 12 a 1 horas",
    },
  },
  "pasta-by-mauro-lacagnina-belgrano": {
    title: "Pasta by Mauro Lacagnina: pastas con opciones sin TACC",
    description:
      "Restaurante de Belgrano con opciones sin TACC, según CeliMap. Vidal 2228, CABA. Mirá horarios, teléfono y cómo llegar, y confirmá en el local.",
    when: { safety: "gf_options", address: "Vidal 2228" },
  },
  "semillitas-del-sur-km-8-comodoro-rivadavia": {
    title: "Semillitas del Sur Km 8, Comodoro: productos sin TACC",
    description:
      "Tienda con opciones sin TACC en Comodoro Rivadavia. Italo Dell' Oro 585. Lunes de 10 a 19:30 h y martes a sábado de 10 a 20 h. Mirá cómo llegar.",
    when: {
      safety: "gf_options",
      address: "Italo Dell' Oro 585",
      hours: "Lun 10:00–19:30; Mar–Sáb 10:00–20:00; Dom cerrado",
    },
  },
  "cocelia-olivos": {
    title: "Cocelia Olivos: opciones sin TACC, horarios y dirección",
    description:
      "Cocelia Olivos figura con opciones sin TACC en CeliMap. Gdor. Ugarte 2282, abierto todos los días. Mirá horarios y cómo llegar, y confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "Ugarte 2282",
      hours:
        "lunes: 8:00 a.m. – 8:00 p.m.; martes: 8:00 a.m. – 8:00 p.m.; miércoles: 8:00 a.m. – 8:00 p.m.; jueves: 8:00 a.m. – 11:00 p.m.; viernes: 8:00 a.m. – 11:00 p.m.; sábado: 8:00 a.m. – 11:00 p.m.; domingo: 10:00 a.m. – 7:00 p.m.",
    },
  },
  "mauer-bar-nunez": {
    title: "Mauer Bar, Núñez: opciones sin TACC, horarios y dirección",
    description:
      "Mauer Bar figura con opciones sin TACC en CeliMap. O'Higgins 3573, Núñez. Abre todas las noches: mirá los horarios y confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "O'Higgins 3573",
      hours:
        "Lunes - 18 a 0.30 horas Martes - 18 a 1 horas Miércoles - 18 a 1 horas Jueves - 18 a 2 horas Viernes - 18 a 3.30 horas Sábado - 19 a 4 horas Domingo - 18 a 0.30 horas",
    },
  },
  "corta-grill-burgers-quilmes": {
    title: "Corta Grill Burgers Quilmes: hamburguesas y opciones sin TACC",
    description:
      "Corta Grill Burgers figura con opciones sin TACC en CeliMap. Colón 140, Quilmes. Todos los días desde las 19 h. Mirá el menú y confirmá en el local.",
    when: {
      safety: "gf_options",
      address: "Colón 140",
      hours:
        "Lunes - 19 a 0 horas Martes - 19 a 0 horas Miércoles - 19 a 0 horas Jueves - 19 a 0 horas Viernes - 19 a 0.30 horas Sábado - 19 a 0.30 horas Domingo - 19 a 0.30 horas",
    },
  },
}

/** Solo letras y números: no importan los saltos de línea, las tildes ni la puntuación. */
function compact(value?: string | null): string {
  return foldLocality(repairUtf8Mojibake(value ?? "")).replace(/[^a-z0-9]/g, "")
}

/** El texto de prueba de la ficha, solo si lo que dice sigue siendo cierto. */
export function placePilotCopy(place: {
  slug?: string | null
  address?: string | null
  openingHours?: string | null
  tags?: string[]
  safetyLevel?: string | null
}): { title: string; description: string } | null {
  const copy = place.slug ? PLACE_PILOT_COPY[place.slug] : undefined
  if (!copy) return null
  const { safety, address, hours } = copy.when
  const safetyLevel = (place.safetyLevel ?? undefined) as Parameters<typeof inferSafetyLevel>[0]["safetyLevel"]
  if (inferSafetyLevel({ tags: place.tags, safetyLevel }) !== safety) return null
  if (!compact(place.address).includes(compact(address))) return null
  if (hours && compact(place.openingHours) !== compact(hours)) return null
  return { title: copy.title, description: copy.description }
}
