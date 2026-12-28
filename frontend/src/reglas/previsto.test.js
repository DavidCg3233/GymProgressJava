// Lo previsto de un ejercicio en el editor de rutinas (T-011-13).
// Spec 011 · RF-011-04 · RN-011-04 a 06 · CA-011-04a, 04b.

import { describe, expect, it } from 'vitest'

import { nuevoPrevisto, validarPrevisto, validarPrevistos } from './previsto.js'

describe('validarPrevisto', () => {
  it('por reps viaja como siempre', () => {
    expect(validarPrevisto({ ejercicio: 'e1', control: 'reps', series: '4', reps: '10', peso: '60' })).toEqual({
      ejercicio: 'e1', series: 4, reps: 10, peso: 60,
    })
  })

  it('una rutina guardada antes de la 011 (sin control) es por reps', () => {
    expect(validarPrevisto({ ejercicio: 'e1', series: 3, reps: 12, peso: 0 })).toEqual({ ejercicio: 'e1', series: 3, reps: 12, peso: 0 })
  })

  it.each([
    [{ tiempo: 15, distancia: 100, peso: 0 }, { tiempo: 15, distancia: 100, peso: 0 }],
    [{ tiempo: '13,8', distancia: '', peso: 0 }, { tiempo: 13.8, distancia: null, peso: 0 }],
    [{ tiempo: '1:30', distancia: null, peso: '10' }, { tiempo: 90, distancia: null, peso: 10 }],
  ])('por tiempo %o viaja en segundos y metros', (campos, esperado) => {
    expect(validarPrevisto({ ejercicio: 'e2', control: 'tiempo', series: 6, ...campos })).toEqual({ ejercicio: 'e2', series: 6, ...esperado })
  })

  it.each([
    [{ tiempo: 0 }, 'El tiempo debe estar entre 1 s y 60 min.'],
    [{ tiempo: 3601 }, 'El tiempo debe estar entre 1 s y 60 min.'],
    [{ tiempo: '12,34' }, 'El tiempo admite una sola décima.'],
    [{ tiempo: 15, distancia: 0 }, 'La distancia debe estar entre 1 m y 50 km.'],
    [{ tiempo: 15, distancia: 50001 }, 'La distancia debe estar entre 1 m y 50 km.'],
  ])('CA-011-04b: %o se rechaza', (campos, mensaje) => {
    expect(() => validarPrevisto({ ejercicio: 'e2', control: 'tiempo', series: 3, peso: 0, ...campos })).toThrow(mensaje)
  })
})

describe('validarPrevistos', () => {
  const press = { ejercicio: 'e1', nombre: 'Press de banca', series: 3, reps: 10, peso: 60 }
  const prensa = { ejercicio: 'e2', nombre: 'Prensa', series: 3, reps: 10, peso: 100 }

  it('todos válidos: viajan en orden', () => {
    expect(validarPrevistos([press, prensa]).map((previsto) => previsto.ejercicio)).toEqual(['e1', 'e2'])
  })

  it.each([
    [{ peso: '20 kilos' }, 'Prensa: el peso debe ser un número.'],
    [{ series: 11 }, 'Prensa: las series previstas van de 1 a 10.'],
  ])('B-08: con %o, el error dice en cuál ejercicio', (campos, mensaje) => {
    expect(() => validarPrevistos([press, { ...prensa, ...campos }])).toThrow(mensaje)
  })
})

describe('nuevoPrevisto', () => {
  const sprint = { id: 'e-sprint', nombre: 'Sprint', control: 'tiempo', gana: 'menos' }
  const press = { id: 'e-press', nombre: 'Press', control: 'reps', gana: '' }

  it('por reps, con el récord o 10 reps sin peso', () => {
    expect(nuevoPrevisto(press, 'Pecho', { peso: 60, reps: 8 })).toMatchObject({ control: 'reps', series: 3, reps: 8, peso: 60 })
    expect(nuevoPrevisto(press, 'Pecho', null)).toMatchObject({ reps: 10, peso: 0, tiempo: null })
  })

  it('por tiempo, con el récord sin distancia o 30 s', () => {
    expect(nuevoPrevisto(sprint, 'Pierna', null)).toMatchObject({ control: 'tiempo', gana: 'menos', reps: null, tiempo: 30, distancia: null, peso: 0 })
    expect(nuevoPrevisto({ ...sprint, gana: 'mas' }, 'Abdomen', { peso: 10, tiempo: 75, distancia: null })).toMatchObject({ tiempo: 75, peso: 10 })
  })

  it('un ejercicio de antes de la 011 (sin control) es por reps', () => {
    expect(nuevoPrevisto({ id: 'e', nombre: 'X' }, 'Pecho', null)).toMatchObject({ control: 'reps', gana: '', reps: 10 })
  })
})
