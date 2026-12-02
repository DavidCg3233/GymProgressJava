// Genera los íconos de la app instalada a partir del logo (T-007-29).
//
//   node scripts/iconos.mjs
//
// Usa la misma geometría que Logo.vue (src/componentes/logo.js) y dibuja cada ícono con
// WebKit, el motor de Safari, que ya está instalado para las pruebas de Playwright.
// Escribe en public/: favicon.svg, icono-192.png, icono-512.png, icono-maskable-512.png
// y apple-touch-icon.png. Los colores son los del tema oscuro de fichas.css: el ícono
// es el mismo con el teléfono en claro o en oscuro.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { webkit } from '@playwright/test'

import { CAJA, GROSOR_LINEA, INCLINACION, LADO, LETRAS, LINEA, PUNTOS, RADIO_CUADRO, RADIO_FINAL, RADIO_NODO } from '../src/componentes/logo.js'

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url))
const NEGRO = '#0C0C0E'
const METAL = ['#FFFFFF', '#D4D6DB', '#8B8E96', '#ECEDF0']

// conRadio: cuadro redondeado con esquinas transparentes (navegador, Android "any").
// Sin radio: cuadro entero, porque el sistema le pone su propia forma (iPhone, maskable).
// escala: el monograma ocupa el 70 % del ancho con 1; el maskable usa menos para caber
// en el círculo seguro de Android (el 80 % del centro).
function svgDelIcono({ conRadio, escala }) {
  const centro = LADO / 2
  const mover = `translate(${centro} ${centro}) scale(${escala}) translate(${-(CAJA.x + CAJA.ancho / 2)} ${-(CAJA.y + CAJA.alto / 2)})`
  const circulos = PUNTOS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === PUNTOS.length - 1 ? RADIO_FINAL : RADIO_NODO}"/>`).join('')
  const radio = conRadio ? RADIO_CUADRO : 0
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}">
<defs>
<linearGradient id="metal" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${METAL[0]}"/><stop offset="0.45" stop-color="${METAL[1]}"/><stop offset="0.56" stop-color="${METAL[2]}"/><stop offset="1" stop-color="${METAL[3]}"/></linearGradient>
<linearGradient id="brillo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.07"/><stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<path id="letras" transform="skewX(-${INCLINACION})" d="${LETRAS}"/>
<g id="grafica"><polyline points="${LINEA}" fill="none" stroke-width="${GROSOR_LINEA}" stroke-linejoin="round" stroke-linecap="round"/>${circulos}</g>
<mask id="sin-grafica" maskUnits="userSpaceOnUse" x="-40" y="-20" width="200" height="160"><rect x="-40" y="-20" width="200" height="160" fill="white"/><use href="#grafica" fill="black" stroke="black"/></mask>
<mask id="fuera" maskUnits="userSpaceOnUse" x="-40" y="-20" width="200" height="160"><rect x="-40" y="-20" width="200" height="160" fill="white"/><use href="#letras" fill="black"/></mask>
</defs>
<rect width="${LADO}" height="${LADO}" rx="${radio}" fill="${NEGRO}"/>
<rect width="${LADO}" height="${LADO}" rx="${radio}" fill="url(#brillo)"/>
<g transform="${mover}">
<use href="#letras" fill="url(#metal)" mask="url(#sin-grafica)"/>
<use href="#grafica" fill="url(#metal)" stroke="url(#metal)" mask="url(#fuera)"/>
</g>
</svg>
`
}

const ICONOS = [
  { archivo: 'icono-192.png', lado: 192, conRadio: true, escala: 1 },
  { archivo: 'icono-512.png', lado: 512, conRadio: true, escala: 1 },
  { archivo: 'icono-maskable-512.png', lado: 512, conRadio: false, escala: 0.86 },
  { archivo: 'apple-touch-icon.png', lado: 180, conRadio: false, escala: 1 },
]

writeFileSync(PUBLICO + 'favicon.svg', svgDelIcono({ conRadio: true, escala: 1.06 }))

const navegador = await webkit.launch()
try {
  for (const { archivo, lado, conRadio, escala } of ICONOS) {
    const pagina = await navegador.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: 1 })
    const svg = svgDelIcono({ conRadio, escala }).replace('<svg ', `<svg width="${lado}" height="${lado}" `)
    await pagina.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`)
    await pagina.locator('svg').screenshot({ path: PUBLICO + archivo, omitBackground: true })
    await pagina.close()
    console.log(`${archivo}: ${lado} × ${lado}`)
  }
} finally {
  await navegador.close()
}
