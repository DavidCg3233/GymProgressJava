// Compartir una rutina como texto (T-010-07 · RF-010-06 · RNF-010-01).

import { describe, expect, it, vi } from 'vitest'

import { compartirTexto } from './compartir.js'

const TEXTO = 'Pierna\nDías: lunes\nSentadilla 4x8 82,5 kg\nZancadas 3x12 PC'

function navegador({ share, writeText } = {}) {
  return {
    share: share === undefined ? undefined : vi.fn(share),
    clipboard: { writeText: vi.fn(writeText ?? (async () => {})) },
  }
}

describe('compartirTexto', () => {
  it('con hoja de compartir, le pasa el texto y no copia', async () => {
    const nav = navegador({ share: async () => {} })

    expect(await compartirTexto(TEXTO, nav)).toBe('compartido')
    expect(nav.share).toHaveBeenCalledWith({ text: TEXTO })
    expect(nav.clipboard.writeText).not.toHaveBeenCalled()
  })

  it('sin hoja de compartir, copia', async () => {
    const nav = navegador()

    expect(await compartirTexto(TEXTO, nav)).toBe('copiado')
    expect(nav.clipboard.writeText).toHaveBeenCalledWith(TEXTO)
  })

  it.each([
    ['el usuario la cierra', 'AbortError'],
    ['la hoja falla', 'NotAllowedError'],
  ])('si %s, copia (plan 010, 4.3)', async (_, nombre) => {
    const nav = navegador({
      share: async () => {
        throw new DOMException('no', nombre)
      },
    })

    expect(await compartirTexto(TEXTO, nav)).toBe('copiado')
    expect(nav.clipboard.writeText).toHaveBeenCalledWith(TEXTO)
  })

  it('si tampoco se puede copiar, lo dice en vez de romperse', async () => {
    const nav = navegador({
      writeText: async () => {
        throw new DOMException('no', 'NotAllowedError')
      },
    })

    expect(await compartirTexto(TEXTO, nav)).toBe('fallo')
  })

  it('sin portapapeles ni hoja, también dice fallo', async () => {
    expect(await compartirTexto(TEXTO, {})).toBe('fallo')
  })
})
