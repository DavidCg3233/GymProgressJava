<script setup>
// La racha y las cifras de la semana (T-009-16 · RF-009-03, 04 · RN-009-02, 03, 04, 14).
//
// Cuatro cifras en una tarjeta. Cada una es un botón: al tocarla dice cómo se
// calcula (RNF-009-05), una a la vez. Al entrar cuentan hasta su valor y el
// anillo se llena (RNF-009-03); con "Reducir movimiento" aparecen ya puestas.
import { computed, onMounted, ref } from 'vue'

import { EXPLICACIONES } from '../progreso/explicaciones.js'
import { usarConteo } from '../progreso/usarConteo.js'
import { textoDeCambio, textoDeKilos } from '../reglas/tablero.js'

const props = defineProps({
  racha: { type: Number, required: true },
  // { sesiones, meta, volumen, cambio_volumen, series }
  semana: { type: Object, required: true },
})

const racha = usarConteo(() => props.racha)
const sesiones = usarConteo(() => props.semana.sesiones)
const volumen = usarConteo(() => props.semana.volumen)
const series = usarConteo(() => props.semana.series)

const cambio = computed(() => props.semana.cambio_volumen)

// El anillo: qué parte de la meta va cumplida (de 0 a 1). Sin meta no hay anillo.
const lleno = computed(() => (props.semana.meta ? Math.min(props.semana.sesiones / props.semana.meta, 1) : null))
const RADIO = 19
const VUELTA = 2 * Math.PI * RADIO
// Arranca vacío y se llena en el cuadro siguiente: así la transición tiene de dónde partir.
const montado = ref(false)
onMounted(() => requestAnimationFrame(() => (montado.value = true)))
const desplazamiento = computed(() => VUELTA * (1 - (montado.value ? lleno.value : 0)))

const abierta = ref(null)
const alternar = (cual) => (abierta.value = abierta.value === cual ? null : cual)
</script>

<template>
  <div class="tarjeta cifras">
    <div class="cifras__rejilla">
      <button
        class="cifra"
        type="button"
        :aria-expanded="abierta === 'racha'"
        aria-controls="explicacion-de-la-cifra"
        @click="alternar('racha')"
      >
        <span class="cifra__nombre">Racha</span>
        <span v-if="props.racha > 0" class="cifra__valor numeros">{{ racha }} {{ props.racha === 1 ? 'semana' : 'semanas' }}</span>
        <span v-else class="cifra__invitacion">Empieza tu racha esta semana</span>
      </button>

      <button
        class="cifra"
        type="button"
        :aria-expanded="abierta === 'sesiones'"
        aria-controls="explicacion-de-la-cifra"
        @click="alternar('sesiones')"
      >
        <span class="cifra__nombre">Sesiones</span>
        <span class="cifra__con-anillo">
          <span class="cifra__valor numeros">
            {{ sesiones }}<template v-if="props.semana.meta"> de {{ props.semana.meta }}</template>
          </span>
          <svg
            v-if="lleno !== null"
            class="anillo"
            :class="{ 'anillo--cumplido': lleno === 1 }"
            :data-lleno="lleno"
            viewBox="0 0 44 44"
            width="36"
            height="36"
            aria-hidden="true"
          >
            <circle class="anillo__pista" cx="22" cy="22" :r="RADIO" />
            <circle
              class="anillo__avance"
              cx="22"
              cy="22"
              :r="RADIO"
              transform="rotate(-90 22 22)"
              :stroke-dasharray="VUELTA"
              :style="{ strokeDashoffset: desplazamiento }"
            />
          </svg>
        </span>
      </button>

      <button
        class="cifra"
        type="button"
        :aria-expanded="abierta === 'volumen'"
        aria-controls="explicacion-de-la-cifra"
        @click="alternar('volumen')"
      >
        <span class="cifra__nombre">Volumen</span>
        <span class="cifra__valor numeros">{{ textoDeKilos(volumen ?? 0) }}</span>
        <!-- RN-009-14: si sube es un logro (verde); si baja, gris, nunca rojo. Sin semana pasada, nada. -->
        <span v-if="cambio !== null" class="cifra__cambio numeros" :class="cambio > 0 ? 'logrado' : 'suave'">
          {{ textoDeCambio(cambio) }}
        </span>
      </button>

      <button
        class="cifra"
        type="button"
        :aria-expanded="abierta === 'series'"
        aria-controls="explicacion-de-la-cifra"
        @click="alternar('series')"
      >
        <span class="cifra__nombre">Series</span>
        <span class="cifra__valor numeros">{{ series }}</span>
      </button>
    </div>

    <p v-if="abierta" id="explicacion-de-la-cifra" class="cifras__explicacion suave" aria-live="polite">
      {{
        {
          racha: EXPLICACIONES.racha,
          sesiones: EXPLICACIONES.sesionesDeLaSemana,
          volumen: EXPLICACIONES.volumenDeLaSemana,
          series: EXPLICACIONES.seriesDeLaSemana,
        }[abierta]
      }}
    </p>
  </div>
</template>

<style scoped>
.cifras__rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--espacio-2);
}

/* Cada cifra se toca entera (RNF-009-06): una caja de 76 px de alto. */
.cifra {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--espacio-1);
  min-height: 76px;
  padding: var(--espacio-3);
  border: 0;
  border-radius: var(--radio);
  background: var(--superficie-2);
  color: var(--tinta);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform var(--duracion-toque) var(--curva);
}

.cifra:active {
  transform: scale(0.97);
  transition-duration: 0ms;
}

/* La cifra que se está explicando lleva un borde blanco por dentro. El fondo no cambia:
 * sobre Charcoal ni el gris ni el verde llegan a 4,5:1 (DESIGN.md, sección 2). */
.cifra[aria-expanded='true'] {
  box-shadow: inset 0 0 0 1.5px var(--acento);
}

.cifra__nombre {
  color: var(--tinta-suave);
  font-size: 13px;
  line-height: 16px;
  font-weight: 500;
}

.cifra__valor {
  font-family: var(--fuente-marca);
  font-size: 22px;
  line-height: 26px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.cifra__invitacion {
  font-size: 15px;
  line-height: 19px;
  font-weight: 600;
}

.cifra__cambio {
  font-size: 13px;
  line-height: 16px;
  font-weight: 600;
}

.cifra__con-anillo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espacio-2);
  width: 100%;
}

/* El anillo (36 px) no estira la fila: así "5 de 4" queda a la altura de las otras cifras. */
.anillo {
  flex: none;
  margin-block: -5px;
}

.anillo circle {
  fill: none;
  stroke-width: 5;
}

.anillo__pista {
  stroke: var(--linea);
}

.anillo__avance {
  stroke: var(--tinta);
  stroke-linecap: round;
  transition:
    stroke-dashoffset 600ms var(--curva),
    stroke var(--duracion) var(--curva);
}

/* RN-009-14: la semana que cumple la meta es un logro. */
.anillo--cumplido .anillo__avance {
  stroke: var(--logro);
}

.cifras__explicacion {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
}
</style>
