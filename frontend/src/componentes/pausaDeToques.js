// Al quitar algo de una lista, un segundo toque sin querer no debe tocar nada más
// (spec 012 · RF-012-05, RF-012-10, RN-012-07).
//
// No basta con ignorar otro "Quitar": la lista se corre, o la empuja un aviso que
// aparece arriba, y bajo el dedo queda otro control, como el "−" del peso.

import { onUnmounted, ref } from 'vue'

import { crearGuardaDeToques, DURACION_DEL_DOBLE_TOQUE } from '../reglas/toques.js'

/**
 * `cuentaElToque()` dice si ese toque en "Quitar" cuenta. `enPausa` va en la lista
 * como la clase `sin-toques`: mientras dura, ninguno de sus controles responde.
 */
export function usarPausaDeToques() {
  const enPausa = ref(false)
  const cuenta = crearGuardaDeToques()
  let temporizador = null

  function cuentaElToque() {
    if (!cuenta()) {
      return false
    }
    enPausa.value = true
    clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      enPausa.value = false
    }, DURACION_DEL_DOBLE_TOQUE)
    return true
  }

  onUnmounted(() => clearTimeout(temporizador))
  return { enPausa, cuentaElToque }
}
