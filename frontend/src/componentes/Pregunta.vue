<script setup>
// Una pregunta encima de la pantalla, con dos respuestas (spec 012 · RF-012-11).
//
// Es el <dialog> del navegador: atrapa el foco y no deja tocar lo de atrás, tampoco
// la barra. La respuesta que no pierde nada va primero, y es la de la tecla Escape.
import { onMounted, ref } from 'vue'

const props = defineProps({
  titulo: { type: String, required: true },
  quedarse: { type: String, required: true },
  perder: { type: String, required: true },
})
const emit = defineEmits(['quedarse', 'perder'])

const ventana = ref(null)
onMounted(() => ventana.value.showModal())
</script>

<template>
  <dialog ref="ventana" class="pregunta" :aria-label="props.titulo" @cancel.prevent="emit('quedarse')">
    <div class="pregunta__cuerpo">
      <h2>{{ props.titulo }}</h2>
      <button class="boton boton--principal boton--ancho" type="button" @click="emit('quedarse')">{{ props.quedarse }}</button>
      <button class="boton boton--peligro boton--ancho" type="button" @click="emit('perder')">{{ props.perder }}</button>
    </div>
  </dialog>
</template>

<style scoped>
/* La rejilla va adentro: puesta en el <dialog>, Safari lo estira a toda la pantalla. */
.pregunta__cuerpo {
  display: grid;
  gap: var(--espacio-3);
}

.pregunta {
  height: fit-content;
  width: min(calc(100% - 2 * var(--espacio-4)), 360px);
  margin: auto;
  padding: var(--espacio-4);
  border: 1px solid var(--linea);
  border-radius: var(--radio-grupo);
  background: var(--superficie);
  color: var(--tinta);
}

.pregunta h2 {
  margin: 0;
  text-align: center;
  text-wrap: balance;
}

.pregunta::backdrop {
  background: var(--velo);
}
</style>
