<script setup>
// Series por grupo muscular, de mayor a menor (RF-004-06 · RF-009-07 · RN-004-09).
// La usan Progreso y el tablero del Inicio (T-009-19). El orden lo trae el servidor.
import { computed } from 'vue'

const props = defineProps({
  // [{ nombre, series }]
  grupos: { type: Array, required: true },
})

const mayor = computed(() => Math.max(1, ...props.grupos.map((grupo) => grupo.series)))
</script>

<template>
  <ul class="grupos">
    <li v-for="(grupo, indice) in grupos" :key="grupo.nombre" class="grupos__grupo" :style="{ '--orden': indice }">
      <span>{{ grupo.nombre }}</span>
      <span class="grupos__barra"><span :style="{ width: `${(grupo.series / mayor) * 100}%` }" /></span>
      <strong>{{ grupo.series }}</strong>
    </li>
  </ul>
</template>

<style scoped>
.grupos {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--espacio-2);
}

.grupos__grupo {
  display: grid;
  grid-template-columns: 6.5rem 1fr 2rem;
  align-items: center;
  gap: var(--espacio-2);
}

.grupos__grupo strong {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* Barras finas y en tinta suave: el número de la derecha es lo que se lee. */
.grupos__barra {
  height: 6px;
  border-radius: 3px;
  background: var(--superficie-2);
  overflow: hidden;
}

.grupos__barra span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--tinta-suave);
  /* T-007-27: crecen desde la izquierda, una tras otra. */
  transform-origin: left;
  animation: crecer-grupo 360ms var(--curva) backwards;
  /* RNF-009-03: escalonadas, pero toda la entrada cabe en 600 ms. */
  animation-delay: calc(min(var(--orden), 6) * 40ms);
}

@keyframes crecer-grupo {
  from {
    transform: scaleX(0);
  }
}
</style>
