// El tablero en el celular: guardado con su hora y el ejercicio elegido (T-009-11).
// Spec 009 · RF-009-09 · RNF-009-02 · CA-RNF-009-02a, CA-009-09c · plan 009, sección 4.2.
//
// Como en sesion.test.js: el servidor es falso y el almacén es un IndexedDB
// simulado que persiste entre "aperturas" de la app.

import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { textoDeActualizado } from '../reglas/tablero.js'

const servidor = { conectado: true, estado: 200, pedidas: [] }

const respuesta = (clave = 'press de banca') => ({ vacio: false, racha: 3, fuerza: { clave } })

vi.mock('../datos/api.js', async (original) => {
  const real = await original()
  return {
    ...real,
    pedir: vi.fn(async (metodo, url) => {
      if (!servidor.conectado) throw new real.ErrorDeApi(0, 'Sin conexión.')
      if (url.startsWith('/api/progreso/tablero/')) {
        servidor.pedidas.push(url)
        if (servidor.estado !== 200) throw new real.ErrorDeApi(servidor.estado, 'Algo salió mal. Inténtalo de nuevo.')
        const clave = new URL(url, 'http://x').searchParams.get('fuerza')
        return respuesta(clave ?? 'press de banca')
      }
      return {}
    }),
  }
})

async function abrirApp() {
  vi.resetModules()
  const modulo = await import('./tablero.js')
  await modulo.cargarTablero()
  return modulo
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  Object.assign(servidor, { conectado: true, estado: 200, pedidas: [] })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 2, 7, 40))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('con señal', () => {
  it('trae el tablero y lo deja a la vista', async () => {
    const { tablero } = await abrirApp()

    expect(servidor.pedidas).toEqual(['/api/progreso/tablero/'])
    expect(tablero.datos).toEqual(respuesta())
    expect(tablero.sinConexion).toBe(false)
    expect(tablero.cargando).toBe(false)
  })
})

describe('sin señal (RNF-009-02)', () => {
  it('CA-RNF-009-02a: muestra lo guardado con la hora en que llegó', async () => {
    await abrirApp()
    servidor.conectado = false
    vi.setSystemTime(new Date(2026, 11, 2, 9, 15))

    const { tablero } = await abrirApp()

    expect(tablero.datos).toEqual(respuesta())
    expect(tablero.sinConexion).toBe(true)
    expect(textoDeActualizado(tablero.actualizado, new Date())).toBe('Actualizado hoy a las 7:40')
  })

  it('sin nada guardado no inventa un tablero', async () => {
    servidor.conectado = false

    const { tablero } = await abrirApp()

    expect(tablero.datos).toBeNull()
    expect(tablero.sinConexion).toBe(true)
  })

  it('un servidor caído (5xx) se trata igual que no tener señal', async () => {
    await abrirApp()
    servidor.estado = 502

    const { tablero } = await abrirApp()

    expect(tablero.datos).toEqual(respuesta())
    expect(tablero.sinConexion).toBe(true)
  })

  it('otro error no borra lo que hay y deja su mensaje', async () => {
    await abrirApp()
    servidor.estado = 400

    const { tablero } = await abrirApp()

    expect(tablero.datos).toEqual(respuesta())
    expect(tablero.error).toBe('Algo salió mal. Inténtalo de nuevo.')
  })
})

describe('el ejercicio de la fuerza estimada (CA-009-09c)', () => {
  it('lo pide al servidor y se recuerda al volver a abrir la app', async () => {
    const app = await abrirApp()

    await app.elegirEjercicio('sentadilla')
    expect(app.tablero.datos.fuerza.clave).toBe('sentadilla')

    await abrirApp()
    expect(servidor.pedidas.at(-1)).toBe('/api/progreso/tablero/?fuerza=sentadilla')
  })

  it('la clave va escapada en la dirección', async () => {
    const app = await abrirApp()

    await app.elegirEjercicio('press de banca & más')

    expect(servidor.pedidas.at(-1)).toBe('/api/progreso/tablero/?fuerza=press%20de%20banca%20%26%20m%C3%A1s')
  })
})

describe('al salir de la cuenta (RNF-ACC-04)', () => {
  it('no queda ni el tablero ni el ejercicio elegido', async () => {
    const app = await abrirApp()
    await app.elegirEjercicio('sentadilla')
    const sesion = await import('./sesion.js')

    await sesion.olvidarDatosLocales()

    expect(app.tablero.datos).toBeNull()
    servidor.conectado = false
    const despues = await abrirApp()
    expect(despues.tablero.datos).toBeNull()
    servidor.conectado = true
    await abrirApp()
    expect(servidor.pedidas.at(-1)).toBe('/api/progreso/tablero/')
  })
})
