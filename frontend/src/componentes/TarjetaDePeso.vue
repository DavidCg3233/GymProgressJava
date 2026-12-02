<script setup>
// El peso en el Inicio (T-009-22 · RF-009-10, 11, 12 · RN-009-11).
// El peso actual, su cambio frente al registro anterior y la barra del IMC.
import { textoDeCambioDePeso, textoDePeso } from '../reglas/tablero.js'
import BarraDeImc from './BarraDeImc.vue'

defineProps({
  // { actual, cambio, estatura, imc, imc_anterior } o null si no hay registros
  peso: { type: Object, default: null },
})
</script>

<template>
  <div class="tarjeta-de-peso">
    <p v-if="!peso" class="suave tarjeta-de-peso__aviso">Registra tu peso en Peso corporal y aquí verás su cambio y tu IMC.</p>

    <template v-else>
      <p class="tarjeta-de-peso__peso">
        <strong class="numeros">{{ textoDePeso(peso.actual) }}</strong>
        <span v-if="peso.cambio" class="suave numeros">{{ textoDeCambioDePeso(peso.cambio) }}</span>
      </p>

      <template v-if="peso.imc">
        <BarraDeImc :imc="peso.imc" :anterior="peso.imc_anterior" />
        <!-- RN-003-09 -->
        <p class="suave tarjeta-de-peso__aclaracion">El IMC es orientativo: no distingue músculo de grasa.</p>
      </template>
      <!-- CA-009-11d: sin estatura no hay IMC. -->
      <p v-else-if="!peso.estatura" class="suave tarjeta-de-peso__aviso">Agrega tu estatura en Peso corporal para ver tu IMC.</p>
    </template>
  </div>
</template>

<style scoped>
.tarjeta-de-peso {
  display: grid;
  gap: var(--espacio-3);
}

.tarjeta-de-peso__peso {
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: var(--espacio-2);
}

.tarjeta-de-peso__peso strong {
  font-family: var(--fuente-marca);
  font-size: 28px;
  line-height: 32px;
}

.tarjeta-de-peso__aviso,
.tarjeta-de-peso__aclaracion {
  margin: 0;
  font-size: 13px;
}
</style>
