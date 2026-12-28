// Lo que se ve al terminar y en la sesión siguiente (B-04 y B-09 de SPECS/issues.md).
// Salió de los usuarios simulados del 2026-12-28. En WebKit, contra la app de verdad.

import { expect, test } from '@playwright/test'

import { borrarSesiones, entrar, saludo, TEMPORAL } from './ayudas.js'

test.skip(!TEMPORAL && !process.env.E2E_CONTRASENA, 'Falta E2E_CONTRASENA_TEMPORAL o E2E_CONTRASENA.')

const tarjeta = (pagina, nombre) =>
  pagina.locator('section.ejercicio').filter({ has: pagina.getByRole('heading', { name: nombre, exact: true }) })

async function agregar(pagina, nombre, grupo) {
  await pagina.getByRole('button', { name: '+ Ejercicio' }).click()
  await pagina.getByLabel('Nombre').fill(nombre)
  await pagina.getByLabel('Grupo muscular').selectOption(grupo)
  await pagina.getByRole('button', { name: 'Agregar', exact: true }).click()
  return tarjeta(pagina, nombre)
}

async function confirmar(ejercicio, numero, valores) {
  for (const [campo, valor] of Object.entries(valores)) {
    await ejercicio.getByRole('textbox', { name: campo }).nth(numero - 1).fill(valor)
  }
  await ejercicio.getByRole('button', { name: `Confirmar serie ${numero}` }).click()
  await expect(ejercicio.getByRole('button', { name: `Serie ${numero} confirmada` })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await entrar(page)
})

test.afterEach(async ({ context, page }) => {
  await page.close()
  await borrarSesiones(context)
})

test('B-04 y B-09: el resumen separa las series, no cuenta lo que no hice, y la próxima sesión recuerda los tiempos', async ({ page }) => {
  await page.getByRole('button', { name: 'Empezar sesión libre' }).click()
  await confirmar(await agregar(page, 'Plancha', 'Abdomen'), 1, { kg: '0', segundos: '40' })
  const sprint = await agregar(page, 'Sprint', 'Pierna')
  await confirmar(sprint, 1, { kg: '0', segundos: '12,3', metros: '100' })
  await sprint.getByRole('button', { name: '+ Serie' }).click()
  await confirmar(sprint, 2, { kg: '0', segundos: '11,8', metros: '100' })
  await confirmar(await agregar(page, 'Dominadas', 'Espalda'), 1, { kg: '0', reps: '8' })
  await agregar(page, 'Sentadilla', 'Pierna') // No la hice.
  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await page.getByRole('button', { name: 'Terminar', exact: true }).click()

  await expect(saludo(page)).toBeVisible()
  const resumen = page.locator('section', { has: page.getByRole('heading', { name: 'Sesión guardada' }) })
  // \s y no un espacio: los de dentro de una serie no se parten.
  await expect(resumen.getByRole('listitem')).toHaveText([
    /3 ejercicios/,
    /Plancha\s*40\ss$/,
    /Sprint\s*12,3\ss\s·\s100\sm \/ 11,8\ss\s·\s100\sm$/,
    /Dominadas\s*peso\scorporal\s×\s8$/,
  ])

  // Sin recargar: la app sigue abierta desde que terminé.
  await page.getByRole('button', { name: 'Empezar sesión libre' }).click()
  await expect(await agregar(page, 'Plancha', 'Abdomen')).toContainText('última vez: 40 s')
  const otroSprint = await agregar(page, 'Sprint', 'Pierna')
  await expect(otroSprint).toContainText('última vez: 12,3 s · 100 m')
  await expect(otroSprint.getByRole('textbox', { name: 'segundos' })).toHaveValue('11,8')
  await expect(otroSprint.getByRole('textbox', { name: 'metros' })).toHaveValue('100')
  await expect(page.getByText('null')).toHaveCount(0)
  await page.getByRole('button', { name: 'Terminar sesión' }).click()
  await page.getByRole('button', { name: /^Descartar|^Terminar$/ }).click()

  // En el Historial, lo mismo: 3 ejercicios y ninguna tarjeta vacía.
  await expect(saludo(page)).toBeVisible()
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Historial' }).click()
  await expect(page.locator('.registro')).toHaveText(/3 ejercicios ·\s*4 series/)
  await page.locator('.registro').click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Plancha', 'Sprint', 'Dominadas'])
})
