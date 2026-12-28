// Almacenamiento en el celular, con IndexedDB (T-006-30 · RNF-006-06).
//
// Un almacén de clave y valor: suficiente para guardar la sesión en curso,
// "la última vez" y la cola de pendientes. Lo guardado sobrevive a cerrar la
// app, a apagar la pantalla y a quedarse sin señal.
//
// El plan proponía la librería Dexie. Para tres claves no hace falta: estas
// 40 líneas evitan una dependencia más que auditar (RNF-SEG-07).

const NOMBRE_DE_LA_BASE = 'gymprogress'
const VERSION = 1
const TABLA = 'datos'

export function crearAlmacen() {
  let conexion = null

  function abrir() {
    conexion ??= new Promise((resolver, rechazar) => {
      const peticion = globalThis.indexedDB.open(NOMBRE_DE_LA_BASE, VERSION)
      peticion.onupgradeneeded = () => peticion.result.createObjectStore(TABLA)
      peticion.onsuccess = () => resolver(peticion.result)
      peticion.onerror = () => rechazar(peticion.error)
    })
    return conexion
  }

  /** Corre una operación en una transacción y espera a que quede escrita de verdad. */
  async function operar(modo, accion) {
    const base = await abrir()
    return new Promise((resolver, rechazar) => {
      const transaccion = base.transaction(TABLA, modo)
      const peticion = accion(transaccion.objectStore(TABLA))
      transaccion.oncomplete = () => resolver(peticion.result)
      transaccion.onerror = () => rechazar(transaccion.error)
      transaccion.onabort = () => rechazar(transaccion.error)
    })
  }

  /** Guarda varias claves en una sola escritura: quedan todas o ninguna, aunque la app se cierre. */
  async function guardarJuntos(valores) {
    // Copia en datos simples: los objetos reactivos de Vue no se pueden guardar tal cual,
    // y así un cambio posterior al objeto no altera lo guardado.
    const copias = Object.entries(JSON.parse(JSON.stringify(valores)))
    await operar('readwrite', (tabla) => copias.map(([clave, copia]) => tabla.put(copia, clave)).at(-1))
  }

  return {
    async leer(clave) {
      return (await operar('readonly', (tabla) => tabla.get(clave))) ?? null
    },

    guardar(clave, valor) {
      return guardarJuntos({ [clave]: valor })
    },

    guardarJuntos,

    async borrarTodo() {
      await operar('readwrite', (tabla) => tabla.clear())
    },
  }
}
