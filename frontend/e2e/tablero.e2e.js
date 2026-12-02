// El inicio como tablero, en WebKit (spec 009 · plan 009, sección 6).
// Cada prueba lleva el CA de la spec. Corre contra la app construida, como sin-conexion.e2e.js.

import { expect, test } from '@playwright/test'

import { entrar, TEMPORAL } from './ayudas.js'
import { CON_DATOS, servirTablero, VACIO } from './datos-del-tablero.js'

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
    // Se espera a que terminen los 200 ms: Progreso grande y encendida; Inicio, en su tamaño y apagada.
    const estado = async () =>
      (await pestanas(page)).filter((p) => ['Inicio', 'Progreso'].includes(p.nombre)).map(({ nombre, escala, halo }) => ({ nombre, escala, halo }))
    await expect
      .poll(estado)
      .toEqual([
        { nombre: 'Inicio', escala: 1, halo: 0 },
        { nombre: 'Progreso', escala: 1.12, halo: 1 },
      ])

    const despues = await pestanas(page)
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

// --- T-009-15: el orden del Inicio y los estados del tablero ----------------
// El servidor del tablero lo pone la prueba (datos-del-tablero.js): así no depende
// de lo que tenga la cuenta. Sin service worker, para que `route` vea los pedidos.

const tableroDe = (pagina) => pagina.getByRole('region', { name: 'Tu progreso' })
const sesionLibre = (pagina) => pagina.getByRole('button', { name: 'Empezar sesión libre' })
const continuar = (pagina) => pagina.getByRole('button', { name: /^Continuar sesión/ })

/** Lo de arriba en la pantalla primero: la `y` de cada uno debe ir creciendo. */
async function enOrden(...localizadores) {
  const alturas = []
  for (const localizador of localizadores) {
    alturas.push((await localizador.boundingBox()).y)
  }
  expect(alturas).toEqual([...alturas].sort((a, b) => a - b))
}

test.describe('el inicio como tablero (RF-009-01, 02, 13)', () => {
  test.use({ serviceWorkers: 'block' })

  test('CA-009-01a: primero lo de hoy y la sesión libre, después el tablero y al final las últimas sesiones', async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    test.skip(await continuar(page).isVisible(), 'La cuenta tiene una sesión abierta: ese caso es el CA-009-01b.')

    await expect(tableroDe(page)).toBeVisible()
    const ordenados = [page.getByRole('heading', { name: /^Hoy/ }), sesionLibre(page), tableroDe(page)]
    const ultimas = page.getByRole('heading', { name: 'Últimas sesiones' })
    if (await ultimas.isVisible()) ordenados.push(ultimas)
    await enOrden(...ordenados)
  })

  test('CA-009-01b: con una sesión en curso, lo primero es continuarla y el tablero sigue debajo', async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    const laAbrimos = !(await continuar(page).isVisible())
    if (laAbrimos) {
      await sesionLibre(page).click()
      await page.getByRole('button', { name: 'Minimizar' }).click()
    }

    await expect(continuar(page)).toBeVisible()
    await expect(tableroDe(page)).toBeVisible()
    await enOrden(continuar(page), tableroDe(page))

    if (laAbrimos) {
      // Sin series confirmadas, terminarla la descarta: la cuenta queda como estaba.
      await continuar(page).click()
      await page.getByRole('button', { name: 'Terminar sesión' }).click()
      await page.getByRole('button', { name: 'Descartar sesión' }).click()
      await expect(sesionLibre(page)).toBeVisible()
      // El descarte viaja por la cola: se espera a que el servidor ya no tenga la sesión abierta.
      await expect
        .poll(async () => (await (await page.request.get('/api/arranque/')).json()).sesion_en_curso ?? null)
        .toBeNull()
    }
  })

  test('CA-009-13a: sin sesiones, solo las opciones de entrenar y una invitación; nada de gráficas, ceros ni racha', async ({ page }) => {
    await servirTablero(page, VACIO)
    await entrar(page)

    await expect(tableroDe(page).getByText('Termina tu primera sesión y aquí verás tu racha, tu constancia y tus récords.')).toBeVisible()
    await expect(page.getByRole('heading', { name: /^Hoy/ }).or(continuar(page))).toBeVisible()
    await expect(tableroDe(page).locator('svg, canvas')).toHaveCount(0)
    await expect(tableroDe(page)).not.toContainText(/\d/)
  })

  test('RNF-009-01: "Hoy toca" no espera al tablero; mientras tanto se ve su silueta', async ({ page }) => {
    await servirTablero(page, CON_DATOS, { demora: 4_000 })
    await entrar(page)

    await expect(page.getByRole('heading', { name: /^Hoy/ }).or(continuar(page))).toBeVisible()
    await expect(tableroDe(page).getByRole('status')).toHaveText('Cargando…')
    await expect(tableroDe(page).getByRole('status')).toBeHidden({ timeout: 10_000 })
  })

  test('CA-RNF-009-02a: sin señal se ven los últimos datos con la hora, nunca un error, y se puede entrenar', async ({ page }) => {
    let respuesta = CON_DATOS
    await servirTablero(page, () => respuesta)
    await entrar(page)
    await expect(tableroDe(page)).toBeVisible()
    await expect(tableroDe(page).getByText(/^Actualizado/)).toBeHidden()

    respuesta = 502
    await page.reload()
    await expect(page.getByRole('button', { name: 'Minimizar' }).or(tableroDe(page))).toBeVisible()
    if (await page.getByRole('button', { name: 'Minimizar' }).isVisible()) {
      await page.getByRole('button', { name: 'Minimizar' }).click()
    }

    await expect(tableroDe(page).getByText(/^Actualizado hoy a las \d{1,2}:\d{2}$/)).toBeVisible()
    await expect(tableroDe(page).locator('[role="alert"]')).toHaveCount(0)
    await expect(sesionLibre(page).or(continuar(page))).toBeEnabled()
  })
})
