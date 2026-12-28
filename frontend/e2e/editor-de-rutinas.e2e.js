// Armar rutinas sin trampas (T-012-13 · spec 012).
// CA-012-07a a 07c, 08a, 08b, 09a, 09b, 10a, 11a y 11b, en WebKit, contra la app de verdad.
//
// Cada prueba usa ejercicios del catálogo de base y borra lo que crea: las demás
// esperan una cuenta sin rutinas ni sesiones.

import { randomUUID } from 'node:crypto'

import { expect, test } from '@playwright/test'

import { borrarSesiones, entrar, saludo, TEMPORAL } from './ayudas.js'

test.skip(!TEMPORAL && !process.env.E2E_CONTRASENA, 'Falta E2E_CONTRASENA_TEMPORAL o E2E_CONTRASENA.')

const buscador = (pagina) => pagina.getByRole('combobox', { name: 'Agregar ejercicio' })
const guardar = (pagina) => pagina.getByRole('button', { name: 'Guardar rutina' })
const barra = (pagina, nombre) => pagina.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: nombre })
const enElEditor = (pagina) => expect(guardar(pagina)).toBeVisible()
const pregunta = (pagina) => pagina.getByRole('dialog', { name: '¿Descartar los cambios de esta rutina?' })
/** Los ejercicios del editor, en orden, con sus valores a la vista. */
const enPantalla = (pagina) =>
  pagina.locator('.previsto').evaluateAll((partes) =>
    partes.map((parte) => [
      parte.querySelector('strong').textContent.replace(/^\d+\. /, ''),
      ...[...parte.querySelectorAll('input')].map((campo) => campo.value),
    ]),
  )
const nombres = async (pagina) => (await enPantalla(pagina)).map(([nombre]) => nombre)

async function pedir(contexto, metodo, url, data) {
  const token = (await contexto.cookies()).find((galleta) => galleta.name === 'csrftoken')?.value ?? ''
  const respuesta = await contexto.request.fetch(url, { method: metodo, data, headers: { 'X-CSRFToken': token } })
  expect(respuesta.ok(), `${metodo} ${url}: ${respuesta.status()}`).toBe(true)
  return respuesta.status() === 204 ? null : respuesta.json()
}

const rutinas = async (contexto) => (await pedir(contexto, 'GET', '/api/arranque/')).rutinas

/** Una rutina guardada con [nombre, series, reps, peso] del catálogo, abierta en el editor. */
async function editar(contexto, pagina, nombre, ...ejercicios) {
  const { catalogo } = await pedir(contexto, 'GET', '/api/arranque/')
  await pedir(contexto, 'PUT', `/api/rutinas/${randomUUID()}/`, {
    nombre,
    dias: [1],
    ejercicios: ejercicios.map(([cual, series, reps, peso]) => ({
      ejercicio: catalogo.ejercicios.find((ejercicio) => ejercicio.nombre === cual).id,
      series,
      reps,
      peso,
    })),
  })
  await pagina.reload()
  await expect(saludo(pagina)).toBeVisible()
  await abrir(pagina, nombre)
}

async function abrir(pagina, nombre) {
  await barra(pagina, 'Rutinas').click()
  await pagina.locator('section.rutina', { hasText: nombre }).getByRole('button', { name: 'Editar' }).click()
  await enElEditor(pagina)
}

async function nueva(pagina, nombre) {
  await barra(pagina, 'Rutinas').click()
  await pagina.getByRole('button', { name: /Nueva rutina/ }).click()
  await enElEditor(pagina)
  await pagina.getByRole('textbox', { name: 'Nombre' }).fill(nombre)
}

async function agregar(pagina, nombre) {
  await buscador(pagina).fill(nombre)
  await pagina.getByRole('option', { name: nombre }).first().click()
}

test.beforeEach(async ({ page }) => {
  await entrar(page)
})

test.afterEach(async ({ context, page }) => {
  await page.close()
  for (const { id } of await rutinas(context)) {
    await pedir(context, 'DELETE', `/api/rutinas/${id}/`)
  }
  await borrarSesiones(context)
})

test('CA-012-07a, 07b y 07c: Intro nunca guarda; en el buscador agrega solo si el nombre es exacto', async ({ context, page }) => {
  await nueva(page, 'Espalda')
  await buscador(page).fill('sentadilla')
  await buscador(page).press('Enter')
  await expect(page.getByText('Sentadilla, agregado')).toBeVisible()
  expect(await nombres(page)).toEqual(['Sentadilla'])

  await buscador(page).fill('remo')
  await buscador(page).press('Enter')
  await expect(buscador(page)).toHaveValue('remo')
  await expect(buscador(page)).not.toBeFocused()

  await page.getByRole('textbox', { name: 'Nombre' }).press('Enter')
  await page.locator('.previsto').getByRole('textbox', { name: 'kg' }).press('Enter')
  await enElEditor(page)
  expect(await rutinas(context)).toEqual([])

  await buscador(page).fill('remo con barra')
  await buscador(page).press('Enter')
  expect(await nombres(page)).toEqual(['Sentadilla', 'Remo con barra'])
  await expect(buscador(page)).toHaveValue('')
})

test('B-07 y B-08: el nombre exacto se sugiere, y cada aviso dice qué corregir y se quita al corregirlo', async ({ context, page }) => {
  await nueva(page, '')
  await guardar(page).click()
  await expect(page.getByRole('alert')).toHaveText('Escribe el nombre de la rutina.')
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Pierna')
  await expect(page.getByRole('alert')).toHaveCount(0)

  await agregar(page, 'Sentadilla')
  await agregar(page, 'Prensa')
  const peso = page.locator('.previsto', { hasText: 'Prensa' }).getByRole('textbox', { name: 'kg' })
  await peso.fill('20 kilos')
  await guardar(page).click()
  await expect(page.getByRole('alert')).toHaveText('Prensa: el peso debe ser un número.')
  await peso.fill('20')
  await expect(page.getByRole('alert')).toHaveCount(0)

  // Un nombre que no está en el catálogo pide su grupo; al elegirlo, el aviso se va.
  await buscador(page).fill('Zancada inventada')
  await page.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Elige el grupo muscular del ejercicio nuevo.')
  await page.getByLabel('Es nuevo: elige su grupo muscular').selectOption({ label: 'Pierna' })
  await expect(page.getByRole('alert')).toHaveCount(0)
  await buscador(page).fill('')

  await guardar(page).click()
  await expect(page.getByRole('heading', { name: 'Mis rutinas' })).toBeVisible()
  expect((await rutinas(context))[0].ejercicios.map(({ nombre, peso: kilos }) => [nombre, kilos])).toEqual([['Sentadilla', 0], ['Prensa', 20]])
})

test('CA-012-08a y 08b: tocar una sugerencia agrega el ejercicio, una sola vez', async ({ context, page }) => {
  await nueva(page, 'Espalda')
  await agregar(page, 'Sentadilla')
  await buscador(page).fill('remo')
  await page.getByRole('option', { name: 'Remo con barra' }).click()
  await expect(page.getByText('Remo con barra, agregado')).toBeVisible()

  await buscador(page).fill('remo')
  await page.getByRole('option', { name: 'Remo con barra' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ese ejercicio ya está en la rutina.')
  await expect(page.getByText('Remo con barra, agregado')).toHaveCount(0)
  await expect(buscador(page)).toHaveValue('')

  await guardar(page).click()
  await expect(page.getByRole('heading', { name: 'Mis rutinas' })).toBeVisible()
  await expect(pregunta(page)).toHaveCount(0)
  const [rutina] = await rutinas(context)
  expect(rutina.ejercicios.map((ejercicio) => ejercicio.nombre)).toEqual(['Sentadilla', 'Remo con barra'])
})

test('CA-012-09a y 09b: con texto sin agregar no guarda y dice qué falta; si ya está en la rutina, sí', async ({ context, page }) => {
  await nueva(page, 'Espalda')
  await agregar(page, 'Remo con barra')
  await buscador(page).fill('Remo en polea')
  await guardar(page).click()
  await expect(page.getByRole('alert')).toHaveText('“Remo en polea” no está en la rutina. Agrégalo o borra el texto.')
  await enElEditor(page)
  expect(await rutinas(context)).toEqual([])

  await buscador(page).fill('remo con barra')
  await guardar(page).click()
  await expect(page.getByRole('heading', { name: 'Mis rutinas' })).toBeVisible()
  const [rutina] = await rutinas(context)
  expect(rutina.ejercicios.map((ejercicio) => ejercicio.nombre)).toEqual(['Remo con barra'])
})

test('CA-012-10a: un doble toque en ✕ quita uno solo, y "Deshacer" lo devuelve como estaba', async ({ context, page }) => {
  await editar(context, page, 'Pierna', ['Sentadilla', 4, 8, 60], ['Prensa', 3, 10, 100], ['Zancadas', 3, 12, 20])
  const antes = await enPantalla(page)

  await page.getByRole('button', { name: 'Quitar Sentadilla' }).dblclick({ delay: 80 })
  expect(await enPantalla(page)).toEqual(antes.slice(1))

  // Se ve sin bajar hasta el final de la lista, y por encima de la barra.
  const deshacer = page.getByRole('button', { name: 'Deshacer' })
  await expect(deshacer).toBeInViewport({ ratio: 1 })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const [aviso, boton] = [await page.locator('.deshacer').boundingBox(), await guardar(page).boundingBox()]
  expect(aviso.y).toBeGreaterThanOrEqual(boton.y + boton.height)
  await deshacer.click()
  expect(await enPantalla(page)).toEqual(antes)
  await expect(deshacer).toHaveCount(0)

  // Si vuelvo a agregar el mismo, ya no hay qué deshacer.
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Quitar Zancadas' }).click()
  await agregar(page, 'Zancadas')
  await expect(deshacer).toHaveCount(0)
  expect(await nombres(page)).toEqual(['Sentadilla', 'Prensa', 'Zancadas'])
})

test('CA-012-11a: salir con cambios pregunta, por arriba y por la barra', async ({ context, page }) => {
  await editar(context, page, 'Pecho', ['Press de banca', 4, 8, 50])
  const kg = page.locator('.previsto').getByRole('textbox', { name: 'kg' })
  await kg.fill('52,5')

  await page.getByRole('button', { name: 'Rutinas' }).first().click()
  await expect(pregunta(page)).toBeVisible()
  expect((await pregunta(page).boundingBox()).height).toBeLessThan(260) // Safari puede estirar el <dialog>.
  await expect(page.getByRole('button', { name: 'Seguir editando' })).toBeFocused()
  await page.screenshot({ path: 'test-results/pregunta.png' })
  await page.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(pregunta(page)).toHaveCount(0)
  await expect(kg).toHaveValue('52,5')

  await barra(page, 'Progreso').click()
  await expect(pregunta(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(pregunta(page)).toHaveCount(0)
  await expect(kg).toHaveValue('52,5')

  await barra(page, 'Progreso').click()
  await page.getByRole('button', { name: 'Descartar' }).click()
  await expect(page.getByRole('heading', { name: 'Progreso', level: 1 })).toBeVisible()
  await expect(pregunta(page)).toHaveCount(0)
  expect((await rutinas(context))[0].ejercicios[0].peso).toBe(50)
})

test('CA-012-11b: sin cambios míos no pregunta, aunque la app haya subido el peso a mi récord', async ({ context, page }) => {
  // El récord: una sesión terminada con Press de banca 55 × 8.
  const [sesion, ejercicio, inicio] = [randomUUID(), randomUUID(), new Date(Date.now() - 60 * 60 * 1000)]
  const momento = new Date(inicio.getTime() + 60_000).toISOString()
  const base = { nombre: 'Récord', inicio: inicio.toISOString(), nota: '' }
  await pedir(context, 'PUT', `/api/sesiones/${sesion}/`, { ...base, fin: null })
  await pedir(context, 'PUT', `/api/sesiones/${sesion}/ejercicios/${ejercicio}/`, { nombre: 'Press de banca', grupo: 'Pecho', orden: 1, nota: '', momento })
  await pedir(context, 'PUT', `/api/series/${randomUUID()}/`, { ejercicio, numero: 1, peso: 55, reps: 8, confirmada: true, momento })
  await pedir(context, 'PUT', `/api/sesiones/${sesion}/`, { ...base, fin: momento })

  await editar(context, page, 'Pecho', ['Press de banca', 4, 8, 50])
  await expect(page.locator('.previsto').getByRole('textbox', { name: 'kg' })).toHaveValue('55')
  await page.getByRole('button', { name: 'Rutinas' }).first().click()
  await expect(page.getByRole('heading', { name: 'Mis rutinas' })).toBeVisible()

  await abrir(page, 'Pecho')
  await page.getByRole('button', { name: 'Lunes' }).click()
  await page.getByRole('button', { name: 'Martes' }).click()
  await page.getByRole('button', { name: 'Martes' }).click()
  await page.getByRole('button', { name: 'Lunes' }).click()
  await barra(page, 'Inicio').click()
  await expect(saludo(page)).toBeVisible()
  await expect(pregunta(page)).toHaveCount(0)
})
