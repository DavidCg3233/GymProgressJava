// Nada se pierde sin aviso, en la sesión y en el Inicio (T-012-08 · spec 012).
// CA-012-01a, 01b, 02a, 03a a 03d, 04b, 05a a 05c y 06a, en WebKit, contra la app de verdad.
//
// Al final se borran las sesiones creadas: la prueba de modo avión
// (sin-conexion.e2e.js) espera una base sin sesiones.

import { expect, test } from '@playwright/test'

import { borrarSesiones, entrar, saludo, TEMPORAL } from './ayudas.js'

test.skip(!TEMPORAL && !process.env.E2E_CONTRASENA, 'Falta E2E_CONTRASENA_TEMPORAL o E2E_CONTRASENA.')

const fila = (pagina, numero) => pagina.locator('.serie').nth(numero - 1)
const contador = (pagina, texto) => expect(pagina.getByText(texto, { exact: true }).first()).toBeVisible()

async function escribir(pagina, numero, peso, reps) {
  await fila(pagina, numero).getByRole('textbox', { name: 'kg' }).fill(peso)
  await fila(pagina, numero).getByRole('textbox', { name: 'reps' }).fill(reps)
}

/** Una sesión libre con una Sentadilla y estas series confirmadas. */
async function sesionCon(pagina, ...series) {
  await pagina.getByRole('button', { name: 'Empezar sesión libre' }).click()
  await pagina.getByRole('button', { name: '+ Ejercicio' }).click()
  await pagina.getByLabel('Nombre').fill('Sentadilla')
  await pagina.getByLabel('Grupo muscular').selectOption('Pierna')
  await pagina.getByRole('button', { name: 'Agregar', exact: true }).click()
  for (const [indice, [peso, reps]] of series.entries()) {
    const numero = indice + 1
    if (numero > 1) await pagina.getByRole('button', { name: '+ Serie' }).click()
    await escribir(pagina, numero, peso, reps)
    await pagina.getByRole('button', { name: `Confirmar serie ${numero}` }).click()
    await expect(pagina.getByRole('button', { name: `Serie ${numero} confirmada` })).toBeVisible()
  }
}

/** Las series de la sesión más reciente, como quedaron en el servidor. */
async function guardadas(pagina) {
  return pagina.evaluate(async () => {
    const { sesiones } = await (await fetch('/api/sesiones/?pagina=1')).json()
    const { sesion } = await (await fetch(`/api/sesiones/${sesiones[0].id}/`)).json()
    return sesion.ejercicios.flatMap((ejercicio) => ejercicio.series.map((serie) => [serie.numero, serie.peso, serie.reps]))
  })
}

const totalDeSesiones = (pagina) =>
  pagina.evaluate(async () => (await (await fetch('/api/sesiones/?pagina=1')).json()).sesiones.length)

test.beforeEach(async ({ page }) => {
  await entrar(page)
})

test.afterEach(async ({ context, page }) => {
  await page.unrouteAll({ behavior: 'wait' })
  await page.close() // Que la app no siga enviando mientras se borra.
  await borrarSesiones(context)
})

test('CA-012-01a, 02a y 03a: una corrección sin confirmar se ve, sobrevive a recargar y al terminar se pregunta', async ({ page }) => {
  await sesionCon(page, ['50', '10'], ['53', '9'], ['50', '8'])

  await escribir(page, 2, '53,5', '5')
  await expect(fila(page, 2)).not.toHaveClass(/serie--hecha/)
  await expect(fila(page, 2).getByText('Cambiada: confirma de nuevo')).toBeVisible()
  await contador(page, '3 series confirmadas · 1 cambiada')

  // CA-012-02a: minimizar y volver, y después recargar.
  await page.getByRole('button', { name: 'Minimizar' }).click()
  await page.getByRole('button', { name: /^Continuar sesión/ }).click()
  await expect(fila(page, 2).getByRole('textbox', { name: 'kg' })).toHaveValue('53,5')
  await page.reload()
  await expect(fila(page, 2).getByRole('textbox', { name: 'kg' })).toHaveValue('53,5')
  await expect(fila(page, 2).getByRole('textbox', { name: 'reps' })).toHaveValue('5')
  await contador(page, '3 series confirmadas · 1 cambiada')

  // CA-012-01b: de vuelta en el valor confirmado, otra vez en verde.
  await escribir(page, 2, '53', '9')
  await expect(fila(page, 2)).toHaveClass(/serie--hecha/)
  await contador(page, '3 series confirmadas')
  await escribir(page, 2, '53,5', '5')

  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await expect(page.getByText('Sentadilla, serie 2')).toBeVisible()
  await expect(page.getByText(/53 kg × 9 →\s+53,5 kg × 5/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Terminar', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirmar cambios y terminar' }).click()

  await expect(saludo(page)).toBeVisible()
  await expect.poll(() => totalDeSesiones(page)).toBe(1)
  expect(await guardadas(page)).toEqual([[1, 50, 10], [2, 53.5, 5], [3, 50, 8]])
})

test('CA-012-03b y 03c: un valor que no vale no termina la sesión; sin los cambios queda lo confirmado', async ({ page }) => {
  await sesionCon(page, ['53', '9'])
  await escribir(page, 1, '600', '5')

  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await page.getByRole('button', { name: 'Confirmar cambios y terminar' }).click()
  await expect(page.getByRole('alert')).toContainText('Sentadilla, serie 1:')
  await expect(page.getByRole('heading', { name: 'Sesión en curso' })).toBeVisible()

  await page.getByRole('button', { name: 'Terminar sin los cambios' }).click()
  await expect(saludo(page)).toBeVisible()
  await expect.poll(() => totalDeSesiones(page)).toBe(1)
  expect(await guardadas(page)).toEqual([[1, 53, 9]])
})

test('CA-012-04b: pasadas las 2 horas no se ofrece confirmar, y el Inicio dice arriba qué no entró', async ({ page }) => {
  await sesionCon(page, ['50', '10'], ['53', '9'])
  await escribir(page, 2, '53,5', '5')
  await page.clock.setFixedTime(new Date(Date.now() + 2.1 * 60 * 60 * 1000))

  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await expect(page.getByRole('button', { name: 'Confirmar cambios y terminar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Terminar', exact: true }).click()

  const aviso = page.getByText('Tu sesión se cerró a las 2 horas. Estas correcciones no entraron:')
  await expect(aviso).toBeVisible()
  // Que el encabezado fijo no lo tape: el Inicio empieza desde arriba.
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(page.getByText(/53 kg × 9 →\s+53,5 kg × 5/)).toBeInViewport()
  await page.getByRole('button', { name: 'Entendido' }).click()
  await expect(aviso).toHaveCount(0)
})

test('CA-012-05a y 05b: un doble toque en "Quitar" quita una serie; un segundo después, otra', async ({ page }) => {
  await sesionCon(page, ['40', '15'], ['41', '14'], ['42', '13'])
  const pesos = () => page.locator('.serie').evaluateAll((filas) => filas.map((f) => f.querySelector('input').value))
  const quitar = page.getByRole('button', { name: 'Quitar serie 1' })

  // Un doble toque de verdad: los dos caen en el mismo punto, sin esperas en medio.
  await quitar.dblclick()
  expect(await pesos()).toEqual(['41', '42'])
  await page.getByRole('button', { name: 'Deshacer' }).click()
  expect(await pesos()).toEqual(['40', '41', '42'])

  await page.waitForTimeout(600)
  await quitar.click()
  await page.waitForTimeout(1000)
  await quitar.click()
  expect(await pesos()).toEqual(['42'])
  await page.getByRole('button', { name: 'Deshacer' }).click()
  expect(await pesos()).toEqual(['41', '42'])

  // CA-012-03d: sin series cambiadas, terminar es como siempre. CA-012-05c: el servidor quedó como la pantalla.
  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await expect(page.getByRole('button', { name: 'Confirmar cambios y terminar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Terminar', exact: true }).click()
  await expect(saludo(page)).toBeVisible()
  await expect.poll(() => totalDeSesiones(page)).toBe(1)
  expect(await guardadas(page)).toEqual([[1, 41, 14], [2, 42, 13]])
})

test.describe('con la conexión lenta', () => {
  // El service worker atendería las peticiones y la demora no se aplicaría.
  test.use({ serviceWorkers: 'block' })

  test('CA-012-05a: si "Enviando…" corre la pantalla, el doble toque no cae en otro control', async ({ page }) => {
    await sesionCon(page, ['40', '15'], ['41', '14'], ['42', '13'])
    const valores = () =>
      page.locator('.serie').evaluateAll((filas) => filas.map((f) => [...f.querySelectorAll('input')].map((c) => c.value)))
    await expect(page.getByText(/^Enviando/)).toBeHidden()
    await page.route('**/api/**', async (ruta) => {
      await new Promise((resolver) => setTimeout(resolver, 1000))
      await ruta.continue()
    })

    // El aviso sale arriba entre un toque y el otro: "−" queda donde estaba "Quitar".
    await page.getByRole('button', { name: 'Quitar serie 1' }).dblclick({ delay: 80 })

    await expect(page.getByText(/^Enviando/)).toBeVisible()
    expect(await valores()).toEqual([['41', '14'], ['42', '13']])
    // "Deshacer" sí responde de una vez: no hace parte de lo que se ignora.
    await page.getByRole('button', { name: 'Deshacer' }).click()
    expect(await valores()).toEqual([['40', '15'], ['41', '14'], ['42', '13']])
  })

  test('CA-012-06a: con la conexión lenta, "Tu progreso" cuenta la sesión recién terminada', async ({ page }) => {
    await sesionCon(page, ['60', '8'])
    let aceptada = 0
    await page.route('**/api/**', async (ruta) => {
      await new Promise((resolver) => setTimeout(resolver, 2000))
      const respuesta = await ruta.fetch()
      // Desde aquí, el único envío que queda sobre la sesión es su cierre.
      if (ruta.request().method() === 'PUT' && /\/api\/sesiones\/[^/]+\/$/.test(ruta.request().url())) aceptada = Date.now()
      await ruta.fulfill({ response: respuesta })
    })

    await page.getByRole('button', { name: 'Terminar sesión' }).click()
    await page.getByRole('button', { name: 'Terminar', exact: true }).click()

    await expect(page.getByText(/480\s*kg/).first()).toBeVisible()
    expect(aceptada).toBeGreaterThan(0)
    expect(Date.now() - aceptada).toBeLessThan(3500) // 3 s de la regla, más lo que tarda la animación de la cifra
  })
})
