// Ejercicios por tiempo sin señal, de punta a punta en WebKit (T-011-22 · spec 011).
// CA-011-05b · RNF-011-03: una plancha y un sprint registrados en modo avión
// llegan una sola vez al volver la señal, con su tiempo y su distancia.
//
// Usa Plancha y Sprint del catálogo de base (RN-011-15): una cuenta nueva ya
// los trae por tiempo. Al final borra la sesión, porque la prueba de modo
// avión (sin-conexion.e2e.js) espera una base sin sesiones.

import { execSync } from 'node:child_process'

import { expect, test } from '@playwright/test'

import { entrar, saludo, TEMPORAL } from './ayudas.js'

/** Igual que en sin-conexion.e2e.js: se apaga el servidor de verdad (ver su nota). */
async function modoAvion(request, activo) {
  execSync(activo ? process.env.E2E_APAGAR : process.env.E2E_ENCENDER, { stdio: 'inherit' })
  if (!activo) {
    await expect
      .poll(async () => (await request.get('/salud/').catch(() => null))?.ok() ?? false, { timeout: 60_000 })
      .toBe(true)
  }
}

async function agregarEjercicio(pagina, nombre, grupo) {
  await pagina.getByRole('button', { name: '+ Ejercicio' }).click()
  await pagina.getByLabel('Nombre').fill(nombre)
  await pagina.getByLabel('Grupo muscular').selectOption(grupo)
  await pagina.getByRole('button', { name: 'Agregar', exact: true }).click()
  return tarjeta(pagina, nombre)
}

const tarjeta = (pagina, nombre) =>
  pagina.locator('section.ejercicio').filter({ has: pagina.getByRole('heading', { name: nombre, exact: true }) })

test('CA-011-05b: una plancha y un sprint sin señal llegan una sola vez, con su tiempo y su distancia', async ({
  context,
  page,
  request,
}) => {
  test.skip(
    !TEMPORAL || !process.env.E2E_APAGAR || !process.env.E2E_ENCENDER,
    'Faltan E2E_CONTRASENA_TEMPORAL, E2E_APAGAR o E2E_ENCENDER: ver las notas técnicas de la spec 006.',
  )

  await entrar(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await expect(saludo(page)).toBeVisible()

  // --- Sin señal: una serie de cada uno ----------------------------------------
  await modoAvion(request, true)
  await page.reload()
  await expect(saludo(page)).toBeVisible()
  await expect(page.getByText('Sin conexión.')).toBeVisible()
  await page.getByRole('button', { name: 'Empezar sesión libre' }).click()

  // Plancha: gana más tiempo, sin distancia y sin reps.
  const plancha = await agregarEjercicio(page, 'Plancha', 'Abdomen')
  await expect(plancha.getByRole('textbox', { name: 'reps' })).toHaveCount(0)
  await expect(plancha.getByRole('textbox', { name: 'metros' })).toHaveCount(0)
  await plancha.getByRole('textbox', { name: 'kg' }).fill('0')
  await plancha.getByRole('textbox', { name: 'segundos' }).fill('45')
  await plancha.getByRole('button', { name: 'Confirmar serie 1' }).click()
  await expect(plancha.getByRole('button', { name: 'Serie 1 confirmada' })).toBeVisible()

  // Sprint: gana menos tiempo, a una distancia (CA-011-05b: 100 m en 14,2 s).
  const sprint = await agregarEjercicio(page, 'Sprint', 'Pierna')
  await sprint.getByRole('textbox', { name: 'kg' }).fill('0')
  await sprint.getByRole('textbox', { name: 'segundos' }).fill('14,2')
  await sprint.getByRole('textbox', { name: 'metros' }).fill('100')
  await sprint.getByRole('button', { name: 'Confirmar serie 1' }).click()
  await expect(sprint.getByRole('button', { name: 'Serie 1 confirmada' })).toBeVisible()
  // Sesión, 2 ejercicios y 2 series: con la última ya guardada se puede cerrar la app.
  await expect(page.getByText(/5 cambios guardados en el celular/)).toBeVisible()

  // --- Cerrar la app y volver a abrirla, todavía sin señal ---------------------
  await page.close()
  const despues = await context.newPage()
  await despues.goto('/')
  const continuar = despues.getByRole('button', { name: /^Continuar sesión/ })
  await expect(despues.getByRole('heading', { name: 'Sesión en curso' }).or(continuar)).toBeVisible()
  if (await continuar.isVisible()) {
    await continuar.click()
  }
  await expect(tarjeta(despues, 'Sprint').getByRole('button', { name: 'Serie 1 confirmada' })).toBeVisible()
  await expect(tarjeta(despues, 'Sprint').getByRole('textbox', { name: 'segundos' })).toHaveValue('14,2')

  // --- Vuelve la señal: la cola se envía una sola vez, aunque el aviso llegue dos -----
  await modoAvion(request, false)
  await despues.evaluate(() => {
    window.dispatchEvent(new Event('online'))
    window.dispatchEvent(new Event('online'))
  })
  await expect(despues.getByText(/guardados en el celular|Enviando/)).toBeHidden()

  await despues.getByRole('button', { name: 'Terminar sesión' }).click()
  await despues.getByRole('button', { name: 'Terminar', exact: true }).click()
  await expect(saludo(despues)).toBeVisible()

  // El servidor tiene cada serie una vez, con su tiempo (en segundos) y su distancia.
  // El cierre viaja por la cola: se espera a que llegue, como en sin-conexion.e2e.js.
  let sesiones = []
  await expect
    .poll(async () => {
      ;({ sesiones } = await (await despues.request.get('/api/sesiones/')).json())
      return sesiones.map((sesion) => [sesion.ejercicios, sesion.series])
    })
    .toEqual([[2, 2]])
  const { sesion } = await (await despues.request.get(`/api/sesiones/${sesiones[0].id}/`)).json()
  expect(
    sesion.ejercicios.map((ejercicio) => [
      ejercicio.nombre,
      ejercicio.control,
      ejercicio.series.map((serie) => [serie.tiempo, serie.distancia, serie.reps]),
    ]),
  ).toEqual([
    ['Plancha', 'tiempo', [[45, null, null]]],
    ['Sprint', 'tiempo', [[14.2, 100, null]]],
  ])

  // Limpieza: la prueba de modo avión espera una base sin sesiones.
  const borrada = await despues.evaluate(async (id) => {
    const csrf = document.cookie.match(/(?:^|; )csrftoken=([^;]*)/)?.[1] ?? ''
    const respuesta = await fetch(`/api/sesiones/${id}/`, { method: 'DELETE', headers: { 'X-CSRFToken': csrf } })
    return respuesta.status
  }, sesiones[0].id)
  expect(borrada).toBe(204)
})
