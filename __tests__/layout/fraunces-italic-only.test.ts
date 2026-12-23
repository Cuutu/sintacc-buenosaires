import { execSync } from "child_process"
import { existsSync, readFileSync } from "fs"
import path from "path"

const root = path.join(__dirname, "../..")

// layout.tsx carga Fraunces solo en itálica. Si alguien usa font-serif sin
// italic, el navegador inventaría una versión recta (fea): que se agregue
// "normal" a la carga en vez de romperse en silencio.
describe("Fraunces solo itálica", () => {
  it("layout.tsx carga solo la itálica", () => {
    const src = readFileSync(path.join(root, "app/layout.tsx"), "utf8")
    const fraunces = src.match(/const fraunces = localFont\(\{[\s\S]*?\n\}\)/)?.[0] ?? ""
    expect(fraunces).toMatch(/style:\s*"italic"/)
    expect(fraunces.match(/\.woff2/g)).toHaveLength(1)
  })

  it("las fuentes salen del repo: el build no depende de Google Fonts", () => {
    const src = readFileSync(path.join(root, "app/layout.tsx"), "utf8")
    expect(src).not.toMatch(/from "next\/font\/google"/)
    const archivos = [...src.matchAll(/src: "\.\/(fonts\/[^"]+)"/g)].map((m) => m[1])
    expect(archivos).toHaveLength(3)
    for (const archivo of archivos) expect(existsSync(path.join(root, "app", archivo))).toBe(true)
  })

  it("toda clase font-serif va con italic", () => {
    const out = execSync('git grep -n "font-serif" -- app components lib', { cwd: root, encoding: "utf8" })
    const sinItalica = out
      .split("\n")
      .filter(Boolean)
      .filter((line) => !/\bitalic\b/.test(line))
    expect(sinItalica).toEqual([])
  })
})
