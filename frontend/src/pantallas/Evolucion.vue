<script setup>
// Evolución de un ejercicio (T-004-15 · RF-004-09 · RN-004-05, 06).
import { computed, onMounted, ref } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import Esqueleto from '../componentes/Esqueleto.vue'
import Explicacion from '../componentes/Explicacion.vue'
import GraficaDeLinea from '../componentes/GraficaDeLinea.vue'
import Segmentado from '../componentes/Segmentado.vue'
import { cargarEvolucion, mensajeDeProgreso } from '../estado/progreso.js'
import { EXPLICACIONES } from '../progreso/explicaciones.js'
import { textoDeDistancia, textoDeTiempo } from '../reglas/series.js'
import { textoDeSerie } from '../reglas/tablero.js'

const props = defineProps({
  clave: { type: String, required: true },
  nombre: { type: String, required: true },
  // A dónde lleva "atrás": Progreso, o el Inicio si se llegó desde su tablero (RF-009-15).
  atras: { type: String, default: 'Progreso' },
})
const emit = defineEmits(['volver'])

const datos = ref(null)
const error = ref('')
const modo = ref('pesada') // 'pesada' o 'volumen'

// Spec 011 (RN-011-11): por tiempo, una línea por distancia si gana menos tiempo;
// abre en la primera, que el servidor manda como la más usada.
const porTiempo = computed(() => datos.value?.control === 'tiempo')
const indiceDeLinea = ref('0') // Segmentado guarda texto
const opcionesDeDistancia = computed(() =>
  (datos.value?.lineas ?? []).map((linea, indice) => ({ valor: String(indice), texto: linea.distancia ? textoDeDistancia(linea.distancia) : 'Sin distancia' })),
)
const puntosDeTiempo = computed(() => datos.value?.lineas?.[Number(indiceDeLinea.value)]?.puntos ?? [])
const textoDeSegundos = (segundos) => textoDeTiempo(Math.round(segundos * 10))

const kg = (valor) => `${String(Math.round(valor * 10) / 10).replace('.', ',')} kg`
const formatoDeFecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const fecha = (dia) => formatoDeFecha.format(new Date(`${dia}T12:00:00`))

// Plan 004, regla nueva 2: en peso corporal se grafican repeticiones.
const formato = computed(() => {
  if (porTiempo.value) return textoDeSegundos
  return datos.value?.peso_corporal ? (valor) => `${valor} reps` : kg
})

const valores = computed(() =>
  porTiempo.value ? puntosDeTiempo.value.map((punto) => punto.tiempo) : (datos.value?.puntos ?? []).map((punto) => {
    if (modo.value === 'volumen') return punto.volumen
    return datos.value.peso_corporal ? punto.reps_de_la_pesada : punto.pesada
  }),
)

const detalles = computed(() =>
  porTiempo.value ? puntosDeTiempo.value.map((punto) => `${fecha(punto.fecha)} · ${textoDeSerie(punto)}`) : (datos.value?.puntos ?? []).map((punto) => {
    if (modo.value === 'volumen') return `${fecha(punto.fecha)} · volumen ${formato.value(punto.volumen)}`
    const serie = datos.value.peso_corporal ? 'peso corporal' : kg(punto.pesada)
    return `${fecha(punto.fecha)} · ${serie} × ${punto.reps_de_la_pesada}`
  }),
)

async function cargar() {
  error.value = ''
  try {
    datos.value = await cargarEvolucion(props.clave)
  } catch (fallo) {
    error.value = mensajeDeProgreso(fallo)
  }
}

onMounted(cargar)
</script>

<template>
  <main class="pantalla">
    <Encabezado :titulo="datos?.nombre ?? nombre" :atras="atras" @atras="emit('volver')" />

    <template v-if="error">
      <p class="mensaje mensaje--error" role="alert">{{ error }}</p>
      <button class="boton boton--ancho" type="button" @click="cargar">Reintentar</button>
    </template>

    <Esqueleto v-else-if="!datos" forma="grafica" />

    <section v-else-if="porTiempo" class="tarjeta al-llegar">
      <Segmentado
        v-if="opcionesDeDistancia.length > 1"
        v-model="indiceDeLinea"
        :opciones="opcionesDeDistancia"
        etiqueta="Distancia"
      />
      <div class="fila">
        <span class="suave">{{ datos.gana === 'menos' ? 'Menor tiempo de cada sesión' : 'Mayor tiempo de cada sesión' }}</span>
        <Explicacion :texto="datos.gana === 'menos' ? EXPLICACIONES.tiempoMenos : EXPLICACIONES.tiempoMas" />
      </div>
      <GraficaDeLinea :valores="valores" :detalles="detalles" :formato="formato" />
      <p class="suave">{{ puntosDeTiempo.length }} {{ puntosDeTiempo.length === 1 ? 'sesión' : 'sesiones' }}</p>
    </section>

    <section v-else class="tarjeta al-llegar">
      <!-- T-007-25: el mismo control segmentado de Progreso; la marca se desliza a la opción elegida. -->
      <div class="selector" :class="{ 'selector--segunda': modo === 'volumen' }" role="group" aria-label="Qué graficar">
        <span class="selector__marca" aria-hidden="true" />
        <button
          v-for="opcion in [
            { valor: 'pesada', texto: 'Serie más pesada' },
            { valor: 'volumen', texto: 'Volumen' },
          ]"
          :key="opcion.valor"
          class="selector__opcion"
          :class="{ 'selector__opcion--activa': modo === opcion.valor }"
          type="button"
          :aria-pressed="modo === opcion.valor"
          @click="modo = opcion.valor"
        >
          {{ opcion.texto }}
        </button>
      </div>
      <div class="fila">
        <Explicacion :texto="EXPLICACIONES[modo]" />
      </div>
      <GraficaDeLinea :valores="valores" :detalles="detalles" :formato="formato" />
      <p class="suave">{{ datos.puntos.length }} {{ datos.puntos.length === 1 ? 'sesión' : 'sesiones' }}</p>
    </section>
  </main>
</template>

<style scoped>
.fila {
  flex-wrap: wrap;
}

/* Igual que las pestañas de Progreso (DESIGN.md, Control segmentado). */
.selector {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 2px;
  border-radius: var(--radio);
  background: var(--superficie-2);
}

.selector__marca {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 2px;
  width: calc(50% - 2px);
  border-radius: calc(var(--radio) - 2px);
  background: var(--elegido);
  box-shadow: var(--sombra-elegida);
  transition: transform 280ms var(--curva-deslizar);
}

.selector--segunda .selector__marca {
  transform: translateX(100%);
}

.selector__opcion {
  position: relative;
  min-height: var(--tamano-toque);
  border: 0;
  background: none;
  color: var(--tinta-suave);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color var(--duracion) ease;
}

.selector__opcion--activa {
  color: var(--tinta);
  font-weight: 600;
}
</style>
