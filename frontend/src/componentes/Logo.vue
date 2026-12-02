<script setup>
// El logo de GymProgress (T-007-29 · DESIGN.md, sección 1): el monograma GP de plata sobre
// un cuadro negro, como el ícono de la app. SVG dentro del código: nada se descarga (RNF-007-05).
//
// La gráfica va "en negativo": se recorta de las letras y, donde pasa entre ellas, se dibuja
// de plata. Así se ve entera sobre cualquier parte del monograma.
import { useId } from 'vue'

import { CENTRADO, GROSOR_LINEA, INCLINACION, LADO, LETRAS, LINEA, PUNTOS, RADIO_CUADRO, RADIO_FINAL, RADIO_NODO } from './logo.js'

defineProps({
  // Lado del cuadro, en px.
  tamano: { type: Number, default: 64 },
  // Sin etiqueta es decorativo: el nombre ya está escrito al lado.
  etiqueta: { type: String, default: '' },
})

const base = `logo-${useId()}`
const id = {
  metal: `${base}-metal`,
  brillo: `${base}-brillo`,
  letras: `${base}-letras`,
  grafica: `${base}-grafica`,
  sinGrafica: `${base}-sin-grafica`,
  fuera: `${base}-fuera`,
}
const ultimo = PUNTOS.length - 1
// La máscara cubre de sobra el monograma inclinado.
const AREA = { x: -40, y: -20, width: 200, height: 160 }
</script>

<template>
  <svg
    class="logo"
    :width="tamano"
    :height="tamano"
    :viewBox="`0 0 ${LADO} ${LADO}`"
    :role="etiqueta ? 'img' : null"
    :aria-label="etiqueta || null"
    :aria-hidden="etiqueta ? null : 'true'"
    focusable="false"
  >
    <defs>
      <!-- Plata pulida: la luz entra por arriba a la izquierda y cae en una franja oscura. -->
      <linearGradient :id="id.metal" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" class="logo__metal-1" />
        <stop offset="0.45" class="logo__metal-2" />
        <stop offset="0.56" class="logo__metal-3" />
        <stop offset="1" class="logo__metal-4" />
      </linearGradient>
      <linearGradient :id="id.brillo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" class="logo__brillo" />
        <stop offset="0.5" class="logo__brillo logo__brillo--nada" />
      </linearGradient>
      <path :id="id.letras" :transform="`skewX(-${INCLINACION})`" :d="LETRAS" />
      <g :id="id.grafica">
        <polyline :points="LINEA" fill="none" :stroke-width="GROSOR_LINEA" stroke-linejoin="round" stroke-linecap="round" />
        <circle v-for="([x, y], i) in PUNTOS" :key="i" :cx="x" :cy="y" :r="i === ultimo ? RADIO_FINAL : RADIO_NODO" />
      </g>
      <mask :id="id.sinGrafica" maskUnits="userSpaceOnUse" v-bind="AREA">
        <rect v-bind="AREA" fill="white" />
        <use :href="`#${id.grafica}`" fill="black" stroke="black" />
      </mask>
      <mask :id="id.fuera" maskUnits="userSpaceOnUse" v-bind="AREA">
        <rect v-bind="AREA" fill="white" />
        <use :href="`#${id.letras}`" fill="black" />
      </mask>
    </defs>

    <rect class="logo__cuadro" x="0.75" y="0.75" :width="LADO - 1.5" :height="LADO - 1.5" :rx="RADIO_CUADRO" />
    <rect :width="LADO" :height="LADO" :rx="RADIO_CUADRO" :fill="`url(#${id.brillo})`" />
    <g :transform="CENTRADO">
      <use :href="`#${id.letras}`" :fill="`url(#${id.metal})`" :mask="`url(#${id.sinGrafica})`" />
      <use :href="`#${id.grafica}`" :fill="`url(#${id.metal})`" :stroke="`url(#${id.metal})`" :mask="`url(#${id.fuera})`" />
    </g>
  </svg>
</template>

<style scoped>
.logo {
  display: block;
  flex: none;
  border-radius: 22.4%;
  box-shadow: var(--sombra-logo);
}

.logo__cuadro {
  fill: var(--logo-fondo);
  stroke: var(--logo-borde);
  stroke-width: 1.5;
}

.logo__metal-1 {
  stop-color: var(--metal-1);
}

.logo__metal-2 {
  stop-color: var(--metal-2);
}

.logo__metal-3 {
  stop-color: var(--metal-3);
}

.logo__metal-4 {
  stop-color: var(--metal-4);
}

/* Un velo de luz en la mitad de arriba del cuadro: la misma fuente que ilumina la app. */
.logo__brillo {
  stop-color: var(--metal-1);
  stop-opacity: 0.07;
}

.logo__brillo--nada {
  stop-opacity: 0;
}
</style>
