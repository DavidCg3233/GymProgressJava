<script setup>
// Una serie: peso, repeticiones y el botón para confirmarla.
// Confirmar sin cambios es 1 toque; cambiando un valor, 2 (RNF-006-01, RNF-006-02).
// Spec 011 (RF-011-05): por tiempo, el tiempo con −5 s / +5 s (o escrito, "13,8" o
// "1:30") en lugar de reps, y la distancia si la tiene o si gana menos tiempo.
import { computed, ref, watch } from 'vue'

import { confirmarSerie } from '../estado/sesion.js'
import { textoDeMedida } from '../reglas/series.js'
import Icono from './Icono.vue'
import PasoNumerico from './PasoNumerico.vue'

const props = defineProps({
  ejercicio: { type: Object, required: true },
  serie: { type: Object, required: true },
})
// Quitar lo maneja la tarjeta del ejercicio, que ofrece "Deshacer" (RF-008-09).
const emit = defineEmits(['quitar'])

// Lo que se ve en pantalla mientras se edita. Solo pasa a la serie al confirmar.
const peso = ref(props.serie.peso)
const reps = ref(props.serie.reps)
const tiempo = ref(props.serie.tiempo ?? null)
const distancia = ref(props.serie.distancia ?? null)
const error = ref('')

const porTiempo = computed(() => props.ejercicio.control === 'tiempo')
const conDistancia = computed(() => props.ejercicio.gana === 'menos' || props.serie.distancia !== null && props.serie.distancia !== undefined)

watch(
  () => [props.serie.peso, props.serie.reps, props.serie.tiempo, props.serie.distancia],
  ([nuevoPeso, nuevasReps, nuevoTiempo, nuevaDistancia]) => {
    peso.value = nuevoPeso
    reps.value = nuevasReps
    tiempo.value = nuevoTiempo ?? null
    distancia.value = nuevaDistancia ?? null
  },
)

const aNumero = (valor) => Number(String(valor ?? '').replace(',', '.'))
const mismo = (escrito, guardado) => (escrito === null || escrito === '' ? guardado === null || guardado === undefined : aNumero(escrito) === guardado)

// RF-006-06: una serie confirmada cuyos valores se tocaron vuelve a verse como pendiente.
const cambiada = computed(() => {
  if (aNumero(peso.value) !== props.serie.peso) {
    return true
  }
  if (porTiempo.value) {
    return !mismo(tiempo.value, props.serie.tiempo) || !mismo(distancia.value, props.serie.distancia)
  }
  return aNumero(reps.value) !== props.serie.reps
})
const hecha = computed(() => props.serie.confirmada && !cambiada.value)

const ORIGENES = {
  record: 'tu récord',
  'ultima-vez': 'última vez',
  'serie-anterior': 'igual a la anterior',
  rutina: 'de la rutina',
}

// RF-008-03: de dónde sale el valor y, si existe, lo que hice la última vez en esta serie.
const origen = computed(() => {
  if (props.serie.confirmada) {
    return ''
  }
  const de = ORIGENES[props.serie.origen] ?? ''
  const pista = props.serie.pista
  const ultimaVez = pista && props.serie.origen !== 'ultima-vez' ? `última vez: ${textoDeMedida(pista)}` : ''
  return [de, ultimaVez].filter(Boolean).join(' · ')
})

function confirmar() {
  error.value = ''
  try {
    confirmarSerie(props.ejercicio, props.serie, {
      peso: peso.value,
      reps: reps.value,
      tiempo: tiempo.value,
      distancia: distancia.value,
    })
  } catch (fallo) {
    // RF-006-24: se conserva lo escrito y se muestra el rango permitido.
    error.value = fallo.mensaje
  }
}
</script>

<template>
  <div class="serie" :class="{ 'serie--hecha': hecha }">
    <!-- T-007-10: tres columnas; el número de la serie va dentro del círculo de confirmar. -->
    <div class="serie__fila">
      <PasoNumerico v-model="peso" etiqueta="kg" :paso="0.5" :minimo="0" :maximo="500" decimales />
      <PasoNumerico
        v-if="porTiempo"
        v-model="tiempo"
        etiqueta="s"
        nombre="segundos"
        :paso="5"
        :minimo="1"
        :maximo="3600"
        decimales
      />
      <PasoNumerico v-else v-model="reps" etiqueta="reps" :paso="1" :minimo="1" :maximo="100" />

      <button
        class="serie__confirmar"
        type="button"
        :aria-label="hecha ? `Serie ${props.serie.numero} confirmada` : `Confirmar serie ${props.serie.numero}`"
        :aria-pressed="hecha"
        @click="confirmar"
      >
        <!-- Pendiente: el número de la serie. Hecha: la palomita (RF-007-06, sin depender del color). -->
        <Icono v-if="hecha" nombre="palomita" :tamano="22" :grosor="2.5" />
        <span v-else class="numeros">{{ props.serie.numero }}</span>
      </button>
    </div>

    <div v-if="porTiempo && conDistancia" class="serie__fila">
      <PasoNumerico v-model="distancia" etiqueta="m" nombre="metros" :paso="50" :minimo="50" :maximo="50000" />
    </div>

    <!-- RNF-008-05: "Quitar" a la izquierda, lejos de "Confirmar" (arriba a la derecha). -->
    <div class="serie__pie">
      <button
        class="boton boton--texto serie__quitar"
        type="button"
        :aria-label="`Quitar serie ${props.serie.numero}`"
        @click="emit('quitar', props.serie)"
      >
        Quitar
      </button>
      <span class="suave serie__origen">{{ hecha ? 'Confirmada' : props.serie.confirmada ? 'Cambiada: confirma de nuevo' : origen }}</span>
    </div>

    <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.serie {
  display: grid;
  gap: 2px;
  padding: var(--espacio-1);
  border-radius: var(--radio);
  transition: background-color var(--duracion) ease;
}

.serie--hecha {
  background: var(--logro-tinte);
}

.serie__fila {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) var(--tamano-toque);
  gap: var(--espacio-2);
  align-items: center;
}

.serie__confirmar {
  width: var(--tamano-toque);
  height: var(--tamano-toque);
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 50%;
  border: 2px solid var(--tinta-suave);
  background: transparent;
  color: var(--tinta);
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform var(--duracion-toque) var(--curva),
    background-color var(--duracion) ease,
    border-color var(--duracion) ease,
    color var(--duracion) ease;
}

.serie__confirmar:active {
  transform: scale(0.92);
}

/* T-007-21 · DESIGN.md, sección 7: confirmar llena el círculo de verde (RN-009-14) y la palomita
 * crece y se dibuja de izquierda a derecha. Es el momento que más se repite y el que
 * más se celebra: corto (menos de 300 ms) y sin rebote. Lo que se anima es la palomita,
 * no el botón: el círculo mide siempre 44 × 44 (RNF-007-02, lo mide la prueba e2e). */
.serie--hecha .serie__confirmar {
  border-color: var(--logro);
  background: var(--logro);
  color: var(--sobre-logro);
}

.serie--hecha .serie__confirmar :deep(.icono) {
  animation: crecer-palomita 240ms var(--curva);
}

.serie--hecha .serie__confirmar :deep(path) {
  stroke-dasharray: 20;
  animation: trazar-palomita 260ms var(--curva) 60ms both;
}

@keyframes crecer-palomita {
  from {
    transform: scale(0.6);
  }
}

@keyframes trazar-palomita {
  from {
    stroke-dashoffset: 20;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.serie__pie {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--espacio-3);
}

/* 44 px de alto (RNF-007-02) y lejos del círculo de confirmar (RNF-008-05). */
.serie__quitar {
  flex: none;
  min-height: var(--tamano-toque);
  padding: 0 var(--espacio-2);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--tinta-suave);
}

.serie__origen {
  min-width: 0;
  text-align: right;
  font-size: 13px;
}
</style>
