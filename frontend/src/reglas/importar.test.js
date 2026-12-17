// La vista previa de importar una rutina (T-010-09).
// Spec 010 · RF-010-01, 03, 04 · flujos 3a a 3d · CA-010-03a, 04a, 05a.
//
// La pantalla solo pinta: lo que decide (qué es nuevo, si se puede guardar,
// cómo queda el texto tras un toque) vive aquí, sin Vue ni red.

import { describe, expect, it } from 'vitest'

import { ejerciciosNuevos, nombreRepetido, puedeGuardar } from './importar.js'
import { aceptarPropuesta, cambiarNombre, hayErrores, leerRutina } from './rutinaEnTexto.js'

const CATALOGO = [
  { id: 'e-banca', nombre: 'Press de banca', grupo: 'g-pecho' },
  { id: 'e-sentadilla', nombre: 'Sentadilla', grupo: 'g-pierna' },
]
const RUTINAS = [{ id: 'r-pierna', nombre: 'Pierna' }]

describe('leerRutina: en qué línea está el nombre', () => {
  it('lo dice aunque haya líneas en blanco antes', () => {
    expect(leerRutina('\n\nPierna\nSentadilla 4x8').lineaDelNombre).toBe(3)
  })

  it('es null si el texto no trae nombre', () => {
    expect(leerRutina('Sentadilla 4x8').lineaDelNombre).toBeNull()
  })
})

describe('aceptarPropuesta (flujo 3c · CA-010-03a)', () => {
  const TEXTO = 'Pecho\nPress inclinado 4x12\nPress de banca 12x4 @2 50 kg'

  it('cambia solo las series y reps de esa línea; el resto queda igual', () => {
    const fila = leerRutina(TEXTO).filas[1]
    expect(fila.propuesta).toEqual([4, 12])

    const corregido = aceptarPropuesta(TEXTO, fila)

    expect(corregido).toBe('Pecho\nPress inclinado 4x12\nPress de banca 4x12 @2 50 kg')
    expect(hayErrores(leerRutina(corregido))).toBe(false)
  })

  it('respeta un número dentro del nombre', () => {
    const texto = 'Pecho\nPress 45 grados 12 x 4'
    const fila = leerRutina(texto).filas[0]

    expect(aceptarPropuesta(texto, fila)).toBe('Pecho\nPress 45 grados 4x12')
  })
})

describe('cambiarNombre (flujo 3d · CA-010-05a)', () => {
  it('reescribe la línea del nombre', () => {
    const texto = 'Pierna\nDías: lunes\nSentadilla 4x8'

    expect(cambiarNombre(texto, 1, 'Pierna B')).toBe('Pierna B\nDías: lunes\nSentadilla 4x8')
  })

  it('si el texto no tenía nombre, lo pone arriba', () => {
    expect(cambiarNombre('Sentadilla 4x8', null, 'Pierna')).toBe('Pierna\nSentadilla 4x8')
  })
})

describe('nombreRepetido (RN-002-01)', () => {
  it.each([
    ['Pierna', true],
    ['pierna', true],
    ['Piérna', true],
    ['Pierna B', false],
    ['', false],
  ])('"%s" → %s', (nombre, repetido) => {
    expect(nombreRepetido(nombre, RUTINAS)).toBe(repetido)
  })
})

describe('ejerciciosNuevos (flujo 3a · CA-010-04a)', () => {
  it('son los que no están en el catálogo, sin mayúsculas ni tildes, una vez cada uno', () => {
    const lectura = leerRutina('Glúteo\nHip thrust 4x10 80 kg\npress de BANCA 4x12\nPatada 3x15\nRemo 12x40')

    expect(ejerciciosNuevos(lectura, CATALOGO)).toEqual([
      { clave: 'hip thrust', nombre: 'Hip thrust', porTiempo: false },
      { clave: 'patada', nombre: 'Patada', porTiempo: false },
    ])
  })
})

describe('puedeGuardar (RF-010-03, 04 · flujo 3d)', () => {
  const contexto = (grupos = {}) => ({ rutinas: RUTINAS, ejercicios: CATALOGO, grupos })

  it('sí, con todo leído y los ejercicios en el catálogo', () => {
    expect(puedeGuardar(leerRutina('Pecho\nPress de banca 4x12 50 kg'), contexto())).toBe(true)
  })

  it('no, mientras una línea tenga error', () => {
    expect(puedeGuardar(leerRutina('Pecho\nPress de banca 12x4 50 kg'), contexto())).toBe(false)
  })

  it('no, si el nombre ya existe', () => {
    expect(puedeGuardar(leerRutina('Pierna\nSentadilla 4x8'), contexto())).toBe(false)
  })

  it('no, hasta elegir el grupo de cada ejercicio nuevo', () => {
    const lectura = leerRutina('Glúteo\nHip thrust 4x10 80 kg')

    expect(puedeGuardar(lectura, contexto())).toBe(false)
    expect(puedeGuardar(lectura, contexto({ 'hip thrust': '' }))).toBe(false)
    expect(puedeGuardar(lectura, contexto({ 'hip thrust': 'g-gluteo' }))).toBe(true)
  })
})
