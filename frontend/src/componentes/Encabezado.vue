<script setup>
// Encabezado de pantalla (T-007-03 · DESIGN.md, sección 5).
// Título grande a la izquierda y, como mucho, una acción a la derecha.
// Opcional: "atrás" a la izquierda, para las pantallas dentro de una sección.
//
// T-007-20: al bajar, cuando el título grande sale de la vista, aparece arriba una
// barra fina con el mismo título, como en las apps del iPhone. Así nunca pierdes de
// vista en qué pantalla estás. Tocarla vuelve arriba.
import { onBeforeUnmount, onMounted, ref } from 'vue'

import Icono from './Icono.vue'

const props = defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: '' },
  // Texto del botón "atrás"; vacío = sin botón.
  atras: { type: String, default: '' },
})
const emit = defineEmits(['atras'])

// Alto de la barra compacta: el título grande "se va" cuando pasa por debajo de ella.
const ALTO_COMPACTO = 44

const tituloGrande = ref(null)
const compacto = ref(false)
let observador = null

onMounted(() => {
  if (!('IntersectionObserver' in window) || !tituloGrande.value) {
    return
  }
  observador = new IntersectionObserver(
    ([entrada]) => {
      compacto.value = !entrada.isIntersecting && entrada.boundingClientRect.top < ALTO_COMPACTO
    },
    { rootMargin: `-${ALTO_COMPACTO}px 0px 0px 0px` },
  )
  observador.observe(tituloGrande.value)
})

onBeforeUnmount(() => observador?.disconnect())

function volverArriba() {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' })
}
</script>

<template>
  <header class="encabezado">
    <!-- Repite el título solo para la vista: los lectores de pantalla ya tienen el h1. -->
    <div
      class="encabezado__compacto"
      :class="{ 'encabezado__compacto--visible': compacto }"
      aria-hidden="true"
      @click="volverArriba"
    >
      <span>{{ props.titulo }}</span>
    </div>

    <button v-if="atras" class="encabezado__atras boton boton--texto" type="button" @click="emit('atras')">
      <Icono nombre="izquierda" :tamano="22" />
      <span>{{ atras }}</span>
    </button>
    <div class="encabezado__fila">
      <div class="encabezado__textos">
        <h1 ref="tituloGrande">{{ props.titulo }}</h1>
        <p v-if="subtitulo" class="encabezado__subtitulo">{{ subtitulo }}</p>
      </div>
      <div class="encabezado__accion">
        <slot name="accion" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.encabezado {
  display: grid;
  gap: var(--espacio-1);
}

.encabezado__compacto {
  position: fixed;
  z-index: 20;
  top: 0;
  left: 0;
  right: 0;
  height: calc(44px + env(safe-area-inset-top));
  padding: env(safe-area-inset-top) 4rem 0;
  display: grid;
  place-items: center;
  border-bottom: var(--grueso-linea) solid var(--linea);
  background: color-mix(in srgb, var(--fondo) 82%, transparent);
  -webkit-backdrop-filter: saturate(1.6) blur(20px);
  backdrop-filter: saturate(1.6) blur(20px);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.012em;
  opacity: 0;
  pointer-events: none;
  cursor: pointer;
  transition: opacity var(--duracion) ease;
}

.encabezado__compacto span {
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translateY(4px);
  transition: transform var(--duracion) var(--curva);
}

.encabezado__compacto--visible {
  opacity: 1;
  pointer-events: auto;
}

.encabezado__compacto--visible span {
  transform: none;
}

.encabezado__atras {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: calc(-1 * var(--espacio-2));
  padding-left: var(--espacio-1);
}

.encabezado__fila {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--espacio-3);
}

.encabezado__textos {
  min-width: 0;
}

.encabezado__textos h1 {
  overflow-wrap: anywhere;
}

.encabezado__subtitulo {
  margin-top: 2px;
  font-size: 15px;
  color: var(--tinta-suave);
}

.encabezado__accion {
  flex: none;
  display: flex;
  align-items: center;
  /* Centrada con la primera línea del título grande (38 px). */
  min-height: 38px;
}
</style>
