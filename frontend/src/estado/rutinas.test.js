// Editar rutinas y catálogo (T-002-14 a 16 · RNF-002-01).
// Estas acciones requieren conexión: sin ella se avisa y no se cambia nada.

import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const servidor = { conectado: true, recibidas: [] }

vi.mock('../datos/api.js', async (original) => {
  const real = await original()
  return {
    ...real,
    pedir: vi.fn(async (metodo, url, cuerpo) => {
      if (!servidor.conectado) throw new real.ErrorDeApi(0, 'Sin conexión.')
      servidor.recibidas.push({ metodo, url, cuerpo })
      if (url === '/api/arranque/') {
        return { sesion_en_curso: null, ultima_vez: {}, catalogo: { grupos: [], ejercicios: [] }, rutinas: [] }
      }
      const id = url.split('/').at(-2)
      // Spec 010: importar de texto.
      if (url === '/api/rutinas/importar/') {
        return {
          rutina: { id: cuerpo.id_rutina, nombre: 'Espalda B', dias: [1, 4], ejercicios: [] },
          ejercicios_nuevos: Object.keys(cuerpo.grupos).map((clave) => ({ id: 'e-' + clave, nombre: 'Remo Meadows', grupo: cuerpo.grupos[clave] })),
        }
      }
      if (url.endsWith('/duplicar/')) {
        return { rutina: { id: cuerpo.id_copia, nombre: 'Pecho (copia)', dias: [], ejercicios: [] } }
      }
      if (url.startsWith('/api/rutinas/') && metodo === 'PUT') return { rutina: { id, ...cuerpo, ejercicios: [] } }
      if (url.startsWith('/api/catalogo/ejercicios/') && metodo === 'PUT') return { ejercicio: { id, ...cuerpo } }
      if (url.startsWith('/api/catalogo/ejercicios/') && metodo === 'DELETE') {
        return { rutinas_eliminadas: [{ id: 'r-solo', nombre: 'Solo' }] }
      }
      if (url.startsWith('/api/catalogo/grupos/') && metodo === 'PUT') return { grupo: { id, ...cuerpo } }
      // Spec 008: sesión → rutina, con vista previa.
      if (url.endsWith('/a-rutina/')) {
        const cambios = [{ tipo: 'agrega', nombre: 'Sentadilla', series: 3, antes: null, despues: { peso: 70, reps: 6 } }]
        const rutina = cuerpo.confirmar ? { id: cuerpo.id_rutina, nombre: cuerpo.nombre, dias: cuerpo.dias, ejercicios: [] } : null
        return { cambios, rutina }
      }
      if (url === '/api/catalogo/') return { grupos: [{ id: 'g-pierna', nombre: 'Pierna' }], ejercicios: [{ id: 'e-sen', nombre: 'Sentadilla', grupo: 'g-pierna' }] }
      return null
    }),
  }
})

async function abrirApp() {
  vi.resetModules()
  const sesion = await import('./sesion.js')
  await sesion.cargarArranque()
  const rutinas = await import('./rutinas.js')
  return { estado: sesion.estado, ...rutinas }
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  servidor.conectado = true
  servidor.recibidas = []
})

describe('rutinas', () => {
  it('guardar una rutina la envía y la deja en el celular', async () => {
    const app = await abrirApp()

    await app.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [1], ejercicios: [] })

    expect(servidor.recibidas.at(-1)).toMatchObject({ metodo: 'PUT', url: '/api/rutinas/r-1/' })
    expect(app.estado.rutinas.map((r) => r.nombre)).toEqual(['Pecho'])
  })

  it('volver a guardarla la reemplaza en vez de duplicarla, y la lista queda por nombre', async () => {
    const app = await abrirApp()
    await app.guardarRutina({ id: 'r-2', nombre: 'Pierna', dias: [], ejercicios: [] })
    await app.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [], ejercicios: [] })

    await app.guardarRutina({ id: 'r-1', nombre: 'Brazo', dias: [], ejercicios: [] })

    expect(app.estado.rutinas.map((r) => r.nombre)).toEqual(['Brazo', 'Pierna'])
  })

  it('RNF-002-01: sin conexión no se guarda nada y se avisa', async () => {
    const app = await abrirApp()
    servidor.conectado = false

    await expect(app.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [], ejercicios: [] })).rejects.toMatchObject({
      sinConexion: true,
    })
    expect(app.estado.rutinas).toEqual([])
  })

  it('eliminar la quita del celular', async () => {
    const app = await abrirApp()
    await app.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [], ejercicios: [] })

    await app.eliminarRutina('r-1')

    expect(app.estado.rutinas).toEqual([])
  })

  it('duplicar agrega la copia', async () => {
    const app = await abrirApp()
    await app.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [], ejercicios: [] })

    await app.duplicarRutina('r-1')

    expect(app.estado.rutinas.map((r) => r.nombre)).toEqual(['Pecho', 'Pecho (copia)'])
  })

  it('lo guardado sigue ahí al volver a abrir la app sin señal', async () => {
    const antes = await abrirApp()
    await antes.guardarRutina({ id: 'r-1', nombre: 'Pecho', dias: [], ejercicios: [] })

    servidor.conectado = false
    const despues = await abrirApp()

    expect(despues.estado.rutinas.map((r) => r.nombre)).toEqual(['Pecho'])
  })
})

describe('catálogo', () => {
  it('crear un ejercicio lo agrega al catálogo del celular', async () => {
    const app = await abrirApp()

    const ejercicio = await app.guardarEjercicio({ nombre: 'Burpees', grupo: 'g-cardio' })

    expect(app.estado.catalogo.ejercicios).toEqual([ejercicio])
    expect(ejercicio.nombre).toBe('Burpees')
  })

  it('crear un grupo lo agrega al catálogo del celular', async () => {
    const app = await abrirApp()

    await app.guardarGrupo({ nombre: 'Cardio' })

    expect(app.estado.catalogo.grupos.map((g) => g.nombre)).toEqual(['Cardio'])
  })

  it('RF-002-18: eliminar un ejercicio también quita del celular las rutinas que quedaron vacías', async () => {
    const app = await abrirApp()
    await app.guardarRutina({ id: 'r-solo', nombre: 'Solo', dias: [], ejercicios: [] })
    await app.guardarRutina({ id: 'r-otra', nombre: 'Otra', dias: [], ejercicios: [] })
    const ejercicio = await app.guardarEjercicio({ nombre: 'Fondos', grupo: 'g-pecho' })

    await app.eliminarEjercicio(ejercicio.id)

    expect(app.estado.catalogo.ejercicios).toEqual([])
    expect(app.estado.rutinas.map((r) => r.id)).toEqual(['r-otra'])
  })
})

describe('guardar una sesión como rutina (T-008-14 · RF-008-06, 07 · RNF-008-03)', () => {
  it('la vista previa trae los cambios y no toca las rutinas del celular', async () => {
    const app = await abrirApp()

    const { cambios, rutina } = await app.sesionARutina('s-1', { modo: 'nueva', confirmar: false })

    expect(cambios.map((c) => c.nombre)).toEqual(['Sentadilla'])
    expect(rutina).toBeNull()
    expect(app.estado.rutinas).toEqual([])
    expect(servidor.recibidas.at(-1)).toMatchObject({ metodo: 'POST', url: '/api/sesiones/s-1/a-rutina/' })
  })

  it('al confirmar, la rutina y el catálogo quedan en el celular', async () => {
    const app = await abrirApp()

    await app.sesionARutina('s-1', { modo: 'nueva', id_rutina: 'r-nueva', nombre: 'Pierna B', dias: [6], confirmar: true })

    expect(app.estado.rutinas.map((r) => r.nombre)).toEqual(['Pierna B'])
    expect(app.estado.catalogo.ejercicios.map((e) => e.nombre)).toEqual(['Sentadilla'])
  })

  it('sin señal avisa y no cambia nada', async () => {
    const app = await abrirApp()
    servidor.conectado = false

    await expect(app.sesionARutina('s-1', { modo: 'nueva', confirmar: true })).rejects.toMatchObject({ sinConexion: true })
    expect(app.estado.rutinas).toEqual([])
  })
})

describe('importar una rutina de texto (T-010-06 · RF-010-05 · RNF-010-01)', () => {
  it('la envía con su id, la deja en el celular y suma los ejercicios nuevos al catálogo', async () => {
    const app = await abrirApp()

    const rutina = await app.importarRutina({
      id: 'r-texto',
      texto: 'Espalda B\nRemo Meadows 4x10',
      grupos: { 'remo meadows': 'g-espalda' },
    })

    expect(servidor.recibidas.at(-1)).toEqual({
      metodo: 'POST',
      url: '/api/rutinas/importar/',
      cuerpo: { id_rutina: 'r-texto', texto: 'Espalda B\nRemo Meadows 4x10', grupos: { 'remo meadows': 'g-espalda' }, ganas: {} },
    })
    expect(rutina.id).toBe('r-texto')
    expect(app.estado.rutinas.map((r) => r.nombre)).toEqual(['Espalda B'])
    expect(app.estado.catalogo.ejercicios.map((e) => e.nombre)).toEqual(['Remo Meadows'])
  })

  it('sin un id, crea uno', async () => {
    const app = await abrirApp()

    await app.importarRutina({ texto: 'Espalda B\nRemo 4x10', grupos: {} })

    expect(servidor.recibidas.at(-1).cuerpo.id_rutina).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('CA-010-08a: sin conexión avisa y no cambia nada', async () => {
    const app = await abrirApp()
    servidor.conectado = false

    await expect(app.importarRutina({ id: 'r-texto', texto: 'Espalda B\nRemo 4x10', grupos: {} })).rejects.toMatchObject({
      sinConexion: true,
    })
    expect(app.estado.rutinas).toEqual([])
    expect(app.estado.catalogo.ejercicios).toEqual([])
  })
})
