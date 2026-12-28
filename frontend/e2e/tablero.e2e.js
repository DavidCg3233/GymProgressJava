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
    const silueta = tableroDe(page).getByRole('status').filter({ hasText: 'Cargando…' })
    await expect(silueta).toBeVisible()
    await expect(silueta).toBeHidden({ timeout: 10_000 })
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
    await expect(tablero.getByRole('button', { name: /^Volumen(?! por)/ })).toContainText('2.580 kg')
    await expect(tablero.getByRole('button', { name: /^Series(?! por)/ })).toContainText('6')
    // RN-009-14: un volumen que sube es un logro.
    expect(await colorDe(tablero.getByText('+20 %'))).toBe(VERDE)
  })

  test('RNF-009-05: cada cifra explica cómo se calcula al tocarla', async ({ page }) => {
    await servirTablero(page, CON_DATOS)
    await entrar(page)
    const volumen = tableroDe(page).getByRole('button', { name: /^Volumen(?! por)/ })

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
    await expect(tablero.getByRole('button', { name: /^Volumen(?! por)/ })).toContainText('2.580 kg')
    await expect(tablero.getByRole('button', { name: /^Volumen(?! por)/ })).not.toContainText('%')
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
    const volumen = tableroDe(page).getByRole('button', { name: /^Volumen(?! por)/ })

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

// --- T-009-20 a 22: récords recientes, fuerza estimada y peso con su IMC ------

const RECORDS_RECIENTES = {
  recientes: [
    { clave: 'curl de biceps', nombre: 'Curl de bíceps', peso: 15, reps: 12, fecha: '2026-12-01', mejora: { tipo: 'reps', valor: 2 } },
    { clave: 'press inclinado', nombre: 'Press inclinado', peso: 37.5, reps: 5, fecha: '2026-11-30', mejora: { tipo: 'kg', valor: 2.5 } },
  ],
  ultimo: null,
}
const ULTIMO_RECORD = {
  recientes: [],
  ultimo: { clave: 'sentadilla', nombre: 'Sentadilla', peso: 105, reps: 3, fecha: '2026-10-20', mejora: { tipo: 'kg', valor: 5 } },
}
const FUERZA = {
  clave: 'press de banca',
  nombre: 'Press de banca',
  opciones: [
    { clave: 'press de banca', nombre: 'Press de banca' },
    { clave: 'sentadilla', nombre: 'Sentadilla' },
  ],
  puntos: [
    { fecha: '2026-11-23', valor: 118.5 },
    { fecha: '2026-11-30', valor: 121.0 },
  ],
}
const FUERZA_DE_SENTADILLA = {
  ...FUERZA,
  clave: 'sentadilla',
  nombre: 'Sentadilla',
  puntos: [
    { fecha: '2026-11-16', valor: 116.7 },
    { fecha: '2026-11-25', valor: 121.0 },
    { fecha: '2026-12-01', valor: 125.0 },
  ],
}
const PESO_NORMAL = {
  actual: 76,
  cambio: { kg: 0.5, direccion: 'bajo' },
  estatura: true,
  imc: { valor: 24.8, categoria: 'Normal' },
  imc_anterior: { valor: 25.8, categoria: 'Sobrepeso' },
}

test.describe('récords, fuerza y peso (RF-009-08 a 12)', () => {
  test.use({ serviceWorkers: 'block' })

  test('CA-009-08a: los récords más recientes primero, con la mejora en verde', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, records: RECORDS_RECIENTES })
    await entrar(page)
    const filas = tableroDe(page).locator('.record-reciente')

    await expect(filas).toHaveText([/Curl de bíceps.*15 × 12.*1 dic.*\+2 reps/, /Press inclinado.*37,5 × 5.*30 nov.*\+2,5 kg/])
    expect(await colorDe(filas.first().locator('.record-reciente__mejora'))).toBe(VERDE)
  })

  test('CA-009-08c: sin récords en 30 días, la frase y el último que logré con su fecha', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, records: ULTIMO_RECORD })
    await entrar(page)

    await expect(tableroDe(page).getByText('Sin récords nuevos en 30 días')).toBeVisible()
    await expect(tableroDe(page).locator('.record-reciente')).toHaveText([/Sentadilla.*105 × 3.*20 oct/])
  })

  test('CA-009-09c: cambiar de ejercicio redibuja la línea y la elección sobrevive a recargar', async ({ page }) => {
    const pedidas = []
    await page.route('**/api/progreso/tablero/**', async (ruta) => {
      const pedido = new URL(ruta.request().url()).searchParams.get('fuerza')
      pedidas.push(pedido)
      await ruta.fulfill({ json: { ...CON_DATOS, fuerza: pedido === 'sentadilla' ? FUERZA_DE_SENTADILLA : FUERZA } })
    })
    await entrar(page)
    const tarjeta = tableroDe(page).locator('.fuerza')

    await expect(tarjeta.getByRole('img', { name: 'Gráfica con 2 sesiones' })).toBeVisible()
    await tarjeta.getByLabel('Ejercicio').selectOption('sentadilla')
    await expect(tarjeta.getByRole('img', { name: 'Gráfica con 3 sesiones' })).toBeVisible()
    await expect(tarjeta.getByText('1 dic · 125 kg')).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: /^Hola/ })).toBeVisible()
    await expect(tableroDe(page).locator('.fuerza').getByLabel('Ejercicio')).toHaveValue('sentadilla')
    expect(pedidas.at(-1)).toBe('sentadilla')
  })

  test('CA-009-09d: sin series con peso, la frase de qué hacer', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, fuerza: null })
    await entrar(page)

    await expect(tableroDe(page).getByText('Registra una serie con peso para ver tu fuerza estimada')).toBeVisible()
  })

  test('CA-009-10a, 11b y 12a: peso con su cambio y la barra del IMC con sus dos marcadores', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, peso: PESO_NORMAL })
    await entrar(page)
    const peso = tableroDe(page).locator('.tarjeta-de-peso')
    const barra = peso.locator('.barra-imc')

    await expect(peso).toContainText('76,0 kg')
    await expect(peso).toContainText('−0,5 kg')
    await expect(barra).toHaveAttribute('aria-label', /24,8.*Normal.*25,8/)
    await expect(barra.locator('.barra-imc__corte')).toHaveText(['18,5', '25', '30', '35', '40'])
    await expect(barra.locator('.barra-imc__tramo--actual')).toHaveAttribute('data-tramo', 'Normal')
    // (24,8 − 15) ÷ 30 = 32,7 % del ancho.
    const posicion = await barra.locator('.barra-imc__marcador--actual').evaluate((el) => {
      const riel = el.closest('.barra-imc__riel').getBoundingClientRect()
      const caja = el.getBoundingClientRect()
      return ((caja.left + caja.width / 2 - riel.left) / riel.width) * 100
    })
    expect(posicion).toBeCloseTo(32.7, 0)
    await expect(barra.locator('.barra-imc__marcador--anterior')).toBeVisible()
    await expect(peso.getByText('El IMC es orientativo: no distingue músculo de grasa.')).toBeVisible()
  })

  test('CA-009-11c y 12b: fuera de la escala el marcador se pega al borde y dice su valor; sin registro viejo, un solo marcador', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, peso: { ...PESO_NORMAL, actual: 40, imc: { valor: 13.1, categoria: 'Bajo peso' }, imc_anterior: null } })
    await entrar(page)
    const barra = tableroDe(page).locator('.barra-imc')

    await expect(barra).toContainText('13,1')
    await expect(barra).toContainText('Bajo peso')
    expect(await barra.locator('.barra-imc__marcador--actual').getAttribute('data-posicion')).toBe('0')
    await expect(barra.locator('.barra-imc__marcador--anterior')).toHaveCount(0)
  })

  test('B-05: 73,9 kg con 172 cm es 24,98: se lee "25,0 Normal" y la barra también marca Normal', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, peso: { ...PESO_NORMAL, actual: 73.9, imc: { valor: 25, categoria: 'Normal' }, imc_anterior: null } })
    await entrar(page)

    const barra = tableroDe(page).locator('.barra-imc')
    await expect(barra.locator('.barra-imc__valor')).toHaveText(/25,0\s*Normal/)
    await expect(barra.locator('.barra-imc__tramo--actual')).toHaveAttribute('data-tramo', 'Normal')
  })

  test('B-06: en "Tu peso en el tiempo", 10 días ocupan cinco veces más que 2', async ({ page }) => {
    const registros = [['2026-12-28', 73.9], ['2026-12-26', 73.1], ['2026-12-18', 72.9], ['2026-12-08', 72.6]].map(([fecha, peso]) => ({ fecha, peso }))
    await page.route('**/api/peso/', async (ruta) => {
      const real = await (await ruta.fetch()).json()
      const resumen = { actual: 73.9, fecha: '2026-12-28', cambio: null, imc: null, imc_anterior: null, objetivo: null }
      await ruta.fulfill({ json: { ...real, registros, resumen } })
    })
    await entrar(page)
    await page.locator('nav[aria-label="Secciones"] button', { hasText: 'Progreso' }).click()
    await page.getByRole('tab', { name: 'Peso' }).click()

    const puntos = page.locator('.grafica__punto')
    await expect(puntos).toHaveCount(4)
    const x = await puntos.evaluateAll((circulos) => circulos.map((circulo) => Number(circulo.getAttribute('cx'))))
    expect((x[1] - x[0]) / (x[3] - x[2])).toBeCloseTo(5, 5)
  })

  test('CA-009-11d: sin estatura, la invitación en lugar de la barra', async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, peso: { ...PESO_NORMAL, estatura: false, imc: null, imc_anterior: null } })
    await entrar(page)

    await expect(tableroDe(page).locator('.barra-imc')).toHaveCount(0)
    await expect(tableroDe(page).getByText(/Agrega tu estatura/)).toBeVisible()
  })

  test('CA-009-11e: Peso corporal muestra la misma barra del IMC con su aclaración', async ({ page }) => {
    await page.route('**/api/peso/', async (ruta) => {
      if (ruta.request().method() !== 'GET') return ruta.continue()
      const real = await (await ruta.fetch()).json()
      const registros = real.registros.length ? real.registros : [{ fecha: '2026-12-01', peso: 76 }]
      const resumen = { actual: 76, fecha: '2026-12-01', cambio: null, imc: { valor: 24.8, categoria: 'Normal' }, imc_anterior: null, objetivo: null }
      await ruta.fulfill({ json: { ...real, estatura: 175, registros, resumen } })
    })
    await entrar(page)
    await page.locator('nav[aria-label="Secciones"] button', { hasText: 'Progreso' }).click()
    await page.getByRole('tab', { name: 'Peso' }).click()

    await expect(page.locator('.barra-imc')).toHaveAttribute('aria-label', /24,8.*Normal/)
    await expect(page.getByText('El IMC es orientativo: no distingue músculo de grasa.')).toBeVisible()
  })
})

// --- T-009-23: cada tarjeta lleva a su detalle (RF-009-15) --------------------

test.describe('cada tarjeta lleva a su detalle (RF-009-15)', () => {
  test.use({ serviceWorkers: 'block' })

  test.beforeEach(async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, records: RECORDS_RECIENTES, fuerza: FUERZA })
    await entrar(page)
  })

  const pestanaElegida = (page) => page.getByRole('tab', { selected: true })
  const alInicio = (page) => page.locator('nav[aria-label="Secciones"] button', { hasText: 'Inicio' }).click()

  test('CA-009-15a: la fuerza estimada lleva a la evolución de su ejercicio y "atrás" vuelve al Inicio', async ({ page }) => {
    await tableroDe(page).getByRole('button', { name: 'Fuerza estimada', exact: true }).click()

    await expect(page.getByRole('heading', { name: 'Press de banca', level: 1 })).toBeVisible()
    await page.getByRole('button', { name: 'Inicio', exact: true }).first().click()
    await expect(page.getByRole('heading', { name: /^Hola/ })).toBeVisible()
  })

  test('un récord lleva a la evolución de ese ejercicio', async ({ page }) => {
    await tableroDe(page).getByRole('button', { name: /^Curl de bíceps/ }).click()

    await expect(page.getByRole('heading', { name: 'Curl de bíceps', level: 1 })).toBeVisible()
  })

  test('constancia, volumen y grupos llevan a Progreso; el peso, a Peso corporal', async ({ page }) => {
    await tableroDe(page).getByRole('button', { name: 'Peso', exact: true }).click()
    await expect(pestanaElegida(page)).toHaveText('Peso')

    for (const tarjeta of ['Constancia', 'Volumen por semana', 'Series por grupo esta semana']) {
      await alInicio(page)
      await tableroDe(page).getByRole('button', { name: tarjeta, exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Progreso', level: 1 })).toBeVisible()
      await expect(pestanaElegida(page)).toHaveText('Entrenamiento')
    }
  })
})

// --- T-009-24: pulido (RNF-009-03, 06) --------------------------------------

test.describe('pulido del tablero (RNF-009-03, 06)', () => {
  test.use({ serviceWorkers: 'block' })

  test.beforeEach(async ({ page }) => {
    await servirTablero(page, { ...CON_DATOS, records: RECORDS_RECIENTES, fuerza: FUERZA, peso: PESO_NORMAL })
    await entrar(page)
    await tableroDe(page).getByRole('button', { name: 'Peso', exact: true }).waitFor()
  })

  test('RNF-009-03: toda la entrada del tablero termina en 700 ms o menos', async ({ page }) => {
    // Cada animación del tablero (CSS): su retraso más su duración. El conteo de las cifras (JS) lo cubre usarConteo.test.js.
    // Se lee del estilo de cada elemento, no de las animaciones vivas: las cortas ya pudieron terminar.
    const finales = await tableroDe(page).evaluate((tablero) => {
      const ms = (valor) => (valor.endsWith('ms') ? parseFloat(valor) : parseFloat(valor) * 1000)
      return [tablero, ...tablero.querySelectorAll('*')].flatMap((el) => {
        const estilo = getComputedStyle(el)
        if (estilo.animationName === 'none' || estilo.animationIterationCount === 'infinite') return []
        const duraciones = estilo.animationDuration.split(',').map((v) => ms(v.trim()))
        const retrasos = estilo.animationDelay.split(',').map((v) => ms(v.trim()))
        return duraciones.map((duracion, i) => duracion + (retrasos[i] ?? retrasos[0]))
      })
    })

    expect(finales.length).toBeGreaterThan(0)
    expect(Math.max(...finales)).toBeLessThanOrEqual(700)
  })

  test('con la política de contenido de producción, la consola queda sin errores', async ({ page }) => {
    // El servidor de la prueba manda la misma Content-Security-Policy que producción.
    const errores = []
    page.on('console', (mensaje) => mensaje.type() === 'error' && errores.push(mensaje.text()))
    page.on('pageerror', (error) => errores.push(error.message))

    await page.reload()
    await tableroDe(page).getByRole('button', { name: 'Peso', exact: true }).waitFor()
    await tableroDe(page).getByRole('button', { name: 'Fuerza estimada', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Press de banca', level: 1 })).toBeVisible()

    expect(errores).toEqual([])
  })

  test('RNF-009-06: a 375 px no hay desplazamiento horizontal y todo lo que se toca mide 44 × 44', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

    const pequenos = await tableroDe(page).evaluate((tablero) =>
      [...tablero.querySelectorAll('button, select, a, input')]
        .map((el) => ({ texto: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim(), caja: el.getBoundingClientRect() }))
        .filter(({ caja }) => caja.width > 0 && (caja.width < 44 || caja.height < 44))
        .map(({ texto, caja }) => `${texto} ${Math.round(caja.width)}×${Math.round(caja.height)}`),
    )
    expect(pequenos).toEqual([])
  })
})
