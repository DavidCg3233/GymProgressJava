// La medida de una serie y "supera" con ejercicios por tiempo (T-011-02).
// Spec 011 · RN-011-08, 10 · CA-011-06a y la mitad "plancha" de CA-011-06c.
// El ejercicio se describe por su "gana": vacío es por reps (lo de siempre),
// "mas" o "menos" es por tiempo. El tiempo va en décimas de segundo.
// Espejo de backend/tests/reglas/test_medida.py.

import { describe, expect, it } from 'vitest'

import { medida, mejorSerie, referencia, supera } from './progreso.js'

const serie = (peso, tiempo, extra = {}) => ({ peso, tiempo, ...extra })

describe('supera por tiempo (RN-011-08 y 09)', () => {
  it.each([
    ['mas: más peso gana aunque dure menos', 'mas', serie(10, 400), serie(0, 750), true],
    ['mas: mismo peso, más tiempo', 'mas', serie(0, 760), serie(0, 750), true],
    ['mas: empatar no es superar', 'mas', serie(0, 750), serie(0, 750), false],
    ['mas: menos peso no supera', 'mas', serie(0, 900), serie(5, 300), false],
    ['menos: menos tiempo gana', 'menos', serie(0, 138), serie(0, 142), true],
    ['menos: empatar no es superar', 'menos', serie(0, 142), serie(0, 142), false],
    ['menos: más tiempo no supera', 'menos', serie(0, 150), serie(0, 142), false],
    ['menos: el peso no cuenta', 'menos', serie(20, 142), serie(0, 142), false],
  ])('%s', (_, gana, nueva, anterior, esperado) => {
    expect(supera(nueva, anterior, gana)).toBe(esperado)
  })

  it('sin "gana" es por reps, como siempre', () => {
    expect(supera({ peso: 50, reps: 12 }, { peso: 50, reps: 10 })).toBe(true)
    expect(supera({ peso: 50, reps: 12 }, { peso: 50, reps: 10 }, '')).toBe(true)
    expect(medida({ peso: 50, reps: 12 })).toEqual([50, 12])
  })
})

describe('mejor serie por tiempo', () => {
  it('CA-011-06a: en la plancha, más peso gana', () => {
    const series = [serie(0, 600, { id: 1 }), serie(0, 750, { id: 2 }), serie(10, 400, { id: 3 })]

    expect(mejorSerie(series, 'mas').id).toBe(3)
    expect(mejorSerie(series.slice(0, 2), 'mas').id).toBe(2)
  })

  it('en un empate gana la primera (la más antigua)', () => {
    const series = [serie(0, 142, { id: 1 }), serie(0, 138, { id: 2 }), serie(0, 138, { id: 3 })]

    expect(mejorSerie(series, 'menos').id).toBe(2)
  })
})

describe('referencia por tiempo (RN-011-10)', () => {
  it('CA-011-06c: plancha 3 × 45 s con récord de 75 s propone 75 s', () => {
    expect(referencia({ peso: 0, tiempo: 450 }, { peso: 0, tiempo: 750 }, 'mas')).toEqual({
      peso: 0,
      tiempo: 750,
      delRecord: true,
    })
  })

  it('un récord que no supera deja lo previsto', () => {
    expect(referencia({ peso: 0, tiempo: 900 }, { peso: 0, tiempo: 750 }, 'mas')).toEqual({
      peso: 0,
      tiempo: 900,
      delRecord: false,
    })
  })

  it('por reps devuelve lo de siempre', () => {
    expect(referencia({ peso: 50, reps: 10 }, { peso: 60, reps: 8 })).toEqual({ peso: 60, reps: 8, delRecord: true })
  })
})
