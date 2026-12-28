// Doble toque al quitar algo (spec 012 · RN-012-07).
//
// Al quitar un elemento, el siguiente sube y queda bajo el dedo: un segundo toque
// sin querer se lo llevaría también. Esta guarda dice si un toque cuenta.

export const DURACION_DEL_DOBLE_TOQUE = 500

/**
 * @param {number}   [opciones.duracion] Milisegundos en que se ignoran más toques.
 * @param {Function} [opciones.ahora]    El reloj, en milisegundos.
 * @returns {Function} Se llama en cada toque; devuelve si ese toque cuenta.
 */
export function crearGuardaDeToques({ duracion = DURACION_DEL_DOBLE_TOQUE, ahora = Date.now } = {}) {
  let ultimo = null

  return function cuenta() {
    const momento = ahora()
    const pasado = ultimo === null ? Infinity : momento - ultimo
    // Un tiempo negativo es que el celular cambió de hora: no es un doble toque.
    if (pasado >= 0 && pasado < duracion) {
      return false
    }
    ultimo = momento
    return true
  }
}
