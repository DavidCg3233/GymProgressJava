<script setup>
// Gráfica de línea propia en SVG (T-004-14 · plan 004, sección 6): un punto por sesión.
import { computed, ref, useId, watch } from 'vue'

import { puntosDeLaGrafica } from '../progreso/grafica.js'

const props = defineProps({
  valores: { type: Array, required: true },
  // Texto de cada punto al tocarlo, por ejemplo "16 nov · 35 kg × 6".
  detalles: { type: Array, required: true },
  formato: { type: Function, required: true },
  // RF-003-07: una línea horizontal, como el peso objetivo, con su texto.
  referencia: { type: Number, default: null },
  textoDeReferencia: { type: String, default: '' },
  // HU-003-03: la fecha de cada valor ("2026-12-28"), para separar los puntos según los días que pasaron.
  fechas: { type: Array, default: null },
  // Lo que cuenta cada punto, para los lectores de pantalla.
  unidad: { type: String, default: 'sesiones' },
})

const AREA = { ancho: 300, alto: 160, margen: 16 }
// Arriba, en medio y abajo del área donde caen los puntos.
const REJILLA = [AREA.margen, AREA.alto / 2, AREA.alto - AREA.margen]

const grafica = computed(() => puntosDeLaGrafica(props.valores, AREA, props.referencia, props.fechas))
const linea = computed(() => grafica.value.puntos.map(({ x, y }) => `${x},${y}`).join(' '))

// T-007-27: el largo de la línea, para dibujarla de izquierda a derecha al llegar.
// Se calcula aquí y no con pathLength, que Safari no respeta en todas las formas.
const largo = computed(() =>
  grafica.value.puntos.reduce((total, punto, i, puntos) => (i === 0 ? 0 : total + Math.hypot(punto.x - puntos[i - 1].x, punto.y - puntos[i - 1].y)), 0),
)

// T-007-26: la luz bajo la línea, del blanco arriba a nada en la base (RN-009-13: las líneas de las gráficas van en blanco).
const BASE = AREA.alto - AREA.margen
const area = computed(() => {
  const puntos = grafica.value.puntos
  return puntos.length > 1 ? `${puntos[0].x},${BASE} ${linea.value} ${puntos.at(-1).x},${BASE}` : ''
})
const idDeLaLuz = `luz-${useId()}`

// Arranca mostrando el último punto: lo más reciente es lo que más interesa.
const elegido = ref(props.valores.length - 1)
watch(
  () => props.valores,
  (valores) => {
    elegido.value = valores.length - 1
  },
)
</script>

<template>
  <figure class="grafica">
    <svg :viewBox="`0 0 ${AREA.ancho} ${AREA.alto}`" role="img" :aria-label="`Gráfica con ${valores.length} ${unidad}`">
      <!-- T-007-23 · DESIGN.md, Gráficas: rejilla de 3 líneas, sin caja de fondo ni ejes. -->
      <g class="grafica__rejilla" aria-hidden="true">
        <line v-for="y in REJILLA" :key="y" :x1="0" :x2="AREA.ancho" :y1="y" :y2="y" />
      </g>
      <line
        v-if="grafica.puntos[elegido]"
        class="grafica__guia"
        aria-hidden="true"
        :x1="grafica.puntos[elegido].x"
        :x2="grafica.puntos[elegido].x"
        :y1="grafica.puntos[elegido].y"
        :y2="AREA.alto - AREA.margen"
      />
      <g v-if="grafica.referencia !== null" class="grafica__referencia">
        <line :x1="0" :x2="AREA.ancho" :y1="grafica.referencia" :y2="grafica.referencia" />
        <!-- A la izquierda: el punto más reciente siempre queda a la derecha. -->
        <text x="4" :y="grafica.referencia - 5" text-anchor="start">{{ textoDeReferencia }}</text>
      </g>
      <defs>
        <linearGradient :id="idDeLaLuz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="grafica__luz-arriba" />
          <stop offset="1" class="grafica__luz-abajo" />
        </linearGradient>
      </defs>
      <!-- La clave es la línea: si cambian los datos (otro modo, un peso nuevo), se vuelve a dibujar. -->
      <polygon v-if="area" :key="`area-${linea}`" class="grafica__area" :points="area" :fill="`url(#${idDeLaLuz})`" aria-hidden="true" />
      <polyline
        v-if="grafica.puntos.length > 1"
        :key="linea"
        class="grafica__linea"
        :points="linea"
        :style="{ strokeDasharray: largo, '--largo': largo }"
      />
      <!-- Cada punto: uno pequeño que se ve y, encima, un círculo invisible más grande que se toca. -->
      <g v-for="(punto, indice) in grafica.puntos" :key="indice">
        <circle
          class="grafica__punto"
          :class="{ 'grafica__punto--elegido': indice === elegido }"
          :cx="punto.x"
          :cy="punto.y"
          :r="indice === elegido ? 5 : 2.25"
          aria-hidden="true"
        />
        <circle
          class="grafica__toque"
          :cx="punto.x"
          :cy="punto.y"
          r="9"
          role="button"
          tabindex="0"
          :aria-label="detalles[indice]"
          @click="elegido = indice"
          @keydown.enter="elegido = indice"
        />
      </g>
    </svg>
    <figcaption class="fila fila--separada suave">
      <span>Mín. {{ formato(grafica.minimo) }}</span>
      <span>Máx. {{ formato(grafica.maximo) }}</span>
    </figcaption>
    <p v-if="elegido >= 0" class="grafica__detalle" role="status">{{ detalles[elegido] }}</p>
  </figure>
</template>

<style scoped>
.grafica {
  margin: 0;
  display: grid;
  gap: var(--espacio-2);
}

.grafica svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.grafica__rejilla line {
  stroke: var(--linea);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.grafica__guia {
  stroke: var(--tinta-suave);
  stroke-width: 1;
  stroke-dasharray: 2 3;
  vector-effect: non-scaling-stroke;
  opacity: 0.6;
}

.grafica__linea {
  fill: none;
  stroke: var(--tinta);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
  /* T-007-27 · El momento de la gráfica: la línea se dibuja de la primera sesión a la última. */
  /* RNF-009-03: la entrada entera cabe en 700 ms. */
  animation: trazar-linea 600ms var(--curva) backwards;
}

@keyframes trazar-linea {
  from {
    stroke-dashoffset: var(--largo);
  }
}

/* T-007-26: la luz plateada bajo la línea aparece mientras se dibuja. */
.grafica__area {
  pointer-events: none;
  animation: encender-area 480ms ease 200ms backwards;
}

@keyframes encender-area {
  from {
    opacity: 0;
  }
}

.grafica__luz-arriba {
  stop-color: var(--tinta);
  stop-opacity: 0.2;
}

.grafica__luz-abajo {
  stop-color: var(--tinta);
  stop-opacity: 0;
}

.grafica__referencia line {
  stroke: var(--tinta-suave);
  stroke-width: 1.25;
  stroke-dasharray: 5 4;
}

.grafica__referencia text {
  fill: var(--tinta-suave);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.grafica__punto {
  fill: var(--tinta);
  pointer-events: none;
  transition: r var(--duracion) var(--curva);
  /* Los puntos aparecen cuando la línea ya pasó por ellos. */
  animation: encender-area 240ms ease 440ms backwards;
}

/* El elegido: relleno blanco con un aro del color de la superficie, para que se despegue de la línea. */
.grafica__punto--elegido {
  stroke: var(--superficie);
  stroke-width: 2.5;
}

.grafica__toque {
  fill: transparent;
  cursor: pointer;
}

.grafica__toque:focus {
  outline: none;
}

.grafica__toque:focus-visible {
  stroke: var(--acento);
  stroke-width: 1.5;
}

.grafica__detalle {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
