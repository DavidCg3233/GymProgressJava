// La vista previa de importar con ejercicios por tiempo (T-011-18).
// Spec 011 · RN-011-13 · CA-011-09a.

import { describe, expect, it } from 'vitest'

import { ejerciciosNuevos, errorDeTipo, puedeGuardar } from './importar.js'
import { leerRutina } from './rutinaEnTexto.js'

const CATALOGO = [
  { id: 'e1', nombre: 'Plancha', control: 'tiempo', gana: 'mas' },
  { id: 'e2', nombre: 'Press de banca', control: 'reps', gana: '' },
  // Uno de antes de la 011, sin control: es por reps.
  { id: 'e3', nombre: 'Curl' },
]
const TEXTO = 'Pista\nPlancha 3x1:00 10 kg\nSprint 6x15s 100m\nPress de banca 4x30s'

describe('importar por tiempo', () => {
  const lectura = leerRutina(TEXTO)

  it('CA-011-09a: Sprint es nuevo y por tiempo; la plancha no es nueva', () => {
    expect(ejerciciosNuevos(lectura, CATALOGO)).toEqual([{ clave: 'sprint', nombre: 'Sprint', porTiempo: true }])
  })

  it('CA-011-09a: el press llega con tiempo y se mide en reps', () => {
    expect(lectura.filas.map((fila) => errorDeTipo(fila, CATALOGO))).toEqual([null, null, 'Press de banca se mide en reps.'])
  })

  it('al revés también: la plancha con reps se mide en tiempo; el de antes de la 011 es por reps', () => {
    const otra = leerRutina('Core\nPlancha 3x45\nCurl 3x30s')
    expect(otra.filas.map((fila) => errorDeTipo(fila, CATALOGO))).toEqual(['Plancha se mide en tiempo.', 'Curl se mide en reps.'])
  })

  it('no se puede guardar con un error de tipo, ni con un nuevo por tiempo sin "Gana"', () => {
    const sinPress = leerRutina('Pista\nPlancha 3x1:00 10 kg\nSprint 6x15s 100m')
    const base = { rutinas: [], ejercicios: CATALOGO, grupos: { sprint: 'g-pierna' } }
    expect(puedeGuardar(lectura, { ...base, ganas: { sprint: 'menos' } })).toBe(false)
    expect(puedeGuardar(sinPress, { ...base, ganas: {} })).toBe(false)
    expect(puedeGuardar(sinPress, { ...base, ganas: { sprint: 'menos' } })).toBe(true)
  })

  it('un nuevo por reps no necesita "Gana"', () => {
    const remo = leerRutina('Espalda\nRemo Meadows 4x10 80 kg')
    expect(ejerciciosNuevos(remo, CATALOGO)).toEqual([{ clave: 'remo meadows', nombre: 'Remo Meadows', porTiempo: false }])
    expect(puedeGuardar(remo, { rutinas: [], ejercicios: CATALOGO, grupos: { 'remo meadows': 'g' } })).toBe(true)
  })
})
