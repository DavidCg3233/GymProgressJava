// Una cifra que cuenta hasta su valor al entrar (T-009-16 · RNF-009-03 · plan 009, sección 4.5).
//
// Cuenta con requestAnimationFrame y salida fuerte: arranca rápido y frena al
// llegar, como la curva --curva de las fichas. Con "Reducir movimiento" el
// valor aparece de una vez. Siempre muestra enteros; el formato lo pone quien la usa.

import { onScopeDispose, ref, watch } from 'vue'

export const DURACION_DEL_CONTEO = 600

/** Salida fuerte (cuártica): a un cuarto del tiempo ya recorrió más de la mitad. */
const salida = (t) => 1 - (1 - t) ** 4

const pideReducir = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * @param {() => number | null} fuente el valor al que hay que llegar (null: todavía no hay).
 * @returns {import('vue').Ref<number | null>} la cifra que se muestra en cada cuadro.
 */
export function usarConteo(fuente) {
  const cifra = ref(null)
  let cuadro = null

  function parar() {
    if (cuadro !== null) globalThis.cancelAnimationFrame(cuadro)
    cuadro = null
  }

  watch(
    fuente,
    (destino) => {
      parar()
      if (destino === null || destino === undefined) {
        cifra.value = null
        return
      }
      const desde = cifra.value ?? 0
      if (pideReducir() || desde === destino) {
        cifra.value = destino
        return
      }
      const inicio = performance.now()
      const paso = () => {
        const avance = Math.min((performance.now() - inicio) / DURACION_DEL_CONTEO, 1)
        cifra.value = avance === 1 ? destino : Math.round(desde + (destino - desde) * salida(avance))
        cuadro = avance === 1 ? null : globalThis.requestAnimationFrame(paso)
      }
      cifra.value = desde
      cuadro = globalThis.requestAnimationFrame(paso)
    },
    { immediate: true },
  )

  onScopeDispose(parar)
  return cifra
}
