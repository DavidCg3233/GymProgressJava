// Las fichas de diseño mandan (T-007-01, T-007-02 · RN-007-04 · RNF-007-01 · DESIGN.md, sección 2).
//
// Lee los archivos como texto: así la regla vale para cualquier pantalla nueva.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('..', import.meta.url))
const FICHAS = join(SRC, 'estilos', 'fichas.css')

function archivos(carpeta) {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre)
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta]
  })
}

const conEstilos = archivos(SRC).filter((ruta) => /\.(vue|css)$/.test(ruta) && ruta !== FICHAS)

// --- T-007-01: un solo lugar para los colores --------------------------------

describe('los colores salen de las fichas', () => {
  it('ninguna pantalla usa las variables viejas --color-*', () => {
    const conViejas = conEstilos.filter((ruta) => /--color-/.test(readFileSync(ruta, 'utf8')))

    expect(conViejas).toEqual([])
  })

  it('ninguna pantalla escribe un color a mano', () => {
    const conColores = conEstilos.filter((ruta) => /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(readFileSync(ruta, 'utf8')))

    expect(conColores).toEqual([])
  })
})

// --- T-007-02: contraste medido en los dos temas -----------------------------

function fichasDe(bloque) {
  return Object.fromEntries([...bloque.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map(([, nombre, hex]) => [nombre, hex]))
}

function temas() {
  const css = readFileSync(FICHAS, 'utf8')
  const claro = css.match(/:root\s*\{([^}]*)\}/)
  const oscuro = css.match(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/)
  return { claro: fichasDe(claro[1]), oscuro: fichasDe(oscuro[1]) }
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lineal = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b)
}

export function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}

// Cada texto sobre cada fondo donde puede aparecer (DESIGN.md, sección 5).
const PARES_DE_TEXTO = [
  ['tinta', 'fondo'],
  ['tinta', 'superficie'],
  ['tinta', 'superficie-2'],
  ['tinta', 'acento-tinte'],
  ['tinta-suave', 'fondo'],
  ['tinta-suave', 'superficie'],
  ['tinta-suave', 'superficie-2'],
  ['tinta-suave', 'acento-tinte'],
  ['acento', 'fondo'],
  ['acento', 'superficie'],
  ['acento', 'acento-tinte'],
  ['sobre-acento', 'acento'],
  ['error', 'fondo'],
  ['error', 'superficie'],
  ['aviso', 'fondo'],
  ['aviso', 'superficie'],
  // T-007-28: la plata reemplaza al dorado en lo que celebra o marca estado.
  ['plata', 'fondo'],
  ['plata', 'superficie'],
  ['plata', 'plata-tinte'],
  ['sobre-plata', 'plata'],
  ['tinta', 'plata-tinte'],
  ['tinta-suave', 'plata-tinte'],
  // Lo plateado lleva un degradado metálico: su texto debe leerse también en la parte más clara.
  ['sobre-plata', 'plata-alto'],
  // T-007-23: la pestaña elegida del control segmentado.
  ['tinta', 'elegido'],
  // T-007-26: el botón principal se ilumina desde arriba; su texto debe leerse en toda la altura.
  ['sobre-acento', 'acento-alto'],
]

// --- T-007-25: mientras llegan los datos se ve la forma de la pantalla ------

describe('carga con esqueleto (T-007-25)', () => {
  const ESQUELETO = join(SRC, 'componentes', 'Esqueleto.vue')
  const vistas = conEstilos.filter((ruta) => ruta.endsWith('.vue') && ruta !== ESQUELETO)

  it('ninguna pantalla muestra "Cargando…" como texto suelto', () => {
    const conTexto = vistas.filter((ruta) => />\s*Cargando…\s*</.test(readFileSync(ruta, 'utf8')))

    expect(conTexto).toEqual([])
  })

  it('el esqueleto se anuncia a los lectores de pantalla y sus bloques no', () => {
    const esqueleto = readFileSync(ESQUELETO, 'utf8')

    expect(esqueleto).toMatch(/role="status"/)
    expect(esqueleto).toMatch(/class="solo-lector">Cargando…</)
    expect(esqueleto).toMatch(/aria-hidden="true"/)
  })
})

// --- T-007-32: nada de estilos escritos en el HTML ----------------------------
// En producción la política de contenido dice `style-src 'self'` (RNF-SEG-05):
// el navegador ignora todo `style="…"` fijo y lo que dependía de él se rompe.
// Vue convierte los `style` fijos en HTML; los `:style` los aplica por código, que sí se permite.

describe('la pantalla cumple la política de contenido (T-007-32)', () => {
  const plantillas = conEstilos.filter((ruta) => ruta.endsWith('.vue'))

  it('ningún componente escribe un style="…" fijo en su plantilla', () => {
    const conEstiloFijo = plantillas.filter((ruta) => /(^|\s)style="/m.test(readFileSync(ruta, 'utf8')))

    expect(conEstiloFijo).toEqual([])
  })

  it('index.html no trae estilos ni scripts escritos dentro', () => {
    const indice = readFileSync(join(SRC, '..', 'index.html'), 'utf8')

    expect(indice).not.toMatch(/\sstyle="/)
    expect(indice).not.toMatch(/<style[\s>]/)
    expect(indice).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/)
  })
})

describe('contraste (RNF-007-01)', () => {
  it('la fórmula de WCAG da 21:1 entre blanco y negro', () => {
    expect(contraste('#FFFFFF', '#000000')).toBeCloseTo(21, 5)
  })

  it('los dos temas tienen las mismas fichas', () => {
    const { claro, oscuro } = temas()

    expect(Object.keys(oscuro).sort()).toEqual(Object.keys(claro).sort())
  })

  for (const tema of ['claro', 'oscuro']) {
    it.each(PARES_DE_TEXTO)(`${tema}: --%s sobre --%s llega a 4,5:1`, (texto, fondo) => {
      const fichas = temas()[tema]

      expect(contraste(fichas[texto], fichas[fondo])).toBeGreaterThanOrEqual(4.5)
    })
  }
})
