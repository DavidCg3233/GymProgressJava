// Cómo se mide un ejercicio (T-011-12). Spec 011 · RN-011-01, 02 · RN-011-03.
// Espejo de backend/tests/reglas/test_control.py: mismos casos, mismos mensajes.

import { describe, expect, it } from 'vitest'

import { bloqueoDeControl, validarControl } from './ejercicios.js'

const MEDIDA = 'Elige cómo se mide: reps o tiempo.'
const GANA = 'Elige si gana más tiempo o menos tiempo.'

describe('validarControl', () => {
  it.each([
    ['reps', null, { control: 'reps', gana: '' }],
    ['reps', 'mas', { control: 'reps', gana: '' }],
    ['tiempo', 'mas', { control: 'tiempo', gana: 'mas' }],
    ['tiempo', 'menos', { control: 'tiempo', gana: 'menos' }],
  ])('%s con gana %s es válido', (control, gana, esperado) => {
    expect(validarControl(control, gana)).toEqual(esperado)
  })

  it.each([
    ['tiempo', null, GANA],
    ['tiempo', '', GANA],
    ['tiempo', 'igual', GANA],
    ['peso', null, MEDIDA],
    ['', null, MEDIDA],
  ])('%s con gana %s se rechaza', (control, gana, mensaje) => {
    expect(() => validarControl(control, gana)).toThrow(mensaje)
  })
})

describe('bloqueoDeControl (RN-011-03)', () => {
  const plancha = { id: 'e-plancha', nombre: 'Plancha' }
  const vacio = { ultimaVez: {}, rutinas: [] }

  it('un ejercicio nuevo o sin uso se puede cambiar', () => {
    expect(bloqueoDeControl(null, vacio)).toBe('')
    expect(bloqueoDeControl(plancha, vacio)).toBe('')
  })

  it('con series registradas, no', () => {
    const ultimaVez = { plancha: { series: [{ numero: 1 }] } }

    expect(bloqueoDeControl(plancha, { ...vacio, ultimaVez })).toBe('Ya tiene series registradas: crea otro ejercicio.')
  })

  it('en una rutina, tampoco', () => {
    const rutinas = [{ ejercicios: [{ ejercicio: 'e-plancha' }] }]

    expect(bloqueoDeControl(plancha, { ...vacio, rutinas })).toBe('Ya está en una rutina: crea otro ejercicio.')
  })
})
