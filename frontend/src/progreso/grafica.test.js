// Escalas de la gráfica de evolución (T-004-14 · RF-004-09 · plan 004, sección 6).

import { describe, expect, it } from 'vitest'

import { puntosDeLaGrafica } from './grafica.js'

const AREA = { ancho: 300, alto: 160, margen: 20 }

describe('puntos de la gráfica', () => {
  it('sin valores no hay puntos', () => {
    expect(puntosDeLaGrafica([], AREA).puntos).toEqual([])
  })

  it('un solo punto queda en el centro', () => {
    const { puntos } = puntosDeLaGrafica([35], AREA)

    expect(puntos).toEqual([{ x: 150, y: 80 }])
  })

  it('valores iguales forman una línea plana en el medio', () => {
    const { puntos } = puntosDeLaGrafica([35, 35, 35], AREA)

    expect(puntos.map((p) => p.y)).toEqual([80, 80, 80])
    expect(puntos.map((p) => p.x)).toEqual([20, 150, 280])
  })

  it('el mayor queda arriba y el menor abajo, dentro del margen', () => {
    const { puntos, minimo, maximo } = puntosDeLaGrafica([30, 35, 32.5], AREA)

    expect([minimo, maximo]).toEqual([30, 35])
    expect(puntos[1].y).toBe(20) // 35 arriba
    expect(puntos[0].y).toBe(140) // 30 abajo
    expect(puntos[2].y).toBe(80)
  })

  it('valores grandes no se salen del área', () => {
    const { puntos } = puntosDeLaGrafica([755, 12000, 3000], AREA)

    for (const { x, y } of puntos) {
      expect(x).toBeGreaterThanOrEqual(20)
      expect(x).toBeLessThanOrEqual(280)
      expect(y).toBeGreaterThanOrEqual(20)
      expect(y).toBeLessThanOrEqual(140)
    }
  })
})

describe('B-06: el peso contra la fecha (HU-003-03)', () => {
  const xDe = (valores, fechas) => puntosDeLaGrafica(valores, AREA, null, fechas).puntos.map(({ x }) => x)

  it('la distancia entre puntos sale de los días que pasaron: 10, 8 y 2', () => {
    expect(xDe([72.6, 72.9, 73.1, 73.9], ['2026-12-08', '2026-12-18', '2026-12-26', '2026-12-28'])).toEqual([20, 150, 254, 280])
  })

  it('cruza el fin de mes y de año', () => {
    expect(xDe([70, 71, 72], ['2026-12-31', '2027-01-01', '2027-01-02'])).toEqual([20, 150, 280])
  })

  it('un solo registro sigue en el centro', () => {
    expect(xDe([70], ['2026-12-28'])).toEqual([150])
  })
})

describe('línea de referencia: el peso objetivo (T-003-08 · RF-003-07)', () => {
  it('sin referencia no hay línea', () => {
    expect(puntosDeLaGrafica([80, 79], AREA).referencia).toBeNull()
  })

  it('una referencia dentro del rango cae entre los puntos', () => {
    const { referencia, minimo, maximo } = puntosDeLaGrafica([80, 70], AREA, 75)

    expect([minimo, maximo]).toEqual([70, 80])
    expect(referencia).toBe(80)
  })

  it('una referencia por debajo de todos los pesos amplía el rango para que se vea', () => {
    const { puntos, referencia, minimo } = puntosDeLaGrafica([80, 79], AREA, 75)

    expect(minimo).toBe(75)
    expect(referencia).toBe(140) // abajo del todo
    expect(puntos[0].y).toBe(20) // 80 sigue arriba
  })

  it('un solo peso igual al objetivo deja ambos en el medio', () => {
    const { puntos, referencia } = puntosDeLaGrafica([75], AREA, 75)

    expect([puntos[0].y, referencia]).toEqual([80, 80])
  })
})
