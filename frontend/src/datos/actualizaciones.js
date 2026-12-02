// T-007-33: la app instalada se pone al día sola.
//
// La app guarda una copia de sí misma para abrir sin señal (RNF-006-05). Al publicar
// una versión nueva, esa copia seguía mostrándose: el iPhone no vuelve a cargar una
// app que solo estaba en segundo plano. Por eso:
//   1. Cada vez que vuelves a la app, se pregunta al servidor si hay versión nueva.
//   2. Cuando la hay, se recarga. Si tienes una sesión abierta, espera a que salgas
//      de la app, para no cortarte una serie a medio escribir.

/**
 * @param {object} opciones
 * @param {{ update: () => Promise<unknown> }} opciones.registro  el registro del service worker
 * @param {Document | EventTarget} opciones.documento
 * @param {() => void} opciones.recargar
 * @param {() => boolean} opciones.ocupado  true mientras hay una sesión abierta
 */
export function vigilarActualizaciones({ registro, documento, recargar, ocupado }) {
  let pendiente = false
  let recargada = false

  const recargarUnaVez = () => {
    if (recargada) return
    recargada = true
    recargar()
  }

  documento.addEventListener('visibilitychange', () => {
    if (documento.visibilityState === 'visible') {
      // Sin señal la búsqueda falla: no pasa nada, se intenta al volver otra vez.
      registro.update().catch(() => {})
    } else if (pendiente) {
      recargarUnaVez()
    }
  })

  return {
    alHaberVersionNueva() {
      if (ocupado()) {
        pendiente = true
      } else {
        recargarUnaVez()
      }
    },
  }
}
