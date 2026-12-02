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

// --- T-009-16: la racha y las cifras de la semana ----------------------------

const VERDE = 'rgb(34, 197, 94)'
const GRIS = 'rgb(161, 161, 170)'
const colorDe = (localizador) => localizador.evaluate((el) => getComputedStyle(el).color)
const conSemana = (semana, racha = CON_DATOS.racha) => ({ ...CON_DATOS, racha, semana: { ...CON_DATOS.semana, ...semana } })

test.describe('la racha y las cifras de la semana (RF-009-03, 04)', () => {
  test.use({ serviceWorkers: 'block' })

  test('CA-009-04a: racha, sesiones frente a la meta, volumen con su cambio en verde y series', async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    const tablero = tableroDe(page)

    await expect(tablero.getByRole('button', { name: /Racha/ })).toContainText('3 semanas')
    await expect(tablero.getByRole('button', { name: /Sesiones/ })).toContainText('1 de 4')
    await expect(tablero.getByRole('button', { name: /Volumen/ })).toContainText('2.580 kg')
    await expect(tablero.getByRole('button', { name: /Series/ })).toContainText('6')
    // RN-009-14: un volumen que sube es un logro.
    expect(await colorDe(tablero.getByText('+20 %'))).toBe(VERDE)
  })

  test('RNF-009-05: cada cifra explica cómo se calcula al tocarla', async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    const volumen = tableroDe(page).getByRole('button', { name: /Volumen/ })

    await volumen.click()

    await expect(volumen).toHaveAttribute('aria-expanded', 'true')
    await expect(tableroDe(page).getByText(/semana pasada hasta el mismo día/)).toBeVisible()
    await tableroDe(page).getByRole('button', { name: /Racha/ }).click()
    await expect(volumen).toHaveAttribute('aria-expanded', 'false')
    await expect(tableroDe(page).getByText(/Semanas seguidas/)).toBeVisible()
  })

  test('CA-009-03b y 04b: racha en 0, volumen que baja en gris y sin porcentaje si la semana pasada fue 0', async ({ page }) => {
    let datos = conSemana({ cambio_volumen: -5 }, 0)
    await servirTablero(page, () => datos)
    await entrar(page)
    const tablero = tableroDe(page)

    await expect(tablero.getByText('Empieza tu racha esta semana')).toBeVisible()
    expect(await colorDe(tablero.getByText('−5 %'))).toBe(GRIS)

    datos = conSemana({ cambio_volumen: null })
    await page.reload()
    await expect(tablero.getByRole('button', { name: /Volumen/ })).toContainText('2.580 kg')
    await expect(tablero.getByRole('button', { name: /Volumen/ })).not.toContainText('%')
  })

  test('CA-009-04c: con meta 4 y 2 sesiones el anillo está lleno a la mitad; al cumplir, se pone verde', async ({ page }) => {
    let datos = conSemana({ sesiones: 2, meta: 4 })
    await servirTablero(page, () => datos)
    await entrar(page)
    // El anillo es dibujo (aria-hidden): el botón ya dice "2 de 4".
    await expect(tableroDe(page).getByRole('button', { name: /Sesiones/ })).toContainText('2 de 4')
    const anillo = tableroDe(page).locator('.anillo')

    await expect.poll(() => anillo.getAttribute('data-lleno')).toBe('0.5')
    await expect
      .poll(() => anillo.locator('.anillo__avance').evaluate((c) => parseFloat(getComputedStyle(c).strokeDashoffset) / c.getTotalLength()))
      .toBeCloseTo(0.5, 1)

    datos = conSemana({ sesiones: 4, meta: 4 })
    await page.reload()
    const lleno = tableroDe(page).locator('.anillo[data-lleno="1"]')
    await expect.poll(() => lleno.locator('.anillo__avance').evaluate((c) => getComputedStyle(c).stroke)).toBe(VERDE)
  })

  test('sin meta: las sesiones de la semana sin anillo', async ({ page }) => {
    await servirTablero(page, conSemana({ sesiones: 2, meta: null }))
    await entrar(page)

    await expect(tableroDe(page).getByRole('button', { name: /Sesiones/ })).toContainText('2')
    await expect(tableroDe(page).locator('.anillo')).toHaveCount(0)
  })

  test('CA-RNF-009-03a: con "Reducir movimiento" las cifras aparecen en su valor final', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    const volumen = tableroDe(page).getByRole('button', { name: /Volumen/ })

    await volumen.waitFor()
    // Se lee una sola vez, sin esperar: si contara, aún no habría llegado.
    expect(await volumen.innerText()).toContain('2.580 kg')
  })
})

// --- T-009-17 a 19: constancia, volumen por semana y series por grupo ---------

/** Contraste WCAG entre dos colores "rgb(r, g, b)". */
function contraste(a, b) {
  const luz = (rgb) => {
    const [r, g, bl] = rgb.match(/\d+/g).slice(0, 3).map((c) => {
      const v = Number(c) / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [claro, oscuro] = [luz(a), luz(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}

test.describe('las gráficas del tablero (RF-009-05, 06, 07)', () => {
  test.use({ serviceWorkers: 'block' })

  test.beforeEach(async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
  })

  test('CA-009-05a: el mapa marca los días entrenados, no el 1 dic, y deja sin pintar los que aún no llegan', async ({ page }) => {
    const mapa = tableroDe(page).locator('.mapa')
    const estado = (fecha) => mapa.locator(`[data-fecha="${fecha}"]`).getAttribute('data-estado')

    await expect(mapa.locator('[data-fecha]')).toHaveCount(84)
    await expect(mapa).toHaveAttribute('aria-label', '2 días entrenados en las últimas 12 semanas')
    expect(await estado('2026-11-25')).toBe('entrenado')
    expect(await estado('2026-11-30')).toBe('entrenado')
    expect(await estado('2026-12-01')).toBe('libre')
    for (const fecha of ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) {
      expect(await estado(fecha)).toBe('futuro')
    }

    // RNF-009-04: el cuadrito marcado se distingue 3:1 de la tarjeta.
    const marcado = await mapa.locator('[data-estado="entrenado"]').first().evaluate((el) => getComputedStyle(el).backgroundColor)
    const tarjeta = await mapa.evaluate((el) => getComputedStyle(el.closest('.tarjeta')).backgroundColor)
    expect(contraste(marcado, tarjeta)).toBeGreaterThanOrEqual(3)
  })

  test('CA-009-06a: 8 barras en orden, la semana sin entrenar vacía y la actual "en curso"', async ({ page }) => {
    const barras = tableroDe(page).locator('.volumen__semana')

    await expect(barras).toHaveCount(8)
    expect(await barras.evaluateAll((todas) => todas.map((b) => Number(b.dataset.volumen)))).toEqual([
      3100, 0, 3800, 4200, 3900, 4400, 4000, 2580,
    ])
    expect(await barras.nth(1).getAttribute('data-alto')).toBe('0')
    await expect(barras.nth(7)).toHaveClass(/volumen__semana--actual/)
    await expect(barras.nth(7)).toContainText('en curso')
    await expect(barras.nth(6)).not.toContainText('en curso')
  })

  test('CA-009-07a: en el inicio, las series por grupo de mayor a menor, también las de 0', async ({ page }) => {
    const filas = tableroDe(page).locator('.grupos__grupo')

    await expect(filas).toHaveText([/Pecho\s*9/, /Bíceps\s*4/, /Pierna\s*0/])
  })

  test('T-009-19: Progreso sigue mostrando sus series por grupo con la misma pieza', async ({ page }) => {
    await page.locator('nav[aria-label="Secciones"] button', { hasText: 'Progreso' }).click()

    const tarjeta = page.locator('.tarjeta', { has: page.getByRole('heading', { name: 'Series por grupo esta semana' }) })
    await expect(tarjeta.locator('.grupos__grupo').first()).toBeVisible()
  })
})
