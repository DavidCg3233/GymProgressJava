// Una cifra que cuenta hasta su valor (T-009-16 · RNF-009-03 · plan 009, sección 4.5).
//
// El reloj es falso: requestAnimationFrame se simula con un cuadro cada 16 ms.

import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DURACION_DEL_CONTEO, usarConteo } from './usarConteo.js'

let reducido = false

beforeEach(() => {
  reducido = false
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  globalThis.requestAnimationFrame = (avisar) => setTimeout(() => avisar(performance.now()), 16)
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
  globalThis.matchMedia = (consulta) => ({ matches: consulta === '(prefers-reduced-motion: reduce)' && reducido })
})

afterEach(() => {
  vi.useRealTimers()
  delete globalThis.requestAnimationFrame
  delete globalThis.cancelAnimationFrame
  delete globalThis.matchMedia
})

function contar(fuente) {
  const alcance = effectScope()
  const cifra = alcance.run(() => usarConteo(fuente))
  return { cifra, apagar: () => alcance.stop() }
}

describe('usarConteo', () => {
  it('cuenta desde 0 hasta el valor en 600 ms, con salida fuerte, y termina exacto', () => {
    const { cifra } = contar(() => 2580)

    expect(cifra.value).toBe(0)
    vi.advanceTimersByTime(DURACION_DEL_CONTEO / 4)
    // Salida fuerte: a un cuarto del tiempo ya pasó de la mitad.
    expect(cifra.value).toBeGreaterThan(2580 / 2)
    expect(cifra.value).toBeLessThan(2580)
    expect(Number.isInteger(cifra.value)).toBe(true)

    vi.advanceTimersByTime(DURACION_DEL_CONTEO)
    expect(cifra.value).toBe(2580)
    expect(DURACION_DEL_CONTEO).toBeLessThanOrEqual(600)
  })

  it('CA-RNF-009-03a: con "Reducir movimiento" muestra el valor final de una vez', () => {
    reducido = true

    const { cifra } = contar(() => 6)

    expect(cifra.value).toBe(6)
  })

  it('si el valor cambia, cuenta desde donde estaba hasta el nuevo', async () => {
    const valor = ref(10)
    const { cifra } = contar(() => valor.value)
    vi.advanceTimersByTime(DURACION_DEL_CONTEO + 50)

    valor.value = 4
    await nextTick()
    vi.advanceTimersByTime(16)
    expect(cifra.value).toBeLessThan(10)
    expect(cifra.value).toBeGreaterThanOrEqual(4)

    vi.advanceTimersByTime(DURACION_DEL_CONTEO)
    expect(cifra.value).toBe(4)
  })

  it('sin valor (null) no inventa un cero que cuente', () => {
    const { cifra } = contar(() => null)

    vi.advanceTimersByTime(DURACION_DEL_CONTEO)

    expect(cifra.value).toBeNull()
  })

  it('al desmontarse deja de pedir cuadros', () => {
    const { cifra, apagar } = contar(() => 100)
    vi.advanceTimersByTime(48)
    const antes = cifra.value

    apagar()
    vi.advanceTimersByTime(DURACION_DEL_CONTEO)

    expect(cifra.value).toBe(antes)
  })
})
