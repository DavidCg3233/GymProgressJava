// Guarda contra el doble toque (T-012-02 · RN-012-07).

import { describe, expect, it } from 'vitest'

import { crearGuardaDeToques } from './toques.js'

function guardaConReloj() {
  let ahora = 1_000
  const guarda = crearGuardaDeToques({ ahora: () => ahora })
  return { cuenta: guarda, pasan: (ms) => (ahora += ms) }
}

describe('crearGuardaDeToques (RN-012-07)', () => {
  it('el primer toque cuenta', () => {
    expect(guardaConReloj().cuenta()).toBe(true)
  })

  it.each([
    [0, false],
    [200, false], // CA-012-05a y 10a: 0,2 segundos
    [499, false],
    [500, true],
    [1000, true], // CA-012-05b: 1 segundo
  ])('un segundo toque a los %i ms: ¿cuenta? %s', (ms, esperado) => {
    const { cuenta, pasan } = guardaConReloj()
    cuenta()
    pasan(ms)

    expect(cuenta()).toBe(esperado)
  })

  it('los toques ignorados no alargan la espera', () => {
    const { cuenta, pasan } = guardaConReloj()
    cuenta()
    pasan(300)
    cuenta()
    pasan(200)

    expect(cuenta()).toBe(true)
  })

  it('si el reloj del celular retrocede, no se queda bloqueada', () => {
    const { cuenta, pasan } = guardaConReloj()
    cuenta()
    pasan(-60_000)

    expect(cuenta()).toBe(true)
  })
})
