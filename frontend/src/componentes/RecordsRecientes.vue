<script setup>
// Récords superados en los últimos 30 días (T-009-20 · RF-009-08 · RN-009-06, 14).
// Hasta 3, el más reciente primero, con la mejora en verde. Sin récords recientes,
// la frase de RF-009-14 y el último que se logró, con su fecha (CA-009-08c).
import { computed } from 'vue'

import { fechaCortaDe, textoDeMejora, textoDeSerie } from '../reglas/tablero.js'

const props = defineProps({
  // { recientes: [...], ultimo: {...} | null }
  records: { type: Object, required: true },
})

// RF-009-15: tocar un récord abre la evolución de ese ejercicio.
const emit = defineEmits(['abrir'])

const lista = computed(() => (props.records.recientes.length ? props.records.recientes : [props.records.ultimo].filter(Boolean)))
</script>

<template>
  <div class="records-recientes">
    <p v-if="!records.recientes.length && records.ultimo" class="suave records-recientes__aviso">Sin récords nuevos en 30 días</p>
    <p v-if="!lista.length" class="suave records-recientes__aviso">Supera una de tus marcas y aquí verás tus récords.</p>

    <ul v-if="lista.length" class="records-recientes__lista">
      <li v-for="record in lista" :key="`${record.clave}-${record.fecha}`">
        <button class="record-reciente" type="button" @click="emit('abrir', { clave: record.clave, nombre: record.nombre })">
          <span class="record-reciente__texto">
            <strong>{{ record.nombre }}</strong>
            <span class="suave numeros">{{ textoDeSerie(record) }} · {{ fechaCortaDe(record.fecha) }}</span>
          </span>
          <span class="record-reciente__mejora logrado numeros">{{ textoDeMejora(record.mejora) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.records-recientes {
  display: grid;
  gap: var(--espacio-2);
}

.records-recientes__aviso {
  margin: 0;
  font-size: 14px;
}

.records-recientes__lista {
  list-style: none;
  margin: 0;
  padding: 0;
}

.record-reciente {
  width: 100%;
  border: 0;
  background: none;
  color: var(--tinta);
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espacio-3);
  min-height: var(--tamano-toque);
  padding: var(--espacio-2) 0;
  border-top: var(--grueso-linea) solid var(--linea);
}

li:first-child .record-reciente {
  border-top: 0;
}

.record-reciente__texto {
  display: grid;
  gap: 2px;
}

.record-reciente__texto .suave {
  font-size: 13px;
}

.record-reciente__mejora {
  flex: none;
  font-weight: 600;
}
</style>
