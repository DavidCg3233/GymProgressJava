<script setup>
// Fuerza estimada (1RM) del ejercicio elegido (T-009-21 · RF-009-09 · RN-009-07).
// Un punto por sesión de las últimas 12 semanas. La elección se recuerda en el
// celular (estado/tablero.js) y se vuelve a pedir al servidor.
import { computed } from 'vue'

import { elegirEjercicio } from '../estado/tablero.js'
import { fechaCortaDe, textoDeKilos } from '../reglas/tablero.js'
import GraficaDeLinea from './GraficaDeLinea.vue'

const props = defineProps({
  // { clave, nombre, opciones: [{ clave, nombre }], puntos: [{ fecha, valor }] } o null
  fuerza: { type: Object, default: null },
})

const valores = computed(() => props.fuerza?.puntos.map((punto) => punto.valor) ?? [])
const detalles = computed(() => props.fuerza?.puntos.map((punto) => `${fechaCortaDe(punto.fecha)} · ${textoDeKilos(punto.valor)}`) ?? [])
</script>

<template>
  <div class="fuerza">
    <!-- CA-009-09d: RF-009-14, qué hacer para llenarla. -->
    <p v-if="!fuerza" class="suave fuerza__aviso">Registra una serie con peso para ver tu fuerza estimada.</p>

    <template v-else>
      <label class="campo">
        <span>Ejercicio</span>
        <select :value="fuerza.clave" @change="elegirEjercicio($event.target.value)">
          <option v-for="opcion in fuerza.opciones" :key="opcion.clave" :value="opcion.clave">{{ opcion.nombre }}</option>
        </select>
      </label>
      <GraficaDeLinea :key="fuerza.clave" :valores="valores" :detalles="detalles" :formato="textoDeKilos" unidad="sesiones" />
    </template>
  </div>
</template>

<style scoped>
.fuerza {
  display: grid;
  gap: var(--espacio-3);
}

.fuerza__aviso {
  margin: 0;
  font-size: 14px;
}
</style>
