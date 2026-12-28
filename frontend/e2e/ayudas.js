// Lo que comparten las pruebas de flujo completo (spec 006 y spec 009).

import { expect } from '@playwright/test'

export const USUARIO = process.env.E2E_USUARIO ?? 'dueno'
export const TEMPORAL = process.env.E2E_CONTRASENA_TEMPORAL
// La que pone la primera prueba al cambiar la temporal; en tu equipo, la de tu cuenta de prueba.
export const NUEVA = process.env.E2E_CONTRASENA ?? 'Nueva-de-la-prueba-e2e-9'

export const saludo = (pagina) => pagina.getByRole('heading', { name: /^Hola/ })

async function escribirYEntrar(pagina, contrasena) {
  await pagina.getByLabel('Usuario o correo').fill(USUARIO)
  await pagina.getByLabel('Contraseña', { exact: true }).fill(contrasena)
  await pagina.getByRole('button', { name: 'Entrar' }).click()
}

/**
 * Entra a la cuenta de la prueba, sea cual sea la prueba que corra primero:
 * con la contraseña nueva si ya se cambió; si no, con la temporal, y la cambia
 * (RNF-ACC-09). Así las pruebas no dependen del orden.
 */
export async function entrar(pagina) {
  await pagina.goto('/')
  await escribirYEntrar(pagina, NUEVA)
  const rechazada = pagina.locator('.mensaje--error')
  // Con una sesión abierta la app entra directo a ella (RF-006): se minimiza para ver el inicio.
  const enCurso = pagina.getByRole('button', { name: 'Minimizar' })
  await expect(saludo(pagina).or(rechazada).or(enCurso)).toBeVisible()
  if (!(await rechazada.isVisible())) {
    if (await enCurso.isVisible()) {
      await enCurso.click()
    }
    await expect(saludo(pagina)).toBeVisible()
    return
  }

  await escribirYEntrar(pagina, TEMPORAL)
  await pagina.getByLabel('Contraseña temporal').fill(TEMPORAL)
  await pagina.getByLabel('Contraseña nueva (mínimo 10 caracteres)').fill(NUEVA)
  await pagina.getByLabel('Repite la contraseña nueva').fill(NUEVA)
  await pagina.locator('form button[type="submit"]').click()
  await expect(saludo(pagina)).toBeVisible()
}

/**
 * Deja la cuenta de la prueba sin sesiones, también si la prueba falló a la mitad.
 * Una sesión en curso no se puede eliminar (RF-006-15): primero se termina.
 */
export async function borrarSesiones(contexto) {
  const token = (await contexto.cookies()).find((galleta) => galleta.name === 'csrftoken')?.value ?? ''
  const headers = { 'X-CSRFToken': token }
  const leer = async (url) => (await contexto.request.get(url)).json()

  const { sesion_en_curso: enCurso } = await leer('/api/arranque/')
  if (enCurso) {
    const { nombre, inicio, nota } = enCurso
    await contexto.request.put(`/api/sesiones/${enCurso.id}/`, {
      headers,
      data: { nombre, inicio, nota, fin: new Date().toISOString() },
    })
  }
  for (const { id } of (await leer('/api/sesiones/')).sesiones) {
    await contexto.request.delete(`/api/sesiones/${id}/`, { headers })
  }
  expect((await leer('/api/sesiones/')).sesiones).toEqual([])
  expect((await leer('/api/arranque/')).sesion_en_curso).toBeNull()
}
