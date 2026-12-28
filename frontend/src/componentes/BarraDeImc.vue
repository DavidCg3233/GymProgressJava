<script setup>
// La barra del IMC: 6 tramos de la OMS, de 15 a 45 (T-009-22 · RF-009-11, 12 · RN-009-08, 09, 10).
// La usan el tablero del Inicio y Peso corporal.
//
// El color nunca es la única señal (RNF-009-04): los tramos van en tonos de la
// paleta y se leen por sus cortes blancos numerados y sus nombres; el tramo actual
// lleva borde blanco y su categoría va escrita arriba, junto al valor.
import { computed } from 'vue'

import { posicionEnLaBarra, textoDeImc, tramosDelImc } from '../reglas/tablero.js'

const props = defineProps({
  imc: { type: Object, required: true }, // { valor, categoria }
  anterior: { type: Object, default: null }, // el de hace 30 días, o null
})

const tramos = tramosDelImc()
// Nombres cortos dentro de la barra; el completo va en la etiqueta y arriba.
const CORTOS = { 'Bajo peso': 'Bajo', Normal: 'Normal', Sobrepeso: 'Sobrep.', 'Obesidad I': 'Ob. I', 'Obesidad II': 'Ob. II', 'Obesidad III': 'Ob. III' }
const posicion = computed(() => posicionEnLaBarra(props.imc.valor))
const posicionAnterior = computed(() => (props.anterior ? posicionEnLaBarra(props.anterior.valor) : null))

const etiqueta = computed(() => {
  const hoy = `IMC ${textoDeImc(props.imc.valor)}, ${props.imc.categoria}.`
  return props.anterior ? `${hoy} Hace 30 días: ${textoDeImc(props.anterior.valor)}, ${props.anterior.categoria}.` : hoy
})
const textoDelCorte = (valor) => textoDeImc(valor).replace(/,0$/, '')
</script>

<template>
  <div class="barra-imc" role="img" :aria-label="etiqueta">
    <p class="barra-imc__valor" aria-hidden="true">
      <strong class="numeros">{{ textoDeImc(imc.valor) }}</strong>
      <span>{{ imc.categoria }}</span>
      <span v-if="anterior" class="suave barra-imc__antes">hace 30 días: {{ textoDeImc(anterior.valor) }}</span>
    </p>

    <!-- RN-009-08: el tramo es el de la categoría, que el servidor decide con el IMC sin redondear. -->
    <div class="barra-imc__riel" aria-hidden="true">
      <span
        v-for="tramo in tramos"
        :key="tramo.nombre"
        class="barra-imc__tramo"
        :class="[`barra-imc__tramo--${tramos.indexOf(tramo)}`, { 'barra-imc__tramo--actual': tramo.nombre === imc.categoria }]"
        :data-tramo="tramo.nombre"
        :style="{ left: `${tramo.inicio}%`, width: `${tramo.ancho}%` }"
      >
        {{ CORTOS[tramo.nombre] }}
      </span>
      <!-- RF-009-12: el de hace 30 días, más tenue y detrás del actual. -->
      <span
        v-if="posicionAnterior !== null"
        class="barra-imc__marcador barra-imc__marcador--anterior"
        :style="{ left: `${posicionAnterior}%` }"
      />
      <span
        class="barra-imc__marcador barra-imc__marcador--actual"
        :data-posicion="posicion"
        :style="{ left: `${posicion}%` }"
      />
    </div>

    <div class="barra-imc__cortes" aria-hidden="true">
      <span
        v-for="tramo in tramos.slice(1)"
        :key="tramo.desde"
        class="barra-imc__corte numeros"
        :style="{ left: `${tramo.inicio}%` }"
      >{{ textoDelCorte(tramo.desde) }}</span>
    </div>
  </div>
</template>

<style scoped>
.barra-imc {
  display: grid;
  gap: var(--espacio-2);
}

.barra-imc__valor {
  margin: 0;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 var(--espacio-2);
}

.barra-imc__valor strong {
  font-family: var(--fuente-marca);
  font-size: 22px;
  line-height: 26px;
}

.barra-imc__antes {
  font-size: 13px;
}

.barra-imc__riel {
  position: relative;
  height: 28px;
  border-radius: 6px;
  overflow: hidden;
}

/* Tonos de la paleta (RN-009-13): el rango sano en Charcoal, los extremos en Sable. */
.barra-imc__tramo {
  position: absolute;
  top: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  /* Los cortes: una línea blanca a la izquierda de cada tramo, menos el primero. */
  border-left: 2px solid var(--tinta);
  color: var(--tinta);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
}

.barra-imc__tramo--0 {
  border-left: 0;
  background: var(--superficie-2);
}

.barra-imc__tramo--1 {
  background: var(--elegido);
}

.barra-imc__tramo--2 {
  background: var(--superficie-2);
}

.barra-imc__tramo--3,
.barra-imc__tramo--4,
.barra-imc__tramo--5 {
  background: var(--tinte);
}

/* El tramo donde estás: borde blanco por dentro. */
.barra-imc__tramo--actual {
  box-shadow: inset 0 0 0 2px var(--tinta);
}

/* El marcador: una aguja blanca con un aro oscuro, centrada en el valor. */
.barra-imc__marcador {
  position: absolute;
  top: 2px;
  bottom: 2px;
  width: 6px;
  margin-left: -3px;
  border-radius: 3px;
  background: var(--tinta);
  box-shadow: 0 0 0 2px var(--fondo);
}

/* En los bordes la aguja no se sale de la barra. */
.barra-imc__marcador[data-posicion='0'] {
  margin-left: 0;
}

.barra-imc__marcador[data-posicion='100'] {
  margin-left: -6px;
}

/* El de hace 30 días: más corto, más delgado y gris, para no confundirse con el actual ni con un corte. */
.barra-imc__marcador--anterior {
  top: 7px;
  bottom: 7px;
  width: 4px;
  margin-left: -2px;
  background: var(--tinta-suave);
  box-shadow: none;
}

.barra-imc__cortes {
  position: relative;
  height: 14px;
}

.barra-imc__corte {
  position: absolute;
  transform: translateX(-50%);
  color: var(--tinta-suave);
  font-size: 11px;
  line-height: 14px;
}
</style>
