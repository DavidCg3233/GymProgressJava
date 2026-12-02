<script setup>
// Mapa de constancia: 12 semanas por 7 días (T-009-17 · RF-009-05 · RN-009-05).
// Un cuadrito por día; el día entrenado va en blanco y los que aún no llegan no se pintan.
import { computed } from 'vue'

import { diasDelMapa } from '../reglas/tablero.js'

const props = defineProps({
  desde: { type: String, required: true },
  hoy: { type: String, required: true },
  diasEntrenados: { type: Array, required: true },
})

const dias = computed(() => diasDelMapa(props.desde, props.hoy, props.diasEntrenados))
const entrenados = computed(() => dias.value.filter((dia) => dia.estado === 'entrenado').length)
const DIAS_DE_LA_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
</script>

<template>
  <div class="mapa-con-dias">
    <ol class="mapa__semana" aria-hidden="true">
      <li v-for="(letra, indice) in DIAS_DE_LA_SEMANA" :key="indice">{{ letra }}</li>
    </ol>
    <div
      class="mapa"
      role="img"
      :aria-label="`${entrenados} ${entrenados === 1 ? 'día entrenado' : 'días entrenados'} en las últimas 12 semanas`"
    >
      <span
        v-for="(dia, indice) in dias"
        :key="dia.fecha"
        class="mapa__dia"
        :class="`mapa__dia--${dia.estado}`"
        :data-fecha="dia.fecha"
        :data-estado="dia.estado"
        :style="{ '--columna': Math.floor(indice / 7) }"
      />
    </div>
  </div>
</template>

<style scoped>
.mapa-con-dias {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--espacio-2);
}

.mapa__semana {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-rows: repeat(7, 1fr);
  gap: 3px;
  color: var(--tinta-suave);
  font-size: 10px;
  line-height: 1;
  align-items: center;
}

/* Una columna por semana: los días bajan de lunes a domingo. */
.mapa {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  gap: 3px;
}

.mapa__dia {
  aspect-ratio: 1;
  border-radius: 3px;
  background: var(--superficie-2);
  /* Entra columna por columna, de la semana más vieja a la actual (RNF-009-03). */
  animation: aparecer-dia 280ms var(--curva) backwards;
  animation-delay: calc(var(--columna) * 25ms);
}

/* RNF-009-04: el blanco sobre la tarjeta pasa de sobra el 3:1. */
.mapa__dia--entrenado {
  background: var(--tinta);
}

/* Los días que aún no llegan dejan su lugar, sin pintarse. */
.mapa__dia--futuro {
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--superficie-2);
}

@keyframes aparecer-dia {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
}
</style>
