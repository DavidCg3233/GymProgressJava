// Preguntar antes de salir con cambios (T-012-12 · RF-012-11 · CA-012-11a, 11b).

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { descartarYSalir, intentarSalir, salida, seguirEditando, vigilarSalida } from './salida.js'

describe('intentarSalir', () => {
  let conCambios
  let soltar

  beforeEach(() => {
    soltar?.()
    seguirEditando()
    conCambios = true
    soltar = vigilarSalida(() => conCambios)
  })

  it('CA-012-11b: sin cambios sale de una vez', () => {
    conCambios = false
    const irse = vi.fn()
    intentarSalir(irse)
    expect(irse).toHaveBeenCalledOnce()
    expect(salida.preguntando).toBe(false)
  })

  it('CA-012-11a: con cambios pregunta y no sale', () => {
    const irse = vi.fn()
    intentarSalir(irse)
    expect(irse).not.toHaveBeenCalled()
    expect(salida.preguntando).toBe(true)
  })

  it('"Seguir editando" olvida a dónde iba', () => {
    const irse = vi.fn()
    intentarSalir(irse)
    seguirEditando()
    descartarYSalir()
    expect(irse).not.toHaveBeenCalled()
    expect(salida.preguntando).toBe(false)
  })

  it('"Descartar" sale al último destino pedido, una sola vez', () => {
    const [aRutinas, aProgreso] = [vi.fn(), vi.fn()]
    intentarSalir(aRutinas)
    intentarSalir(aProgreso)
    descartarYSalir()
    descartarYSalir()
    expect(aRutinas).not.toHaveBeenCalled()
    expect(aProgreso).toHaveBeenCalledOnce()
  })

  it('cuando nadie vigila, no pregunta', () => {
    soltar()
    const irse = vi.fn()
    intentarSalir(irse)
    expect(irse).toHaveBeenCalledOnce()
  })
})
