// Lo escrito en una serie y sin confirmar (T-012-04).
// Spec 012 · RN-012-01, 02, 03, 04 · CA-012-01b, 03a, 03e.

import { describe, expect, it } from 'vitest'

import { escribir, esCambiada, seriesCambiadas } from './borradores.js'
import { confirmarSerie } from './modelo.js'

const porReps = (cambios = {}) => ({ numero: 2, peso: 53, reps: 9, tiempo: null, distancia: null, confirmada: true, ...cambios })
const porTiempo = (cambios = {}) => ({ numero: 1, peso: 0, reps: null, tiempo: 14.2, distancia: 100, confirmada: true, ...cambios })
const escrito = (serie, cambios) => ({ peso: serie.peso, reps: serie.reps, tiempo: serie.tiempo, distancia: serie.distancia, ...cambios })

describe('esCambiada (RN-012-01)', () => {
  it('una confirmada con otro valor escrito está cambiada, y conserva el confirmado', () => {
    const serie = porReps()
    escribir(serie, escrito(serie, { peso: '53,5', reps: 5 }))

    expect(esCambiada(serie)).toBe(true)
    expect([serie.peso, serie.reps, serie.confirmada]).toEqual([53, 9, true])
  })

  it('CA-012-01b: al volver al valor confirmado deja de estarlo', () => {
    const serie = porReps()
    escribir(serie, escrito(serie, { peso: 53.5 }))
    escribir(serie, escrito(serie, { peso: 53 }))

    expect(esCambiada(serie)).toBe(false)
    expect('borrador' in serie).toBe(false)
  })

  it.each([
    ['53,0', porReps(), 'peso'],
    ['53.0', porReps(), 'peso'],
    ['9', porReps(), 'reps'],
    ['14,2', porTiempo(), 'tiempo'],
    ['1:30', porTiempo({ tiempo: 90 }), 'tiempo'],
    ['100', porTiempo(), 'distancia'],
    ['', porTiempo({ distancia: null }), 'distancia'],
  ])('%s es el mismo valor, escrito distinto', (texto, serie, campo) => {
    escribir(serie, escrito(serie, { [campo]: texto }))

    expect(esCambiada(serie)).toBe(false)
  })

  it.each([
    ['', porReps(), 'peso'],
    ['600', porReps(), 'peso'],
    ['abc', porReps(), 'reps'],
    ['1:3', porTiempo(), 'tiempo'],
    ['', porTiempo(), 'distancia'],
  ])('"%s" cuenta como cambio y se conserva tal cual, aunque no sea válido (RN-012-03)', (texto, serie, campo) => {
    escribir(serie, escrito(serie, { [campo]: texto }))

    expect(esCambiada(serie)).toBe(true)
    expect(serie.borrador[campo]).toBe(texto)
  })

  it('una sin confirmar guarda lo escrito, pero no es "cambiada"', () => {
    const serie = porReps({ confirmada: false })
    escribir(serie, escrito(serie, { peso: 50, reps: 8 }))

    expect(esCambiada(serie)).toBe(false)
    expect(serie.borrador).toMatchObject({ peso: 50, reps: 8 })
  })

  it('avisa si hubo algo que guardar', () => {
    const serie = porReps()

    expect(escribir(serie, escrito(serie, {}))).toBe(false)
    expect(escribir(serie, escrito(serie, { reps: 5 }))).toBe(true)
    expect(escribir(serie, escrito(serie, { reps: 5 }))).toBe(false)
    expect(escribir(serie, escrito(serie, {}))).toBe(true)
  })
})

describe('confirmar con un borrador', () => {
  it('toma los valores nuevos y ya no queda nada por confirmar', () => {
    const serie = porReps()
    escribir(serie, escrito(serie, { peso: '53,5', reps: 5 }))

    confirmarSerie(serie, serie.borrador)

    expect(serie).toMatchObject({ peso: 53.5, reps: 5, confirmada: true })
    expect('borrador' in serie).toBe(false)
  })

  it('si no es válido, no cambia nada', () => {
    const serie = porReps()
    escribir(serie, escrito(serie, { peso: '600' }))

    expect(() => confirmarSerie(serie, serie.borrador)).toThrow()
    expect([serie.peso, serie.borrador.peso]).toEqual([53, '600'])
  })
})

describe('seriesCambiadas (RN-012-04)', () => {
  function sesionCon(...ejercicios) {
    return { ejercicios: ejercicios.map(([nombre, control, ...series]) => ({ nombre, control, series })) }
  }

  it('CA-012-03a: una línea por serie, con el valor de antes y el nuevo', () => {
    const cambiada = porReps()
    escribir(cambiada, escrito(cambiada, { peso: '53,5', reps: 5 }))

    const lista = seriesCambiadas(sesionCon(['Press de banca', 'reps', porReps({ numero: 1 }), cambiada]))

    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({ nombre: 'Press de banca', numero: 2, antes: '53 kg × 9', ahora: '53,5 kg × 5' })
    expect(lista[0].serie).toBe(cambiada)
  })

  it('CA-012-03e: por tiempo, con su distancia', () => {
    const cambiada = porTiempo()
    escribir(cambiada, escrito(cambiada, { tiempo: '13,9' }))

    const [linea] = seriesCambiadas(sesionCon(['Sprint', 'tiempo', cambiada]))

    expect([linea.antes, linea.ahora]).toEqual(['14,2 s · 100 m', '13,9 s · 100 m'])
  })

  it.each([
    [porReps(), 'reps', { peso: '600', reps: 5 }, '600 kg × 5'],
    [porReps(), 'reps', { peso: '', reps: 5 }, '— kg × 5'],
    [porReps(), 'reps', { reps: 'abc' }, '53 kg × abc'],
    [porTiempo(), 'tiempo', { tiempo: '1:3' }, '1:3 s · 100 m'],
    [porTiempo(), 'tiempo', { tiempo: '' }, '— s · 100 m'],
  ])('lo que no es válido se muestra como se escribió', (serie, control, cambios, esperado) => {
    escribir(serie, escrito(serie, cambios))

    expect(seriesCambiadas(sesionCon(['X', control, serie]))[0].ahora).toBe(esperado)
  })

  it('las que no están confirmadas no salen (spec 012, fuera de alcance)', () => {
    const pendiente = porReps({ confirmada: false })
    escribir(pendiente, escrito(pendiente, { reps: 5 }))

    expect(seriesCambiadas(sesionCon(['X', 'reps', pendiente]))).toEqual([])
  })
})
