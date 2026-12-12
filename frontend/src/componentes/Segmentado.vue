<script setup>
// Elegir una opción entre pocas (spec 011: "Se mide en" y "Gana").
// Tiene el aspecto de los demás controles segmentados de la app (T-007-26).
defineProps({
  opciones: { type: Array, required: true }, // [{ valor, texto }]
  etiqueta: { type: String, required: true },
  deshabilitado: { type: Boolean, default: false },
})
const elegido = defineModel({ type: String, default: '' })
</script>

<template>
  <div class="segmentado" role="group" :aria-label="etiqueta" :style="{ '--opciones': opciones.length }">
    <button
      v-for="opcion in opciones"
      :key="opcion.valor"
      class="segmentado__opcion"
      :class="{ 'segmentado__opcion--activa': elegido === opcion.valor }"
      type="button"
      :aria-pressed="elegido === opcion.valor"
      :disabled="deshabilitado"
      @click="elegido = opcion.valor"
    >
      {{ opcion.texto }}
    </button>
  </div>
</template>

<style scoped>
.segmentado {
  display: grid;
  grid-template-columns: repeat(var(--opciones), minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border-radius: var(--radio);
  background: var(--superficie-2);
}

.segmentado__opcion {
  min-height: var(--tamano-toque);
  padding: 0 var(--espacio-2);
  border: 0;
  border-radius: calc(var(--radio) - 3px);
  background: transparent;
  color: var(--tinta);
  font-weight: 500;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: transform var(--duracion-toque) var(--curva);
}

.segmentado__opcion:active:not(:disabled) {
  transform: scale(0.97);
}

.segmentado__opcion--activa {
  background: var(--elegido);
  box-shadow: var(--sombra-elegida);
  font-weight: 600;
}

.segmentado__opcion:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (prefers-reduced-motion: reduce) {
  .segmentado__opcion {
    transition: none;
  }
}
</style>
