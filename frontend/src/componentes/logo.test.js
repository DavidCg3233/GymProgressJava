// El logo GP y los íconos de la app instalada (T-007-29 · RNF-PLA-03).

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { CAJA, LETRAS, PUNTOS } from './logo.js'

const PUBLICO = fileURLToPath(new URL('../../public/', import.meta.url))

// Ancho y alto de un PNG: están en la cabecera IHDR, en los bytes 16 a 23.
function medidas(archivo) {
  const png = readFileSync(PUBLICO + archivo)
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

describe('íconos de la app instalada', () => {
  it.each([
    ['icono-192.png', 192],
    ['icono-512.png', 512],
    ['icono-maskable-512.png', 512],
    ['apple-touch-icon.png', 180],
  ])('%s es un cuadrado de %i px', (archivo, lado) => {
    expect(medidas(archivo)).toEqual([lado, lado])
  })

  it('Android recorta el ícono maskable, así que es uno propio con más aire', () => {
    const config = readFileSync(fileURLToPath(new URL('../../vite.config.js', import.meta.url)), 'utf8')

    expect(config).toMatch(/src: 'icono-maskable-512\.png'[^}]*purpose: 'maskable'/)
  })

  it('hay un favicon en SVG con el logo', () => {
    expect(readFileSync(PUBLICO + 'favicon.svg', 'utf8')).toContain(LETRAS)
  })
})

describe('geometría del logo', () => {
  it('la gráfica sube: termina más arriba de donde empieza', () => {
    expect(PUNTOS.at(-1)[1]).toBeLessThan(PUNTOS[0][1])
  })

  it('la gráfica queda dentro del monograma', () => {
    for (const [x, y] of PUNTOS) {
      expect(x).toBeGreaterThanOrEqual(CAJA.x)
      expect(x).toBeLessThanOrEqual(CAJA.x + CAJA.ancho)
      expect(y).toBeGreaterThanOrEqual(CAJA.y)
      expect(y).toBeLessThanOrEqual(CAJA.y + CAJA.alto)
    }
  })
})

// --- T-009-13: la app es siempre oscura, también por fuera (RF-009-17, RN-009-13) ---

describe('la barra del sistema y el ícono llevan la paleta de David', () => {
  const ONYX = '#0F0F0F'
  const SABLE = '#051229'
  const leer = (ruta) => readFileSync(fileURLToPath(new URL(ruta, import.meta.url)), 'utf8')

  it('index.html: un solo theme-color, Onyx, sin depender del tema del teléfono', () => {
    const indice = leer('../../index.html')
    const colores = [...indice.matchAll(/<meta name="theme-color"([^>]*)>/g)].map(([, atributos]) => atributos)

    expect(colores).toHaveLength(1)
    expect(colores[0]).toContain(`content="${ONYX}"`)
    expect(colores[0]).not.toContain('media=')
    expect(indice).toMatch(/<meta name="color-scheme" content="dark" \/>/)
    expect(indice).toMatch(/apple-mobile-web-app-status-bar-style" content="black"/)
  })

  it('el manifiesto abre la app instalada sobre Onyx', () => {
    const config = leer('../../vite.config.js')

    expect(config).toContain(`background_color: '${ONYX}'`)
    expect(config).toContain(`theme_color: '${ONYX}'`)
  })

  it('el cuadro del ícono es Sable', () => {
    expect(readFileSync(PUBLICO + 'favicon.svg', 'utf8')).toMatch(new RegExp(`<rect [^>]*fill="${SABLE}"`))
  })
})
