// La serie viaja con la forma que le toca (T-011-10). Spec 011 · RNF-011-02.

import { describe, expect, it } from 'vitest'

import { guardarSerie } from './operaciones.js'

const MOMENTO = new Date('2026-12-12T18:00:00Z')

describe('guardarSerie', () => {
  it('una serie de reps lleva reps y nada de tiempo, como antes de la 011', () => {
    const { cuerpo } = guardarSerie({ id: 'e1' }, { id: 's1', numero: 1, peso: 30, reps: 10, tiempo: null, confirmada: true }, MOMENTO)

    expect(cuerpo).toEqual({ ejercicio: 'e1', numero: 1, peso: 30, reps: 10, confirmada: true, momento: MOMENTO.toISOString() })
  })

  it('una serie por tiempo lleva tiempo y distancia, sin reps', () => {
    const serie = { id: 's2', numero: 2, peso: 0, reps: null, tiempo: 14.2, distancia: 100, confirmada: true }

    const operacion = guardarSerie({ id: 'e2' }, serie, MOMENTO)

    expect(operacion).toEqual({
      metodo: 'PUT',
      url: '/api/series/s2/',
      cuerpo: { ejercicio: 'e2', numero: 2, peso: 0, tiempo: 14.2, distancia: 100, confirmada: true, momento: MOMENTO.toISOString() },
    })
  })

  it('sin distancia viaja null', () => {
    const { cuerpo } = guardarSerie({ id: 'e3' }, { id: 's3', numero: 1, peso: 10, tiempo: 45, confirmada: true }, MOMENTO)

    expect(cuerpo).toMatchObject({ tiempo: 45, distancia: null })
    expect(cuerpo).not.toHaveProperty('reps')
  })
})
