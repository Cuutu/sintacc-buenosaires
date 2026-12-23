/**
 * Fichas con una calle, un código postal o una coordenada cargada como barrio, y
 * fichas de CABA que quedaron en otra ciudad por el nombre de la calle ("Corrientes").
 *
 * SOLO LEE: muestra el valor actual, el propuesto y el slug que tendría. No tiene
 * modo de escritura a propósito. Para corregir, usar el PATCH de /admin, que guarda
 * el slug viejo en previousSlugs, invalida la caché y revalida la ficha.
 *
 * Uso (desde la raíz del repo, lee .env.local):
 *   npx tsx scripts/proponer-barrios.ts            # tabla
 *   npx tsx scripts/proponer-barrios.ts --csv      # CSV por la salida estándar
 */
import { loadEnvFiles } from "./load-env"

async function main() {
  loadEnvFiles()
  if (!process.env.MONGODB_URI?.trim()) {
    console.error("Falta MONGODB_URI en .env.local")
    process.exit(1)
  }
  const csv = process.argv.includes("--csv")

  const mongoose = (await import("mongoose")).default
  const { default: connectDB } = await import("../lib/mongodb")
  const { Place } = await import("../models/Place")
  const { proposeNeighborhood } = await import("../lib/locality-proposal")
  const { generateUniquePlaceSlug } = await import("../lib/place-slugs")
  await connectDB()

  const places = await Place.find({ status: "approved" })
    .select("name slug neighborhood address addressText province locality location")
    .lean()

  const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`
  if (csv) console.log("lugar,slug actual,barrio actual,barrio propuesto,slug nuevo,origen,direccion")

  let fix = 0
  let review = 0
  for (const place of places) {
    const result = proposeNeighborhood(place)
    if (result.status === "ok") continue
    const proposed = result.status === "fix" ? result.proposed : ""
    const newSlug = proposed ? await generateUniquePlaceSlug(place.name, proposed, place._id) : ""
    const note = result.status === "fix" ? result.from : `REVISAR: ${result.reason}`
    if (result.status === "fix") fix++
    else review++
    if (csv) {
      console.log([place.name, place.slug, place.neighborhood, proposed, newSlug, note, place.address].map(cell).join(","))
    } else {
      console.log(`\n• ${place.name} (${place.slug})\n  ${place.address}`)
      console.log(`  ${place.neighborhood} → ${proposed || "?"} | ${newSlug || "sin slug nuevo"} | ${note}`)
    }
  }

  console.error(`\nCon propuesta: ${fix} | para revisar a mano: ${review} | no se escribió nada`)
  await mongoose.disconnect()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
