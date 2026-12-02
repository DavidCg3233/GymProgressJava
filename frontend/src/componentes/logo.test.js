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
