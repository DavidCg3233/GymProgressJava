// Cambios sin guardar en el editor (T-012-12 · RN-012-13 · CA-012-11b).

import { describe, expect, it } from 'vitest'

import { huellaDeRutina } from './rutinas.js'

const press = (cambios = {}) => ({ ejercicio: 'e-press', series: 4, reps: 8, tiempo: null, distancia: null, peso: 50, ...cambios })
const sprint = (cambios = {}) => ({ ejercicio: 'e-sprint', series: 3, reps: null, tiempo: 90, distancia: 100, peso: 0, ...cambios })
const rutina = (cambios = {}) => ({ nombre: 'Pecho', dias: [1, 4], ejercicios: [press(), sprint()], ...cambios })
const igual = (otra) => huellaDeRutina(otra) === huellaDeRutina(rutina())

describe('huellaDeRutina (RN-012-13)', () => {
  it.each([
    ['los mismos días en otro orden', { dias: [4, 1] }],
    ['espacios de más en el nombre', { nombre: ' Pecho ' }],
    ['el mismo peso, escrito', { ejercicios: [press({ peso: '50,0' }), sprint()] }],
    ['el mismo tiempo, en minutos', { ejercicios: [press(), sprint({ tiempo: '1:30' })] }],
    ['lo que la pantalla agrega para mostrar', { ejercicios: [press({ subioConRecord: true, nombre: 'X' }), sprint()] }],
  ])('no es un cambio: %s', (_, cambios) => {
    expect(igual(rutina(cambios))).toBe(true)
  })

  it.each([
    ['el nombre', { nombre: 'Pecho y tríceps' }],
    ['un día', { dias: [1] }],
    ['un peso', { ejercicios: [press({ peso: '52,5' }), sprint()] }],
    ['un campo vacío', { ejercicios: [press({ reps: '' }), sprint()] }],
    ['una distancia', { ejercicios: [press(), sprint({ distancia: 200 })] }],
    ['el orden', { ejercicios: [sprint(), press()] }],
    ['un ejercicio menos', { ejercicios: [press()] }],
  ])('es un cambio: %s', (_, cambios) => {
    expect(igual(rutina(cambios))).toBe(false)
  })
})
