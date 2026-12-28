// El tablero cuenta la sesión recién terminada (T-012-03).
// Spec 012 · RF-012-06 · RN-012-08 · CA-012-06a, 06b · bug B-02.
//
// Al terminar pasan dos cosas a la vez: se envía el cierre y se abre el Inicio,
// que pide el tablero. El servidor falso responde como el de verdad: cuenta las
// sesiones cuyo cierre ya le llegó en el momento en que le preguntan.

import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, expect, it, vi } from 'vitest'

const servidor = { conectado: true, cerradas: new Set(), demoraDelCierre: 0, demorasDelTablero: [] }
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms))

vi.mock('../datos/api.js', async (original) => {
  const real = await original()
  return {
    ...real,
    pedir: vi.fn(async (metodo, url, cuerpo) => {
      if (!servidor.conectado) throw new real.ErrorDeApi(0, 'Sin conexión.')
      if (url.startsWith('/api/progreso/tablero/')) {
        const datos = { vacio: false, sesiones: 2 + servidor.cerradas.size }
        await esperar(servidor.demorasDelTablero.shift() ?? 0)
        return datos
      }
      if (cuerpo?.fin) {
        await esperar(servidor.demoraDelCierre)
        servidor.cerradas.add(url)
      }
      return {}
    }),
  }
})

async function sesionConUnaSerie() {
  vi.resetModules()
  const app = await import('./sesion.js')
  const { tablero, cargarTablero } = await import('./tablero.js')
  app.empezarSesionLibre()
  await app.agregarEjercicio('Sentadilla', 'Pierna')
  const ejercicio = app.estado.sesion.ejercicios[0]
  await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 60, reps: 8 })
  return { app, tablero, cargarTablero }
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  Object.assign(servidor, { conectado: true, cerradas: new Set(), demoraDelCierre: 0, demorasDelTablero: [] })
})

it('CA-012-06a: con el cierre lento, el Inicio termina contando la sesión sin que yo haga nada', async () => {
  const { app, tablero, cargarTablero } = await sesionConUnaSerie()
  servidor.demoraDelCierre = 40

  const terminando = app.terminarSesion('', '')
  await cargarTablero() // el Inicio aparece de una vez y lo pide
  expect(tablero.datos.sesiones).toBe(2)
  await terminando

  await vi.waitFor(() => expect(tablero.datos.sesiones).toBe(3))
})

it('una respuesta vieja que llega tarde no pisa a la nueva', async () => {
  const { app, tablero, cargarTablero } = await sesionConUnaSerie()
  servidor.demoraDelCierre = 10
  servidor.demorasDelTablero = [80] // la primera pregunta se demora; la segunda no

  const terminando = app.terminarSesion('', '')
  const primera = cargarTablero()
  await terminando
  await vi.waitFor(() => expect(tablero.datos?.sesiones).toBe(3))
  await primera

  expect(tablero.datos.sesiones).toBe(3)
})

it('CA-012-06b: terminada sin señal, se cuenta cuando la señal vuelve y se envía', async () => {
  const { app, tablero, cargarTablero } = await sesionConUnaSerie()
  await cargarTablero()
  servidor.conectado = false

  await app.terminarSesion('', '')
  await cargarTablero()
  expect(tablero.datos.sesiones).toBe(2)
  expect(tablero.sinConexion).toBe(true)

  servidor.conectado = true
  await app.sincronizar()
  await vi.waitFor(() => expect(tablero.datos.sesiones).toBe(3))
  expect(tablero.sinConexion).toBe(false)
})

it('al salir de la cuenta, una respuesta en camino no vuelve a dejar datos (RNF-ACC-04)', async () => {
  const { app, tablero, cargarTablero } = await sesionConUnaSerie()
  servidor.demorasDelTablero = [30]

  const pidiendo = cargarTablero()
  await esperar(10)
  await app.olvidarDatosLocales()
  await pidiendo

  expect(tablero.datos).toBeNull()
})
