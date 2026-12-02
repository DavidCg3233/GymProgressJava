// T-007-33: la app instalada se pone al día sola, sin que haya que cerrarla.
import { describe, expect, it, vi } from 'vitest'

import { vigilarActualizaciones } from './actualizaciones.js'

function documentoFalso() {
  const documento = new EventTarget()
  documento.visibilityState = 'visible'
  documento.cambiar = (estado) => {
    documento.visibilityState = estado
    documento.dispatchEvent(new Event('visibilitychange'))
  }
  return documento
}

function preparar({ ocupado = false } = {}) {
  const documento = documentoFalso()
  const registro = { update: vi.fn(() => Promise.resolve()) }
  const recargar = vi.fn()
  const estado = { ocupado }
  const vigilancia = vigilarActualizaciones({ registro, documento, recargar, ocupado: () => estado.ocupado })
  return { documento, registro, recargar, estado, vigilancia }
}

describe('buscar una versión nueva (T-007-33)', () => {
  it('la busca cada vez que se vuelve a la app', () => {
    const { documento, registro } = preparar()

    documento.cambiar('hidden')
    documento.cambiar('visible')
    documento.cambiar('hidden')
    documento.cambiar('visible')

    expect(registro.update).toHaveBeenCalledTimes(2)
  })

  it('no la busca al salir de la app', () => {
    const { documento, registro } = preparar()

    documento.cambiar('hidden')

    expect(registro.update).not.toHaveBeenCalled()
  })

  it('sin señal no rompe nada: el error de la búsqueda se ignora', async () => {
    const { documento, registro } = preparar()
    registro.update.mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')))

    documento.cambiar('hidden')
    documento.cambiar('visible')
    await Promise.resolve()

    expect(registro.update).toHaveBeenCalledTimes(1)
  })
})

describe('aplicar la versión nueva (T-007-33)', () => {
  it('sin una sesión abierta recarga en el acto', () => {
    const { vigilancia, recargar } = preparar()

    vigilancia.alHaberVersionNueva()

    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('con una sesión abierta espera a que salgas de la app para no cortarte una serie', () => {
    const { vigilancia, recargar, documento } = preparar({ ocupado: true })

    vigilancia.alHaberVersionNueva()
    expect(recargar).not.toHaveBeenCalled()

    documento.cambiar('hidden')
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('recarga una sola vez aunque salgas varias veces', () => {
    const { vigilancia, recargar, documento } = preparar({ ocupado: true })

    vigilancia.alHaberVersionNueva()
    documento.cambiar('hidden')
    documento.cambiar('visible')
    documento.cambiar('hidden')

    expect(recargar).toHaveBeenCalledTimes(1)
  })
})
