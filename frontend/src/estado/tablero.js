// El tablero del inicio en el celular (spec 009 · plan 009, sección 4.2).
//
// Lo calcula el servidor (GET /api/progreso/tablero/). Se pide aparte del
// arranque, así "Hoy toca" no lo espera (RNF-009-01), y se guarda con la
// hora en que llegó: sin señal se ve lo último, con esa hora (RNF-009-02).

import { reactive } from 'vue'

import { crearAlmacen } from '../datos/almacen.js'
import { pedir } from '../datos/api.js'

const CLAVE_DEL_TABLERO = 'tablero'
const CLAVE_DEL_EJERCICIO = 'ejercicio_de_fuerza'

export const tablero = reactive({
  cargando: true,
  datos: null, // la última respuesta del servidor
  actualizado: null, // cuándo llegó, en ISO
  sinConexion: false,
  error: '',
})

const almacen = crearAlmacen()

/** Primero lo guardado; después el servidor, con el ejercicio que eligió el usuario (CA-009-09c). */
export async function cargarTablero() {
  tablero.cargando = true
  try {
    const guardado = await almacen.leer(CLAVE_DEL_TABLERO)
    if (guardado) {
      tablero.datos = guardado.datos
      tablero.actualizado = guardado.actualizado
    }
    await traer(await almacen.leer(CLAVE_DEL_EJERCICIO))
  } finally {
    tablero.cargando = false
  }
}

/**
 * RF-012-06: lo vuelve a pedir cuando el servidor acepta el cierre de una sesión.
 * El Inicio se abre antes de que ese cierre llegue, así que la primera respuesta
 * puede no contarla. Lo que ya se ve se queda mientras tanto, sin silueta.
 */
export async function refrescarTablero() {
  await traer(await almacen.leer(CLAVE_DEL_EJERCICIO))
}

/** RF-009-09: cambia el ejercicio de la fuerza estimada y lo recuerda en el celular. */
export async function elegirEjercicio(clave) {
  await almacen.guardar(CLAVE_DEL_EJERCICIO, clave)
  await traer(clave)
}

/** Al salir de la cuenta. El almacén lo vacía `olvidarDatosLocales` (sesion.js). */
export function olvidarTablero() {
  // Una respuesta que venga en camino ya no es de esta cuenta.
  ultimaAplicada = ultimaPedida
  Object.assign(tablero, { datos: null, actualizado: null, sinConexion: false, error: '' })
}

// RN-012-08: las respuestas pueden llegar en otro orden; una vieja no pisa a una nueva.
let ultimaPedida = 0
let ultimaAplicada = 0

async function traer(ejercicio) {
  const esta = ++ultimaPedida
  const url = '/api/progreso/tablero/' + (ejercicio ? `?fuerza=${encodeURIComponent(ejercicio)}` : '')
  let datos
  try {
    datos = await pedir('GET', url)
  } catch (fallo) {
    if (esta <= ultimaAplicada) return
    // Un servidor que no responde (5xx, también el del proxy) es como no tener señal.
    if (fallo.sinConexion || fallo.estado >= 500) {
      tablero.sinConexion = true
    } else {
      tablero.error = fallo.mensaje
    }
    return
  }
  if (esta <= ultimaAplicada) return
  ultimaAplicada = esta
  Object.assign(tablero, { datos, actualizado: new Date().toISOString(), sinConexion: false, error: '' })
  await almacen.guardar(CLAVE_DEL_TABLERO, { datos: tablero.datos, actualizado: tablero.actualizado })
}
