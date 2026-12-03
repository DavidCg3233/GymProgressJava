<script setup>
// Volumen de las últimas 8 semanas (T-009-18 · RF-009-06 · RN-009-02).
// Una barra por semana; la actual va en blanco y dice "en curso". Las demás, en gris.
import { computed } from 'vue'

import { alturasDeVolumen, fechaCortaDe, textoDeKilos } from '../reglas/tablero.js'

const props = defineProps({
  // [{ inicio, volumen }], de la más vieja a la actual.
  semanas: { type: Array, required: true },
})

const altos = computed(() => alturasDeVolumen(props.semanas.map((semana) => semana.volumen)))
</script>

<template>
  <ol class="volumen">
    <li
      v-for="(semana, indice) in semanas"
      :key="semana.inicio"
      class="volumen__semana"
      :class="{ 'volumen__semana--actual': indice === semanas.length - 1 }"
      :data-volumen="semana.volumen"
      :data-alto="altos[indice]"
      :style="{ '--orden': indice }"
    >
      <span class="solo-lector">
        Semana del {{ fechaCortaDe(semana.inicio) }}: {{ textoDeKilos(semana.volumen) }}{{ indice === semanas.length - 1 ? ', en curso' : '' }}
      </span>
      <span class="volumen__riel" aria-hidden="true">
        <span class="volumen__barra" :style="{ height: `${altos[indice]}%` }" />
      </span>
      <span class="volumen__fecha" aria-hidden="true">
        {{ indice === semanas.length - 1 ? 'en curso' : fechaCortaDe(semana.inicio) }}
      </span>
    </li>
  </ol>
</template>

<style scoped>
.volumen {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: var(--espacio-2);
}

.volumen__semana {
  display: grid;
  gap: var(--espacio-1);
  justify-items: center;
}

.volumen__riel {
  display: flex;
  align-items: flex-end;
  width: 100%;
  height: 6rem;
  border-bottom: var(--grueso-linea) solid var(--linea);
}

.volumen__barra {
  width: 100%;
  border-radius: 4px 4px 0 0;
  background: var(--tinta-suave);
  /* Crecen desde su base, una tras otra (RNF-009-03): 8 × 40 ms + 360 ms = 680 ms. */
  transform-origin: bottom;
  animation: crecer-volumen 360ms var(--curva) backwards;
  animation-delay: calc(var(--orden) * 40ms);
}

.volumen__semana--actual .volumen__barra {
  background: var(--tinta);
}

.volumen__fecha {
  color: var(--tinta-suave);
  font-size: 10px;
  line-height: 12px;
  white-space: nowrap;
}

.volumen__semana--actual .volumen__fecha {
  color: var(--tinta);
  font-weight: 600;
}

@keyframes crecer-volumen {
  from {
    transform: scaleY(0);
  }
}
</style>
