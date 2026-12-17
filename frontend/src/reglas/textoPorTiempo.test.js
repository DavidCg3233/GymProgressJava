// Ejercicios por tiempo en el texto de la spec 010 (T-011-17).
// Spec 011 · RF-011-09 · RN-011-13 · CA-011-09a, 09b.
// La misma tabla vive en backend/tests/reglas/test_texto_por_tiempo.py.
// `tiempo` de una línea leída va en décimas; en una rutina guardada, en segundos.

import { describe, expect, it } from 'vitest'

import { escribirRutina, leerLinea, leerRutina } from './rutinaEnTexto.js'

// [línea, [nombre, series, tiempo en décimas, distancia, peso]]
const LINEAS_POR_TIEMPO = [
  ['Plancha 3x45s', ['Plancha', 3, 450, null, 0]],
  ['Sprint 6x15s 100m', ['Sprint', 6, 150, 100, 0]],
  ['Plancha 3x60s 10 kg', ['Plancha', 3, 600, null, 10]],
  ['Plancha 3x1:00 10 kg', ['Plancha', 3, 600, null, 10]],
  ['Plancha 3x45 s', ['Plancha', 3, 450, null, 0]],
  ['Sprint 6x13,8s 100 m', ['Sprint', 6, 138, 100, 0]],
  ['Remo ergómetro 1x2min', ['Remo ergómetro', 1, 1200, null, 0]],
  ['Remo ergómetro 1x1:30,5', ['Remo ergómetro', 1, 905, null, 0]],
  ['Plancha 3 x 30 seg', ['Plancha', 3, 300, null, 0]],
  ['Remo ergómetro 1x5:30 1,5km @8', ['Remo ergómetro', 1, 3300, 1500, 0]],
  ['Trineo 4x20s 20m 40 kg', ['Trineo', 4, 200, 20, 40]],
]

const LINEAS_POR_TIEMPO_CON_ERROR = [
  ['Plancha 3x0s', 'entre 1 s y 60 min'],
  ['Plancha 3x61min', 'entre 1 s y 60 min'],
  ['Sprint 6x13,85s', 'una sola décima'],
  ['Sprint 6x15s 0m', 'entre 1 m y 50 km'],
  ['Sprint 6x15s 1,5m', 'metros enteros'],
  ['Plancha 12x45s', 'series'],
  ['Sprint 6x15s 100m 20 lb', 'Solo se admite kg'],
]

describe('leerLinea por tiempo', () => {
  it.each(LINEAS_POR_TIEMPO)('lee "%s"', (linea, [nombre, series, tiempo, distancia, peso]) => {
    const leida = leerLinea(linea)
    expect(leida.error).toBeNull()
    expect([leida.nombre, leida.series, leida.reps, leida.tiempo, leida.distancia, leida.peso]).toEqual([
      nombre, series, null, tiempo, distancia, peso,
    ])
  })

  it.each(LINEAS_POR_TIEMPO_CON_ERROR)('"%s" se rechaza: %s', (linea, fragmento) => {
    const leida = leerLinea(linea)
    expect(leida.error?.toLowerCase()).toContain(fragmento.toLowerCase())
  })

  it('sin unidad sigue siendo reps', () => {
    const leida = leerLinea('Plancha 3x45')
    expect([leida.reps, leida.tiempo]).toEqual([45, null])
  })

  it('una rutina mezcla reps y tiempo', () => {
    const rutina = leerRutina('Core\nPlancha 3x1:30\nCrunch 3x20\nSprint 6x15s 100m')
    expect(rutina.errores).toEqual([])
    expect(rutina.filas.map((f) => [f.nombre, f.reps, f.tiempo, f.distancia])).toEqual([
      ['Plancha', null, 900, null],
      ['Crunch', 20, null, null],
      ['Sprint', null, 150, 100],
    ])
  })
})

describe('escribirRutina por tiempo (CA-011-09b)', () => {
  const PISTA = {
    nombre: 'Pista',
    dias: [],
    ejercicios: [
      { nombre: 'Plancha', series: 3, reps: null, tiempo: 90, distancia: null, peso: 0 },
      { nombre: 'Sprint', series: 6, reps: null, tiempo: 15, distancia: 100, peso: 0 },
      { nombre: 'Plancha lastrada', series: 3, reps: null, tiempo: 13.8, distancia: null, peso: 10 },
      { nombre: 'Remo ergómetro', series: 1, reps: null, tiempo: 330, distancia: 1500, peso: 0 },
      { nombre: 'Crunch', series: 3, reps: 20, tiempo: null, distancia: null, peso: 0 },
    ],
  }

  it('escribe "Plancha 3x1:30" y "Sprint 6x15s 100m"', () => {
    expect(escribirRutina(PISTA).split('\n')).toEqual([
      'Pista',
      'Plancha 3x1:30',
      'Sprint 6x15s 100m',
      'Plancha lastrada 3x13,8s 10 kg',
      'Remo ergómetro 1x5:30 1,5km',
      'Crunch 3x20 PC',
    ])
  })

  it('lo escrito se vuelve a leer igual', () => {
    const leida = leerRutina(escribirRutina(PISTA))
    expect(leida.errores).toEqual([])
    expect(leida.filas.map((f) => [f.nombre, f.series, f.reps, f.tiempo === null ? null : f.tiempo / 10, f.distancia, f.peso])).toEqual(
      PISTA.ejercicios.map((e) => [e.nombre, e.series, e.reps, e.tiempo, e.distancia, e.peso]),
    )
  })
})
