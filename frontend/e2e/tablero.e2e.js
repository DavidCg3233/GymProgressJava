// El inicio como tablero, en WebKit (spec 009 · plan 009, sección 6).
// Cada prueba lleva el CA de la spec. Corre contra la app construida, como sin-conexion.e2e.js.

import { expect, test } from '@playwright/test'

import { entrar, TEMPORAL } from './ayudas.js'

test.skip(!TEMPORAL && !process.env.E2E_CONTRASENA, 'Falta E2E_CONTRASENA_TEMPORAL o E2E_CONTRASENA.')

/** Cómo se ve cada pestaña de la barra inferior: caja, escala del ícono y halo. */
async function pestanas(pagina) {
  return pagina.locator('nav[aria-label="Secciones"] button').evaluateAll((botones) =>
    botones.map((boton) => {
      const caja = boton.getBoundingClientRect()
      const icono = boton.querySelector('.icono')
      const matriz = new DOMMatrixReadOnly(getComputedStyle(icono).transform)
      return {
        nombre: boton.textContent.trim(),
        caja: [caja.left, caja.top, caja.width, caja.height].map(Math.round),
        escala: Math.round(matriz.a * 100) / 100,
        // Sin `content` el ::before no existe, aunque su opacidad diga 1.
        halo: getComputedStyle(boton, '::before').content === 'none' ? 0 : Number(getComputedStyle(boton, '::before').opacity),
        transicion: getComputedStyle(icono).transitionDuration,
      }
    }),
  )
}

const alto = (pagina) => pagina.locator('nav[aria-label="Secciones"]').evaluate((barra) => barra.getBoundingClientRect().height)

test.describe('barra inferior (RF-009-16)', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page)
  })

  test('CA-009-16a: la pestaña elegida crece y se enciende; las demás no se mueven', async ({ page }) => {
    const antes = await pestanas(page)
    const altoAntes = await alto(page)
    expect(antes.find((p) => p.nombre === 'Inicio')).toMatchObject({ escala: 1.12, halo: 1 })
    expect(antes.find((p) => p.nombre === 'Progreso')).toMatchObject({ escala: 1, halo: 0 })

    await page.locator('nav[aria-label="Secciones"] button', { hasText: 'Progreso' }).click()
    await expect.poll(async () => (await pestanas(page)).find((p) => p.nombre === 'Progreso').escala).toBe(1.12)

    const despues = await pestanas(page)
    expect(despues.find((p) => p.nombre === 'Progreso')).toMatchObject({ escala: 1.12, halo: 1 })
    expect(despues.find((p) => p.nombre === 'Inicio')).toMatchObject({ escala: 1, halo: 0 })
    // RN-009-12: la barra no cambia de alto, ninguna pestaña se mueve y el área que se toca es la misma.
    expect(await alto(page)).toBe(altoAntes)
    expect(despues.map((p) => p.caja)).toEqual(antes.map((p) => p.caja))
    for (const { caja } of despues) {
      expect(caja[2]).toBeGreaterThanOrEqual(44)
      expect(caja[3]).toBeGreaterThanOrEqual(44)
    }
    // Se anima en 200 ms.
    expect(despues[0].transicion).toBe('0.2s')
  })

  test('CA-RNF-009-03a: con "Reducir movimiento" la elegida queda grande y con halo, sin animarse', async ({ page }) => {
    // El ajuste del iPhone cambia la media query en vivo: no hace falta recargar.
    await page.emulateMedia({ reducedMotion: 'reduce' })

    const inicio = (await pestanas(page)).find((p) => p.nombre === 'Inicio')

    expect(inicio).toMatchObject({ escala: 1.12, halo: 1 })
    expect(parseFloat(inicio.transicion)).toBeLessThan(0.001)
  })
})
