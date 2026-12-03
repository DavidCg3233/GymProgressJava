// Las fichas de diseño mandan (T-007-01, T-007-02 · RN-007-04 · RNF-007-01 · DESIGN.md, sección 2).
// Desde la spec 009: un solo tema oscuro con la paleta de David (T-009-12 · RN-009-13, 14 · CA-009-17b).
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

// --- T-009-12: un solo tema, con la paleta de David (RN-009-13) --------------

const css = () => readFileSync(FICHAS, 'utf8')

function fichas() {
  const raiz = css().match(/:root\s*\{([^}]*)\}/)[1]
  return Object.fromEntries([...raiz.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor.trim()]))
}

// RN-009-13: los 5 de la paleta; RN-009-14: el verde; RF-009-18: el rojo de los errores.
const PALETA = ['#0F0F0F', '#1A1A1A', '#2B2B2B', '#36454F', '#051229']
const VERDE = '#22C55E'
const ROJO = '#FF8B7B'

const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (rgb) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()

/** Blanco, negro y sus grises: los tres canales casi iguales (el gris de zinc lleva una pizca de azul). */
const esGris = (rgb) => Math.max(...rgb) - Math.min(...rgb) <= 12

function permitido(rgb) {
  return esGris(rgb) || [...PALETA, VERDE, ROJO].includes(hex(rgb))
}

function coloresDe(texto) {
  const hexes = [...texto.matchAll(/#[0-9a-fA-F]{6}\b/g)].map(([valor]) => aRgb(valor))
  const rgbas = [...texto.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/g)].map(([, r, g, b]) => [r, g, b].map(Number))
  return [...hexes, ...rgbas]
}

/** Un color con transparencia (rgba) pintado sobre un fondo opaco. */
function sobre(valor, fondo) {
  const rgba = valor.match(/rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)
  if (!rgba) return valor
  const alfa = Number(rgba[4])
  return hex(aRgb(fondo).map((c, i) => Math.round(Number(rgba[i + 1]) * alfa + c * (1 - alfa))))
}

describe('un solo tema oscuro (RF-009-17)', () => {
  it('no hay tema claro: sin prefers-color-scheme y con color-scheme: dark', () => {
    expect(css()).not.toMatch(/prefers-color-scheme/)
    expect(css()).toMatch(/color-scheme:\s*dark\s*;/)
  })

  it('CA-009-17a: fondo Onyx, tarjetas Obsidian y texto blanco', () => {
    expect(fichas()).toMatchObject({ fondo: '#0F0F0F', superficie: '#1A1A1A', tinta: '#FFFFFF' })
  })

  it('CA-009-17b: los únicos colores son los de la paleta, blanco y grises, el verde y el rojo de error', () => {
    const fuera = coloresDe(css()).filter((rgb) => !permitido(rgb)).map(hex)

    expect(fuera).toEqual([])
  })

  it('el verde es el de logro y el rojo, el de error', () => {
    expect(fichas()).toMatchObject({ logro: VERDE, error: ROJO })
  })

  it('no queda ninguna ficha de plata ni de aviso (T-007-28 se reemplaza)', () => {
    const conPlata = conEstilos.filter((ruta) => /var\(--(plata|aviso)/.test(readFileSync(ruta, 'utf8')))

    expect(conPlata).toEqual([])
    expect(Object.keys(fichas()).filter((nombre) => /^plata|^aviso/.test(nombre))).toEqual([])
  })

  it('CA-009-16b: el halo de la pestaña elegida se distingue del fondo de la barra', () => {
    const { halo, superficie } = fichas()

    // Es luz (blanco con transparencia), no un color nuevo, y se nota sobre la barra.
    expect(halo).toMatch(/^rgba\(255, 255, 255, 0\.\d+\)$/)
    expect(contraste(sobre(halo, superficie), superficie)).toBeGreaterThanOrEqual(1.5)
  })

  it('toda ficha que se usa existe', () => {
    const todo = [FICHAS, ...conEstilos].map((ruta) => readFileSync(ruta, 'utf8')).join('\n')
    // También las que pone el código con :style, como '--orden': indice.
    const definidas = new Set([...todo.matchAll(/(--[a-z0-9-]+)['"]?\s*:/g)].map(([, nombre]) => nombre))
    const usadas = new Set([...todo.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map(([, nombre]) => nombre))

    expect([...usadas].filter((nombre) => !definidas.has(nombre))).toEqual([])
  })
})

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lineal = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b)
}

export function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}

// Cada texto sobre cada fondo donde puede aparecer (DESIGN.md, sección 5 · plan 009, 4.4).
// El gris (--tinta-suave) nunca va sobre Charcoal (--elegido, --linea): da 3,9.
const PARES_DE_TEXTO = [
  ['tinta', 'fondo'],
  ['tinta', 'superficie'],
  ['tinta', 'superficie-2'],
  ['tinta', 'elegido'],
  ['tinta', 'tinte'],
  ['tinta', 'acento-tinte'],
  ['tinta-suave', 'fondo'],
  ['tinta-suave', 'superficie'],
  ['tinta-suave', 'superficie-2'],
  ['tinta-suave', 'tinte'],
  ['tinta-suave', 'acento-tinte'],
  ['acento', 'fondo'],
  ['acento', 'superficie'],
  ['acento', 'acento-tinte'],
  ['sobre-acento', 'acento'],
  // T-007-26: el botón principal se ilumina desde arriba; su texto debe leerse en toda la altura.
  ['sobre-acento', 'acento-alto'],
  ['error', 'fondo'],
  ['error', 'superficie'],
  // RN-009-14: el verde como texto ("+2,5 kg") y el texto sobre el verde, en Onyx.
  ['logro', 'fondo'],
  ['logro', 'superficie'],
  ['logro', 'superficie-2'],
  ['sobre-logro', 'logro'],
  // La fila de una serie confirmada lleva un velo verde sobre la tarjeta.
  ['tinta', 'logro-tinte'],
  ['tinta-suave', 'logro-tinte'],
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

  it.each(PARES_DE_TEXTO)('--%s sobre --%s llega a 4,5:1', (texto, fondo) => {
    const todas = fichas()
    const base = sobre(todas[fondo], todas.superficie)

    expect(contraste(todas[texto], base)).toBeGreaterThanOrEqual(4.5)
  })
})
