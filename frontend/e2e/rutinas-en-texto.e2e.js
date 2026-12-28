// Rutinas en texto, de punta a punta en WebKit (T-010-10 · spec 010).
// CA-010-01a, 03a, 04a, 05a y 06a · RF-010-06, 07 · RNF-010-03.
//
// Corre contra la app construida, como las demás. Los nombres llevan la hora
// para que la prueba se pueda repetir en la misma base; al final borra la rutina.

import { expect, test } from '@playwright/test'

import { entrar, TEMPORAL } from './ayudas.js'

test.skip(!TEMPORAL && !process.env.E2E_CONTRASENA, 'Falta E2E_CONTRASENA_TEMPORAL o E2E_CONTRASENA.')

// Solo letras: con números, la hora a veces trae un "6x4" y la app lo lee como series y reps.
const marca = [...String(Date.now())].map((cifra) => 'abcdefghij'[cifra]).join('')
const RUTINA = `Pecho ${marca}`
const NUEVO = `Remo e2e ${marca}`
const HTML = `<img src=x onerror=alert(1)> ${marca}`

async function abrirRutinas(pagina) {
  await pagina.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Rutinas' }).click()
  await expect(pagina.getByRole('heading', { name: 'Mis rutinas' })).toBeVisible()
}

async function importar(pagina, texto) {
  await pagina.getByRole('button', { name: 'Importar de texto' }).click()
  await expect(pagina.getByRole('heading', { name: 'Importar rutina' })).toBeVisible()
  await pagina.getByRole('textbox').first().fill(texto)
  await pagina.getByRole('button', { name: 'Revisar' }).click()
  await expect(pagina.getByText('Vista previa')).toBeVisible()
}

test('importar, corregir, guardar, compartir y volver a importar una rutina', async ({ page }) => {
  await entrar(page)
  await abrirRutinas(page)

  // CA-010-01a, 03a y 04a: la vista previa no guarda nada, marca el error y pide el grupo.
  await importar(page, `${RUTINA}\nDías: lunes, jueves\nPress de banca 12x4 @2 50 kg\n${NUEVO} 3x10\n${HTML} 3x8`)
  const previa = page.locator('section.previa')
  const guardar = page.getByRole('button', { name: 'Guardar rutina' })
  await expect(previa.getByRole('heading', { name: RUTINA })).toBeVisible()
  await expect(previa.getByText('Lunes · Jueves')).toBeVisible()
  await expect(previa.getByText(/^Línea 3 · /)).toBeVisible()
  await expect(guardar).toBeDisabled()

  await page.getByRole('button', { name: '¿4 series de 12?' }).click()
  await expect(previa.getByText('4 series × 12 reps · 50 kg')).toBeVisible()
  await expect(page.getByRole('textbox').first()).toHaveValue(/Press de banca 4x12 @2 50 kg/)

  // RNF-010-03: un nombre con HTML se ve como texto, nunca como imagen.
  await expect(previa.getByText(HTML, { exact: true })).toBeVisible()
  await expect(previa.locator('img')).toHaveCount(0)

  await expect(previa.getByText('Nuevo', { exact: true })).toHaveCount(2)
  await expect(guardar).toBeDisabled()
  await page.getByLabel(`Grupo muscular de ${NUEVO}`).selectOption({ label: 'Espalda' })
  await page.getByLabel(`Grupo muscular de ${HTML}`).selectOption({ label: 'Espalda' })
  await expect(guardar).toBeEnabled()

  // RF-010-05: al guardar se abre la rutina nueva.
  await guardar.click()
  await expect(page.getByRole('heading', { name: 'Editar rutina' })).toBeVisible()
  await expect(page.getByRole('button', { name: `Quitar ${NUEVO}` })).toBeVisible()

  // CA-010-06a y RF-010-06: "Compartir" entrega el texto de la rutina a la hoja del celular.
  await abrirRutinas(page)
  await page.evaluate(() => {
    window.compartido = null
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ text }) => {
        window.compartido = text
      },
    })
  })
  const tarjeta = page.locator('section.rutina', { hasText: RUTINA })
  await tarjeta.getByRole('button', { name: 'Compartir como texto' }).click()
  const texto = await page.waitForFunction(() => window.compartido).then((valor) => valor.jsonValue())
  expect(texto).toBe(`${RUTINA}\nDías: lunes, jueves\nPress de banca 4x12 50 kg\n${NUEVO} 3x10 PC\n${HTML} 3x8 PC`)

  // RF-010-07 y CA-010-05a: el texto compartido se vuelve a leer igual; el nombre ya existe.
  await importar(page, texto)
  await expect(page.getByText('Ya tienes una rutina con ese nombre. Ponle otro:')).toBeVisible()
  await expect(previa.getByText('Nuevo', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Guardar rutina' })).toBeDisabled()

  // Limpieza: la rutina se borra para no dejar rastro en la cuenta de prueba.
  await abrirRutinas(page)
  await tarjeta.getByRole('button', { name: 'Eliminar' }).click()
  await tarjeta.getByRole('button', { name: 'Sí, eliminar' }).click()
  await expect(tarjeta).toHaveCount(0)
})
