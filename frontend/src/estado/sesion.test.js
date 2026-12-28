// La sesión en curso, con y sin conexión (T-006-30 a T-006-33).
// Spec 006 · RF-006-08, 16, 17, 18 · RNF-006-05, 06 · CA-006-03b, 16a, 17a.
//
// El servidor es falso y controlable: puede estar arriba o "sin señal".
// El almacén del celular es un IndexedDB simulado que persiste entre "aperturas".

import { IDBFactory, IDBObjectStore as FDBObjectStore } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ErrorDeApi } from '../datos/api.js'
import { fechaLocal, rutinasHechasHoy } from '../reglas/progreso.js'

const servidor = {
  conectado: true,
  recibidas: [],
  sesionEnCurso: null,
  ultimaVez: {},
  catalogo: { grupos: [], ejercicios: [] },
  rutinas: [],
  recientes: [],
  hechasHoy: null,
  records: {},
}

vi.mock('../datos/api.js', async (original) => {
  const real = await original()
  return {
    ...real,
    pedir: vi.fn(async (metodo, url, cuerpo) => {
      if (!servidor.conectado) throw new real.ErrorDeApi(0, 'Sin conexión.')
      if (url === '/api/arranque/') {
        return {
          sesion_en_curso: servidor.sesionEnCurso,
          ultima_vez: servidor.ultimaVez,
          catalogo: servidor.catalogo,
          rutinas: servidor.rutinas,
          recientes: servidor.recientes,
          hechas_hoy: servidor.hechasHoy,
          records: servidor.records,
        }
      }
      servidor.recibidas.push({ metodo, url, cuerpo })
      return metodo === 'DELETE' ? null : {}
    }),
  }
})

const ULTIMA_VEZ = {
  'press inclinado': {
    nombre: 'Press inclinado',
    grupo: 'Pecho',
    nota: '',
    series: [
      { numero: 1, peso: 30, reps: 10 },
      { numero: 2, peso: 32.5, reps: 8 },
    ],
  },
}

const CATALOGO = {
  grupos: [
    { id: 'g-pecho', nombre: 'Pecho' },
    { id: 'g-pierna', nombre: 'Pierna' },
  ],
  ejercicios: [{ id: 'e-press', nombre: 'Press inclinado', grupo: 'g-pecho' }],
}

const PECHO = {
  id: 'rutina-pecho',
  nombre: 'Pecho',
  dias: [1],
  ejercicios: [
    { ejercicio: 'e-press', nombre: 'Press inclinado', grupo: 'Pecho', series: 2, reps: 10, peso: 30 },
    { ejercicio: 'e-aperturas', nombre: 'Aperturas', grupo: 'Pecho', series: 1, reps: 12, peso: 12 },
  ],
}

/** Simula cerrar y volver a abrir la app: el código se carga de nuevo; el almacén sigue. */
async function abrirApp() {
  vi.resetModules()
  const modulo = await import('./sesion.js')
  await modulo.cargarArranque()
  return modulo
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  Object.assign(servidor, {
    conectado: true,
    recibidas: [],
    sesionEnCurso: null,
    ultimaVez: ULTIMA_VEZ,
    catalogo: CATALOGO,
    rutinas: [PECHO],
    recientes: [],
    hechasHoy: null,
    records: {},
  })
})

describe('arrancar', () => {
  it('con conexión trae la última vez del servidor', async () => {
    const { estado } = await abrirApp()

    expect(estado.ultimaVez).toEqual(ULTIMA_VEZ)
    expect(estado.sinConexion).toBe(false)
  })

  it('sin conexión y sin nada guardado, arranca vacía y avisa, sin fallar', async () => {
    servidor.conectado = false

    const { estado } = await abrirApp()

    expect(estado.sesion).toBeNull()
    expect(estado.sinConexion).toBe(true)
    expect(estado.cargando).toBe(false)
  })
})

describe('CA-006-17a: empezar y registrar sin conexión', () => {
  it('con lo que el celular trajo la última vez que tuvo señal, la serie viene precargada', async () => {
    await abrirApp() // ayer, con conexión

    servidor.conectado = false
    const app = await abrirApp() // hoy, en modo avión
    app.empezarSesionLibre()
    await app.agregarEjercicio('Press inclinado', 'Pecho')

    const serie = app.estado.sesion.ejercicios[0].series[0]
    // RF-008-04: el récord (32,5 × 8, sale de la última vez guardada) y la última vez como pista.
    expect(serie).toMatchObject({ peso: 32.5, reps: 8, origen: 'record', pista: { peso: 30, reps: 10 } })
  })
})

describe('CA-006-16a: confirmar sin señal, cerrar, abrir y recuperar la señal', () => {
  it('nada se pierde y todo llega al servidor en orden', async () => {
    servidor.conectado = false
    const antes = await abrirApp()
    await antes.empezarSesionLibre()
    await antes.agregarEjercicio('Press inclinado', 'Pecho')
    const ejercicio = antes.estado.sesion.ejercicios[0]
    await antes.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 30, reps: 10 })
    antes.agregarSerie(ejercicio)
    await antes.confirmarSerie(ejercicio, ejercicio.series[1], { peso: 32.5, reps: 8 })

    // RF-006-18: sin señal se ve cuántos cambios faltan por enviar.
    expect(antes.estado.pendientes).toBe(4)
    expect(servidor.recibidas).toHaveLength(0)

    // Cierro la app y la abro, todavía sin señal.
    const despues = await abrirApp()
    const recuperada = despues.estado.sesion
    expect(recuperada.ejercicios[0].series.map((s) => [s.peso, s.reps, s.confirmada])).toEqual([
      [30, 10, true],
      [32.5, 8, true],
    ])
    expect(despues.estado.pendientes).toBe(4)

    // Vuelve la señal.
    servidor.conectado = true
    await despues.sincronizar()

    expect(servidor.recibidas.map((o) => o.url.split('/')[2])).toEqual(['sesiones', 'sesiones', 'series', 'series'])
    expect(servidor.recibidas[2].cuerpo).toMatchObject({ peso: 30, reps: 10, confirmada: true })
    expect(despues.estado.pendientes).toBe(0)
  })

  it('mientras haya cambios sin enviar, la sesión del celular manda sobre la del servidor', async () => {
    servidor.conectado = false
    const antes = await abrirApp()
    await antes.empezarSesionLibre()
    await antes.agregarEjercicio('Press inclinado', 'Pecho')

    // Hay señal pero el servidor aún no sabe de esta sesión cuando se pide el arranque.
    servidor.conectado = true
    servidor.recibidas = []
    const despues = await abrirApp()

    expect(despues.estado.sesion?.ejercicios[0].nombre).toBe('Press inclinado')
  })
})

describe('RF-006-08: cierre a las 2 horas sin conexión', () => {
  it('una sesión olvidada se termina sola al abrir la app, con fin a las 2 horas', async () => {
    servidor.conectado = false
    const antes = await abrirApp()
    await antes.empezarSesionLibre()
    await antes.agregarEjercicio('Press inclinado', 'Pecho')
    const ejercicio = antes.estado.sesion.ejercicios[0]
    await antes.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 30, reps: 10 })
    const inicio = new Date(antes.estado.sesion.inicio)

    vi.useFakeTimers({ now: inicio.getTime() + 3 * 60 * 60 * 1000, toFake: ['Date'] })
    try {
      const despues = await abrirApp()

      expect(despues.estado.sesion).toBeNull()
      servidor.conectado = true
      await despues.sincronizar()
      const cierre = servidor.recibidas.at(-1)
      expect(cierre.cuerpo.fin).toBe(new Date(inicio.getTime() + 2 * 60 * 60 * 1000).toISOString())
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('salir de la cuenta', () => {
  it('borra del celular la sesión y los pendientes', async () => {
    servidor.conectado = false
    const app = await abrirApp()
    await app.empezarSesionLibre()

    await app.olvidarDatosLocales()

    expect(app.estado.sesion).toBeNull()
    expect(app.estado.pendientes).toBe(0)
    const otra = await abrirApp()
    expect(otra.estado.sesion).toBeNull()
  })
})

describe('T-002-12: catálogo y rutinas guardados en el celular', () => {
  it('con conexión, el arranque trae el catálogo y las rutinas', async () => {
    const { estado } = await abrirApp()

    expect(estado.catalogo).toEqual(CATALOGO)
    expect(estado.rutinas).toEqual([PECHO])
  })

  it('sin señal siguen disponibles los que trajo la última vez', async () => {
    await abrirApp()

    servidor.conectado = false
    const { estado } = await abrirApp()

    expect(estado.rutinas.map((r) => r.nombre)).toEqual(['Pecho'])
    expect(estado.catalogo.grupos).toHaveLength(2)
  })
})

describe('T-002-13: empezar una sesión desde una rutina, también sin señal', () => {
  it('CA-006-17a: en modo avión se empieza con la rutina guardada y todo queda pendiente en orden', async () => {
    await abrirApp() // ayer, con señal
    servidor.conectado = false
    const app = await abrirApp() // hoy, en modo avión

    await app.empezarSesionDesdeRutina(app.estado.rutinas[0])

    const sesion = app.estado.sesion
    expect(sesion.nombre).toBe('Pecho')
    expect(sesion.ejercicios.map((e) => e.series.length)).toEqual([2, 1])
    // RF-008-03: la referencia (el récord 32,5 × 8 supera lo previsto 30 × 10).
    expect(sesion.ejercicios[0].series[0]).toMatchObject({ peso: 32.5, reps: 8, origen: 'record' })
    expect(app.estado.pendientes).toBe(3) // la sesión y sus dos ejercicios

    servidor.conectado = true
    await app.sincronizar()

    const [inicio, ...ejercicios] = servidor.recibidas
    expect(inicio.cuerpo).toMatchObject({ nombre: 'Pecho', rutina: 'rutina-pecho', fin: null })
    expect(ejercicios.map((o) => o.cuerpo.nombre)).toEqual(['Press inclinado', 'Aperturas'])
  })

  it('cerrar y abrir la app a mitad de una sesión de rutina la conserva', async () => {
    await abrirApp()
    servidor.conectado = false
    const antes = await abrirApp()
    await antes.empezarSesionDesdeRutina(PECHO)

    const despues = await abrirApp()

    expect(despues.estado.sesion?.rutina).toBe('rutina-pecho')
    expect(despues.estado.sesion.ejercicios).toHaveLength(2)
  })

  it('no se puede empezar otra con una sesión en curso', async () => {
    const app = await abrirApp()
    await app.empezarSesionLibre()

    expect(() => app.empezarSesionDesdeRutina(PECHO)).toThrow('Ya tienes una sesión en curso.')
  })
})

describe('T-004-11: recientes y rutinas hechas hoy, también sin señal (RF-004-07, 10 · RNF-004-01)', () => {
  const hoy = () => fechaLocal(new Date())
  const RECIENTE = (n) => ({ id: `s-${n}`, nombre: `Sesión ${n}`, inicio: '2026-11-09T18:00:00-05:00', rutina: null })

  async function hacerSerie(app) {
    const ejercicio = app.estado.sesion.ejercicios[0]
    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 30, reps: 10 })
  }

  it('con conexión, el arranque trae las recientes y las hechas hoy', async () => {
    servidor.recientes = [RECIENTE(1)]
    servidor.hechasHoy = { fecha: hoy(), rutinas: ['rutina-pecho'] }

    const { estado } = await abrirApp()

    expect(estado.recientes).toEqual([RECIENTE(1)])
    expect(estado.hechasHoy).toEqual({ fecha: hoy(), rutinas: ['rutina-pecho'] })
  })

  it('al terminar una sesión de rutina sin señal, queda primera en recientes y su rutina como hecha', async () => {
    servidor.recientes = [RECIENTE(1), RECIENTE(2), RECIENTE(3)]
    await abrirApp()
    servidor.conectado = false
    const app = await abrirApp()
    await app.empezarSesionDesdeRutina(PECHO)
    await hacerSerie(app)

    await app.terminarSesion('', '')

    expect(app.estado.recientes.map((s) => s.nombre)).toEqual(['Pecho', 'Sesión 1', 'Sesión 2'])
    expect(app.estado.recientes[0]).toMatchObject({ rutina: 'rutina-pecho' })
    expect(rutinasHechasHoy(app.estado.hechasHoy, hoy())).toEqual(['rutina-pecho'])

    const reabierta = await abrirApp() // sigue sin señal
    expect(reabierta.estado.recientes[0].nombre).toBe('Pecho')
    expect(rutinasHechasHoy(reabierta.estado.hechasHoy, hoy())).toEqual(['rutina-pecho'])
  })

  it('una lista de hechas de ayer se reemplaza por la de hoy', async () => {
    servidor.hechasHoy = { fecha: '2020-01-01', rutinas: ['vieja'] }
    await abrirApp()
    servidor.conectado = false
    const app = await abrirApp()
    await app.empezarSesionDesdeRutina(PECHO)
    await hacerSerie(app)

    await app.terminarSesion('', '')

    expect(app.estado.hechasHoy).toEqual({ fecha: hoy(), rutinas: ['rutina-pecho'] })
  })

  it('una sesión vacía que se descarta no entra en recientes', async () => {
    const app = await abrirApp()
    await app.empezarSesionLibre()

    await app.terminarSesion('', '')

    expect(app.estado.recientes).toEqual([])
  })

  it('una sesión libre no marca ninguna rutina', async () => {
    const app = await abrirApp()
    await app.empezarSesionLibre()
    app.agregarEjercicio('Sentadilla', 'Pierna')
    await hacerSerie(app)

    await app.terminarSesion('', '')

    expect(app.estado.recientes[0]).toMatchObject({ nombre: 'Sesión libre', rutina: null })
    expect(rutinasHechasHoy(app.estado.hechasHoy, hoy())).toEqual([])
  })

  it('al salir de la cuenta se olvidan', async () => {
    servidor.recientes = [RECIENTE(1)]
    const app = await abrirApp()

    await app.olvidarDatosLocales()

    expect(app.estado.recientes).toEqual([])
    expect(app.estado.hechasHoy).toBeNull()
  })
})

describe('T-008-08: récords en el celular, también sin señal (RF-008-05, RNF-008-02)', () => {
  async function sesionConSentadilla(app) {
    app.empezarSesionLibre()
    await app.agregarEjercicio('Sentadilla', 'Pierna')
    return app.estado.sesion.ejercicios[0]
  }

  it('el arranque trae los récords y se quedan en el celular sin señal', async () => {
    servidor.records = { sentadilla: { peso: 60, reps: 6 } }
    await abrirApp()
    servidor.conectado = false

    const app = await abrirApp()

    expect(app.estado.records).toEqual({ sentadilla: { peso: 60, reps: 6 } })
  })

  it('CA-008-05a: en modo avión, una serie mejor sube el récord al instante y se conserva', async () => {
    servidor.records = { sentadilla: { peso: 60, reps: 6 } }
    await abrirApp()
    servidor.conectado = false
    const app = await abrirApp()
    const sentadilla = await sesionConSentadilla(app)

    await app.confirmarSerie(sentadilla, sentadilla.series[0], { peso: 62.5, reps: 6 })

    expect(app.estado.records.sentadilla).toEqual({ peso: 62.5, reps: 6 })
    const reabierta = await abrirApp()
    expect(reabierta.estado.records.sentadilla).toEqual({ peso: 62.5, reps: 6 })
  })

  it('una serie que no supera no cambia el récord', async () => {
    servidor.records = { sentadilla: { peso: 60, reps: 6 } }
    const app = await abrirApp()
    const sentadilla = await sesionConSentadilla(app)

    await app.confirmarSerie(sentadilla, sentadilla.series[0], { peso: 55, reps: 12 })

    expect(app.estado.records.sentadilla).toEqual({ peso: 60, reps: 6 })
  })

  it('la sesión de rutina se precarga con el récord del celular', async () => {
    servidor.records = { 'press inclinado': { peso: 35, reps: 5 } }
    const app = await abrirApp()

    await app.empezarSesionDesdeRutina(PECHO)

    expect(app.estado.sesion.ejercicios[0].series[0]).toMatchObject({ peso: 35, reps: 5, origen: 'record' })
  })

  it('al salir de la cuenta se olvidan', async () => {
    servidor.records = { sentadilla: { peso: 60, reps: 6 } }
    const app = await abrirApp()

    await app.olvidarDatosLocales()

    expect(app.estado.records).toEqual({})
  })
})

describe('T-008-10: quitar y deshacer viajan en un orden que el servidor acepta (plan 008, 4.4)', () => {
  /**
   * Un servidor de juguete con la regla real: dos series del mismo ejercicio no
   * pueden tener el mismo número. Reproduce los envíos en orden y falla si chocan.
   */
  function reproducir(recibidas) {
    const series = new Map()
    for (const { metodo, url, cuerpo } of recibidas.filter((o) => o.url.startsWith('/api/series/'))) {
      const id = url.split('/')[3]
      if (metodo === 'DELETE') {
        series.delete(id)
        continue
      }
      for (const [otra, datos] of series) {
        if (otra !== id && datos.ejercicio === cuerpo.ejercicio && datos.numero === cuerpo.numero) {
          throw new Error(`Choque: la serie ${id} pide el número ${cuerpo.numero}, que ya tiene ${otra}`)
        }
      }
      series.set(id, { ejercicio: cuerpo.ejercicio, numero: cuerpo.numero, peso: cuerpo.peso })
    }
    return [...series.entries()].sort((a, b) => a[1].numero - b[1].numero).map(([id, datos]) => [id, datos.numero])
  }

  async function tresConfirmadas() {
    const app = await abrirApp()
    app.empezarSesionLibre()
    await app.agregarEjercicio('Sentadilla', 'Pierna')
    const ejercicio = app.estado.sesion.ejercicios[0]
    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 60, reps: 8 })
    for (const peso of [65, 70]) {
      await app.agregarSerie(ejercicio)
      await app.confirmarSerie(ejercicio, ejercicio.series.at(-1), { peso, reps: 6 })
    }
    return { app, ejercicio, ids: ejercicio.series.map((serie) => serie.id) }
  }

  it('CA-008-08a: al quitar la 2, el servidor queda con 1 y 2 sin choques', async () => {
    const { app, ejercicio, ids } = await tresConfirmadas()

    await app.quitarSerie(ejercicio, ejercicio.series[1])

    expect(reproducir(servidor.recibidas)).toEqual([
      [ids[0], 1],
      [ids[2], 2],
    ])
    expect(app.estado.pendientes).toBe(0)
  })

  it('CA-008-09a: deshacer devuelve la 2, también en el servidor, sin choques', async () => {
    const { app, ejercicio, ids } = await tresConfirmadas()
    const quitada = await app.quitarSerie(ejercicio, ejercicio.series[1])

    await app.deshacerQuitarSerie(ejercicio, quitada)

    expect(ejercicio.series.map((serie) => [serie.id, serie.numero, serie.confirmada])).toEqual([
      [ids[0], 1, true],
      [ids[1], 2, true],
      [ids[2], 3, true],
    ])
    expect(reproducir(servidor.recibidas)).toEqual([
      [ids[0], 1],
      [ids[1], 2],
      [ids[2], 3],
    ])
  })

  it('sin señal, quitar y deshacer quedan en la cola y llegan en orden', async () => {
    const { app, ejercicio, ids } = await tresConfirmadas()
    servidor.conectado = false
    const quitada = await app.quitarSerie(ejercicio, ejercicio.series[0])
    await app.deshacerQuitarSerie(ejercicio, quitada)
    await app.quitarSerie(ejercicio, ejercicio.series[2])

    servidor.conectado = true
    await app.sincronizar()

    expect(reproducir(servidor.recibidas)).toEqual([
      [ids[0], 1],
      [ids[1], 2],
    ])
  })

  // T-012-01 · CA-012-05c (RNF-012-01): lo guardado es lo que se ve, aunque dos toques lleguen a la vez.
  it.each([
    ['con señal', true],
    ['sin señal', false],
  ])('CA-012-05c: dos "Quitar" a la vez, %s: el servidor queda como la pantalla', async (_, conectado) => {
    const { app, ejercicio, ids } = await tresConfirmadas()
    servidor.conectado = conectado

    await Promise.all([
      app.quitarSerie(ejercicio, ejercicio.series[0]),
      app.quitarSerie(ejercicio, ejercicio.series[0]),
    ])
    servidor.conectado = true
    await app.sincronizar()

    expect(ejercicio.series.map((serie) => [serie.id, serie.numero])).toEqual([[ids[2], 1]])
    expect(reproducir(servidor.recibidas)).toEqual([[ids[2], 1]])
  })

  it('RNF-012-01: quitar, confirmar y deshacer sin esperar entre uno y otro terminan igual en los dos lados', async () => {
    const { app, ejercicio, ids } = await tresConfirmadas()

    const quitando = app.quitarSerie(ejercicio, ejercicio.series[0])
    const confirmando = app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 66, reps: 6 })
    const quitada = await quitando
    await Promise.all([confirmando, app.deshacerQuitarSerie(ejercicio, quitada)])
    await app.sincronizar()

    expect(reproducir(servidor.recibidas)).toEqual([
      [ids[0], 1],
      [ids[1], 2],
      [ids[2], 3],
    ])
  })

  it('T-012-02: "Deshacer" se puede ofrecer al instante, sin esperar al servidor (RF-012-05)', async () => {
    const { app, ejercicio, ids } = await tresConfirmadas()
    const { pedir } = await import('../datos/api.js')
    let responder
    pedir.mockImplementationOnce(() => new Promise((resolver) => (responder = resolver)))
    let quitada = null

    const enviando = app.quitarSerie(ejercicio, ejercicio.series[0], (resultado) => (quitada = resultado))

    expect(quitada.serie.id).toBe(ids[0])
    await vi.waitFor(() => expect(responder).toBeTypeOf('function'))
    responder({})
    await enviando
  })

  it('quitar una serie sin confirmar no envía nada', async () => {
    const app = await abrirApp()
    app.empezarSesionLibre()
    await app.agregarEjercicio('Sentadilla', 'Pierna')
    const ejercicio = app.estado.sesion.ejercicios[0]
    await app.agregarSerie(ejercicio)
    const antes = servidor.recibidas.length

    await app.quitarSerie(ejercicio, ejercicio.series[1])

    expect(servidor.recibidas.length).toBe(antes)
    expect(ejercicio.series.map((serie) => serie.numero)).toEqual([1])
  })
})

describe('T-011-10: lo que falta es reps (RNF-011-01, 02)', () => {
  it('CA-011-11a: una sesión y un envío guardados antes de la 011 siguen iguales, por reps, y se envían', async () => {
    // El celular, tal como lo dejó la versión anterior: sin control, sin tiempo, sin señal.
    const { crearAlmacen } = await import('../datos/almacen.js')
    const { crearCola } = await import('../datos/cola.js')
    const almacen = crearAlmacen()
    const sesionDeAntes = {
      id: 's-vieja',
      nombre: '',
      rutina: null,
      inicio: new Date().toISOString(),
      fin: null,
      nota: '',
      ejercicios: [
        {
          id: 'e-viejo',
          nombre: 'Press inclinado',
          grupo: 'Pecho',
          orden: 1,
          nota: '',
          series: [{ id: 'r-vieja', numero: 1, peso: 30, reps: 10, confirmada: true }],
        },
      ],
    }
    await almacen.guardar('estado', { sesion: sesionDeAntes, ultimaVez: ULTIMA_VEZ, records: {} })
    const envioDeAntes = {
      metodo: 'PUT',
      url: '/api/series/r-vieja/',
      cuerpo: { ejercicio: 'e-viejo', numero: 1, peso: 30, reps: 10, confirmada: true, momento: new Date().toISOString() },
    }
    await crearCola({ almacen, enviar: async () => {} }).agregar(envioDeAntes)

    const app = await abrirApp() // la app ya actualizada, con señal

    const ejercicio = app.estado.sesion.ejercicios[0]
    expect(ejercicio).toMatchObject({ control: 'reps', gana: '' })
    expect(ejercicio.series[0]).toMatchObject({ peso: 30, reps: 10, tiempo: null, distancia: null, confirmada: true })
    expect(servidor.recibidas).toEqual([envioDeAntes])
    expect(app.estado.pendientes).toBe(0)
  })

  it('una serie de reps viaja como siempre, sin tiempo', async () => {
    const app = await abrirApp()
    await app.empezarSesionLibre()
    await app.agregarEjercicio('Press inclinado', 'Pecho')
    const ejercicio = app.estado.sesion.ejercicios[0]

    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 30, reps: 10 })

    const envio = servidor.recibidas.find((recibida) => recibida.url.startsWith('/api/series/'))
    expect(envio.cuerpo).toMatchObject({ peso: 30, reps: 10 })
    expect(envio.cuerpo).not.toHaveProperty('tiempo')
  })
})

describe('T-011-11: precarga y récord por tiempo, también sin señal (RN-011-10, RNF-011-03)', () => {
  const CATALOGO_CON_TIEMPO = {
    grupos: CATALOGO.grupos,
    ejercicios: [
      ...CATALOGO.ejercicios,
      { id: 'e-sprint', nombre: 'Sprint', grupo: 'g-pierna', control: 'tiempo', gana: 'menos' },
      { id: 'e-plancha', nombre: 'Plancha isométrica', grupo: 'g-pierna', control: 'tiempo', gana: 'mas' },
    ],
  }
  const PISTA = {
    id: 'rutina-pista',
    nombre: 'Pista',
    dias: [],
    ejercicios: [
      { ejercicio: 'e-sprint', nombre: 'Sprint', grupo: 'Pierna', series: 2, reps: null, tiempo: 15, distancia: 100, peso: 0, control: 'tiempo', gana: 'menos' },
      { ejercicio: 'e-plancha', nombre: 'Plancha isométrica', grupo: 'Pierna', series: 3, reps: null, tiempo: 45, distancia: null, peso: 0, control: 'tiempo', gana: 'mas' },
    ],
  }

  beforeEach(() => {
    Object.assign(servidor, { catalogo: CATALOGO_CON_TIEMPO, rutinas: [PISTA] })
  })

  it('CA-011-06c: el sprint viene con el récord de su distancia y la plancha con el suyo', async () => {
    servidor.records = {
      sprint: { 100: { peso: 0, tiempo: 13.8, distancia: 100 }, 200: { peso: 0, tiempo: 29, distancia: 200 } },
      'plancha isometrica': { peso: 0, tiempo: 75, distancia: null },
    }
    const app = await abrirApp()

    await app.empezarSesionDesdeRutina(PISTA)

    const [sprint, plancha] = app.estado.sesion.ejercicios
    expect(sprint).toMatchObject({ control: 'tiempo', gana: 'menos' })
    expect(sprint.series[0]).toMatchObject({ peso: 0, reps: null, tiempo: 13.8, distancia: 100, origen: 'record' })
    expect(plancha.series).toHaveLength(3)
    expect(plancha.series[2]).toMatchObject({ tiempo: 75, distancia: null, origen: 'record' })
  })

  it('sin récord a esa distancia, el sprint viene con lo previsto', async () => {
    servidor.records = { sprint: { 200: { peso: 0, tiempo: 29, distancia: 200 } } }
    const app = await abrirApp()

    await app.empezarSesionDesdeRutina(PISTA)

    expect(app.estado.sesion.ejercicios[0].series[0]).toMatchObject({ tiempo: 15, distancia: 100, origen: 'rutina' })
  })

  it('un ejercicio por tiempo del catálogo entra por tiempo; uno nuevo, por reps (RN-011-16)', async () => {
    const app = await abrirApp()
    app.empezarSesionLibre()

    await app.agregarEjercicio('Sprint', 'Pierna')
    await app.agregarEjercicio('Saltos al cajón', 'Pierna')

    const [sprint, saltos] = app.estado.sesion.ejercicios
    expect([sprint.control, sprint.gana, saltos.control, saltos.gana]).toEqual(['tiempo', 'menos', 'reps', ''])
  })

  it('CA-011-05b: un sprint confirmado sin señal llega una sola vez, con 100 m y 14,2 s, y sube el récord', async () => {
    servidor.records = { sprint: { 100: { peso: 0, tiempo: 15, distancia: 100 } } }
    await abrirApp()
    servidor.conectado = false
    const sinSenal = await abrirApp()
    await sinSenal.empezarSesionDesdeRutina(PISTA)
    const sprint = sinSenal.estado.sesion.ejercicios[0]

    await sinSenal.confirmarSerie(sprint, sprint.series[0], { peso: 0, tiempo: '14,2', distancia: 100 })

    expect(sinSenal.estado.records.sprint).toEqual({ 100: { peso: 0, tiempo: 14.2, distancia: 100 } })
    servidor.conectado = true
    const conSenal = await abrirApp()
    const series = servidor.recibidas.filter((recibida) => recibida.url === `/api/series/${sprint.series[0].id}/`)
    expect(series).toHaveLength(1)
    expect(series[0].cuerpo).toMatchObject({ peso: 0, tiempo: 14.2, distancia: 100, confirmada: true })
    expect(series[0].cuerpo).not.toHaveProperty('reps')
    expect(conSenal.estado.pendientes).toBe(0)
  })

  it('una plancha que no supera no cambia el récord; una que sí, lo sube', async () => {
    servidor.records = { 'plancha isometrica': { peso: 0, tiempo: 75, distancia: null } }
    const app = await abrirApp()
    await app.empezarSesionDesdeRutina(PISTA)
    const plancha = app.estado.sesion.ejercicios[1]

    await app.confirmarSerie(plancha, plancha.series[0], { peso: 0, tiempo: 60 })
    expect(app.estado.records['plancha isometrica']).toEqual({ peso: 0, tiempo: 75, distancia: null })

    await app.confirmarSerie(plancha, plancha.series[1], { peso: 0, tiempo: '1:30' })
    expect(app.estado.records['plancha isometrica']).toEqual({ peso: 0, tiempo: 90, distancia: null })
  })

  it('un tiempo que no cumple la regla no se confirma ni se envía', async () => {
    const app = await abrirApp()
    await app.empezarSesionDesdeRutina(PISTA)
    const sprint = app.estado.sesion.ejercicios[0]

    expect(() => app.confirmarSerie(sprint, sprint.series[0], { peso: 0, tiempo: '12,34', distancia: 100 })).toThrow(
      'El tiempo admite una sola décima.',
    )
    expect(sprint.series[0].confirmada).toBe(false)
  })
})

describe('T-012-05: lo escrito sin confirmar se conserva (RF-012-02, RNF-012-02)', () => {
  async function dosSeries() {
    const app = await abrirApp()
    app.empezarSesionLibre()
    await app.agregarEjercicio('Sentadilla', 'Pierna')
    const ejercicio = app.estado.sesion.ejercicios[0]
    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 53, reps: 9 })
    await app.agregarSerie(ejercicio)
    return { app, ejercicio }
  }

  it('CA-012-02a: sin señal y cerrando la app, la cambiada y la pendiente siguen como las escribí', async () => {
    const { app, ejercicio } = await dosSeries()
    servidor.conectado = false
    await app.escribirSerie(ejercicio.series[0], { peso: '53,5', reps: 5, tiempo: null, distancia: null })
    await app.escribirSerie(ejercicio.series[1], { peso: 50, reps: 8, tiempo: null, distancia: null })

    const despues = await abrirApp()

    const [cambiada, pendiente] = despues.estado.sesion.ejercicios[0].series
    expect(cambiada).toMatchObject({ peso: 53, reps: 9, confirmada: true, borrador: { peso: '53,5', reps: 5 } })
    expect(pendiente).toMatchObject({ confirmada: false, borrador: { peso: 50, reps: 8 } })
  })

  it('RN-012-03: escribir no envía nada al servidor, y ningún envío lleva el borrador', async () => {
    const { app, ejercicio } = await dosSeries()
    const antes = servidor.recibidas.length

    await app.escribirSerie(ejercicio.series[0], { peso: 60, reps: 5, tiempo: null, distancia: null })
    expect(servidor.recibidas.length).toBe(antes)

    await app.anotarEjercicio(ejercicio, 'nota')
    await app.terminarSesion('', '')
    expect(JSON.stringify(servidor.recibidas)).not.toContain('borrador')
  })

  it('CA-012-02b: quitar y deshacer devuelve la serie con su corrección', async () => {
    const { app, ejercicio } = await dosSeries()
    await app.escribirSerie(ejercicio.series[0], { peso: '53,5', reps: 5, tiempo: null, distancia: null })

    const quitada = await app.quitarSerie(ejercicio, ejercicio.series[0])
    await app.deshacerQuitarSerie(ejercicio, quitada)

    expect(ejercicio.series[0]).toMatchObject({ numero: 1, peso: 53, reps: 9, borrador: { peso: '53,5', reps: 5 } })
  })

  it('CA-012-RNF: una sesión de antes de la 012 sigue igual y se termina sin avisos', async () => {
    const { app, ejercicio } = await dosSeries()
    servidor.conectado = false
    await app.confirmarSerie(ejercicio, ejercicio.series[1], { peso: 50, reps: 8 })
    servidor.conectado = true

    const despues = await abrirApp()
    expect(despues.estado.sesion.ejercicios[0].series.map((serie) => [serie.peso, serie.reps])).toEqual([[53, 9], [50, 8]])
    await despues.terminarSesion('', '')

    expect(despues.estado.aviso).toBe('')
    expect(despues.estado.pendientes).toBe(0)
  })
})

describe('terminar con series cambiadas (RF-012-03, 04)', () => {
  const HORA = 60 * 60 * 1000

  /** Press de banca con 53 × 9 y 50 × 8 confirmadas, y lo que se escriba encima. */
  async function conCambios(...cambios) {
    const app = await abrirApp()
    app.empezarSesionLibre()
    await app.agregarEjercicio('Press de banca', 'Pecho')
    const ejercicio = app.estado.sesion.ejercicios[0]
    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 53, reps: 9 })
    await app.agregarSerie(ejercicio)
    await app.confirmarSerie(ejercicio, ejercicio.series[1], { peso: 50, reps: 8 })
    for (const [indice, valores] of cambios) {
      await app.escribirSerie(ejercicio.series[indice], { tiempo: null, distancia: null, ...valores })
    }
    return { app, ejercicio, inicio: new Date(app.estado.sesion.inicio) }
  }

  /** Lo que quedó en el servidor de cada serie, por número. */
  function guardadas() {
    const series = new Map()
    for (const { url, cuerpo } of servidor.recibidas.filter((o) => o.url.startsWith('/api/series/'))) {
      series.set(url, [cuerpo.numero, cuerpo.peso, cuerpo.reps])
    }
    return [...series.values()].sort((a, b) => a[0] - b[0])
  }

  it('CA-012-03a: confirmar cambios y terminar guarda el valor nuevo, antes del cierre y con su misma hora', async () => {
    const { app } = await conCambios([0, { peso: '53,5', reps: 5 }])

    await app.confirmarCambiosYTerminar('', '')

    expect(guardadas()).toEqual([[1, 53.5, 5], [2, 50, 8]])
    const [serie, cierre] = servidor.recibidas.slice(-2)
    expect(cierre.cuerpo.fin).toBe(serie.cuerpo.momento)
    expect(app.estado.sesion).toBeNull()
    expect(app.estado.resumen.ejercicios[0].series[0]).toMatchObject({ peso: 53.5, reps: 5 })
    expect(app.estado.correccionesPerdidas).toEqual([])
  })

  it('el récord sube con el valor nuevo, también sin señal (RNF-012-02)', async () => {
    const { app } = await conCambios([0, { peso: 80, reps: 5 }])
    servidor.conectado = false

    await app.confirmarCambiosYTerminar('', '')

    expect(app.estado.records['press de banca']).toEqual({ peso: 80, reps: 5 })
    servidor.conectado = true
    await app.sincronizar()
    expect(guardadas()).toEqual([[1, 80, 5], [2, 50, 8]])
  })

  it('CA-012-03b: terminar sin los cambios deja el valor confirmado, sin aviso', async () => {
    const { app } = await conCambios([0, { peso: '53,5', reps: 5 }])

    await app.terminarSesion('', '')

    expect(guardadas()).toEqual([[1, 53, 9], [2, 50, 8]])
    expect(app.estado.correccionesPerdidas).toEqual([])
  })

  it('CA-012-03c: si un valor no es válido no se confirma ninguno y dice qué serie es', async () => {
    const { app, ejercicio } = await conCambios([0, { peso: 52, reps: 9 }], [1, { peso: '600', reps: 5 }])
    const antes = servidor.recibidas.length

    await expect(app.confirmarCambiosYTerminar('', '')).rejects.toMatchObject({
      mensaje: expect.stringMatching(/^Press de banca, serie 2: .*0 y 500/),
    })

    expect(servidor.recibidas.length).toBe(antes)
    expect(app.estado.sesion).not.toBeNull()
    expect(ejercicio.series.map((serie) => [serie.peso, Boolean(serie.borrador)])).toEqual([[53, true], [50, true]])
  })

  it('una nota demasiado larga tampoco confirma nada', async () => {
    const { app, ejercicio } = await conCambios([0, { peso: 52, reps: 9 }])

    await expect(app.confirmarCambiosYTerminar('', 'x'.repeat(281))).rejects.toMatchObject({ campo: 'nota' })

    expect(ejercicio.series[0].peso).toBe(53)
  })

  it('CA-012-04a: cerrada sola a las 2 horas, queda lo confirmado y el aviso se queda hasta cerrarlo', async () => {
    const { inicio } = await conCambios([0, { peso: '53,5', reps: 5 }])
    vi.useFakeTimers({ now: inicio.getTime() + 2 * HORA + 60_000, toFake: ['Date'] })
    try {
      let app = await abrirApp()
      const perdidas = [{ nombre: 'Press de banca', numero: 1, antes: '53 kg × 9', ahora: '53,5 kg × 5' }]
      expect(app.estado.sesion).toBeNull()
      expect(guardadas()).toEqual([[1, 53, 9], [2, 50, 8]])
      expect(app.estado.correccionesPerdidas).toEqual(perdidas)

      app = await abrirApp()
      expect(app.estado.correccionesPerdidas).toEqual(perdidas)

      await app.cerrarAvisoDeCorrecciones()
      app = await abrirApp()
      expect(app.estado.correccionesPerdidas).toEqual([])
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['terminarSesion', 'confirmarCambiosYTerminar'])(
    'CA-012-04b: con la app abierta y pasadas las 2 horas, %s deja lo confirmado, fin a las 2 horas y el aviso',
    async (accion) => {
      const { app, inicio } = await conCambios([0, { peso: '53,5', reps: 5 }])
      vi.useFakeTimers({ now: inicio.getTime() + 2 * HORA + 10 * 60_000, toFake: ['Date'] })
      try {
        await app[accion]('', '')

        expect(guardadas()).toEqual([[1, 53, 9], [2, 50, 8]])
        expect(servidor.recibidas.at(-1).cuerpo.fin).toBe(new Date(inicio.getTime() + 2 * HORA).toISOString())
        expect(app.estado.correccionesPerdidas).toHaveLength(1)
      } finally {
        vi.useRealTimers()
      }
    },
  )

  it('al salir de la cuenta el aviso también se olvida (RNF-ACC-04)', async () => {
    const { app, inicio } = await conCambios([0, { peso: '53,5', reps: 5 }])
    vi.useFakeTimers({ now: inicio.getTime() + 3 * HORA, toFake: ['Date'] })
    try {
      await app.terminarSesion('', '')
      await app.olvidarDatosLocales()
      expect(app.estado.correccionesPerdidas).toEqual([])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('T-012-05: cerrar la app a mitad de un guardado (RF-012-02, RNF-012-01)', () => {
  /** Desde ahora solo se completan las primeras `cantidad` escrituras; las demás, como si la app ya no estuviera. */
  function cortarTras(cantidad) {
    const vistas = new Set()
    return vi.spyOn(FDBObjectStore.prototype, 'put').mockImplementation(function (...datos) {
      vistas.add(this.transaction)
      if ([...vistas].indexOf(this.transaction) >= cantidad) throw new Error('La app se cerró.')
      return ponerDeVerdad.apply(this, datos)
    })
  }
  const ponerDeVerdad = FDBObjectStore.prototype.put

  it.each([0, 1, 2, 3])('con %i escrituras hechas, lo que se ve confirmado llega al servidor', async (escrituras) => {
    const app = await abrirApp()
    app.empezarSesionLibre()
    await app.agregarEjercicio('Sprint', 'Pierna')
    const ejercicio = app.estado.sesion.ejercicios[0]
    servidor.conectado = false

    const corte = cortarTras(escrituras)
    await app.confirmarSerie(ejercicio, ejercicio.series[0], { peso: 53, reps: 9 }).catch(() => {})
    corte.mockRestore()

    servidor.conectado = true
    const despues = await abrirApp()
    await despues.sincronizar()

    const enPantalla = despues.estado.sesion.ejercicios[0].series.filter((serie) => serie.confirmada).length
    const enElServidor = servidor.recibidas.filter(({ url }) => url.startsWith('/api/series/')).length
    expect(enElServidor).toBe(enPantalla)
  })
})
