// Preguntar antes de salir de una pantalla con cambios sin guardar (spec 012 · RF-012-11).
//
// La pantalla que tiene algo que perder dice cómo saberlo con `vigilarSalida`. Toda
// salida pasa por `intentarSalir`: sin cambios sale de una vez; con cambios, espera
// la respuesta.

import { reactive } from 'vue'

export const salida = reactive({ preguntando: false })

let hayCambios = () => false
let irse = null

/** Devuelve la función que deja de vigilar; se llama al cerrar la pantalla. */
export function vigilarSalida(alPreguntar) {
  hayCambios = alPreguntar
  return () => {
    if (hayCambios === alPreguntar) {
      hayCambios = () => false
      seguirEditando()
    }
  }
}

export function intentarSalir(salir) {
  if (!hayCambios()) {
    salir()
    return
  }
  irse = salir
  salida.preguntando = true
}

export function seguirEditando() {
  irse = null
  salida.preguntando = false
}

export function descartarYSalir() {
  const salir = irse
  seguirEditando()
  salir?.()
}
