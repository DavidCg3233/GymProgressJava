<script setup>
// La sesión de entrenamiento en curso (T-006-23 a T-006-28).
import { computed, ref, watch } from 'vue'

import BuscadorDeEjercicio from '../componentes/BuscadorDeEjercicio.vue'
import Encabezado from '../componentes/Encabezado.vue'
import Correcciones from '../componentes/Correcciones.vue'
import EstadoDeSincronizacion from '../componentes/EstadoDeSincronizacion.vue'
import TarjetaDeEjercicio from '../componentes/TarjetaDeEjercicio.vue'
import { agregarEjercicio, confirmarCambiosYTerminar, estado, terminarSesion } from '../estado/sesion.js'
import { claveDeEjercicio } from '../reglas/ejercicios.js'
import { debeCerrarse } from '../reglas/sesiones.js'
import { LARGO_MAXIMO_NOMBRE, LARGO_MAXIMO_NOTA } from '../reglas/textos.js'
import { seriesCambiadas } from '../sesion/borradores.js'
import { seriesConfirmadas } from '../sesion/modelo.js'

const emit = defineEmits(['volver'])

// Grupos de la lista predefinida de la spec 002. Con el catálogo propio (hito B) saldrán de ahí.
// RF-002-08: los grupos y las sugerencias salen del catálogo propio, guardado en el celular.
const grupos = computed(() => estado.catalogo.grupos.map((g) => g.nombre))
const nombreDeGrupo = (id) => estado.catalogo.grupos.find((g) => g.id === id)?.nombre ?? ''

const sesion = computed(() => estado.sesion)
const confirmadas = computed(() => (sesion.value ? seriesConfirmadas(sesion.value) : 0))
// RF-012-01: confirmadas con otro valor escrito encima. Siguen contando con el anterior (RN-012-02).
const cambiadas = computed(() => (sesion.value ? seriesCambiadas(sesion.value) : []))
const resumenDeSeries = computed(() => {
  const hechas = `${confirmadas.value} ${confirmadas.value === 1 ? 'serie confirmada' : 'series confirmadas'}`
  const porConfirmar = cambiadas.value.length
  return porConfirmar === 0 ? hechas : `${hechas} · ${porConfirmar} ${porConfirmar === 1 ? 'cambiada' : 'cambiadas'}`
})

// --- Agregar ejercicio ---
const agregando = ref(false)
const nombre = ref('')
const grupo = ref('')
const errorDeEjercicio = ref('')

// Ejercicios del catálogo: se sugieren al escribir y traen su grupo (RF-008-10).
const conocidos = computed(() =>
  estado.catalogo.ejercicios.map((ejercicio) => {
    const nombreDelGrupo = nombreDeGrupo(ejercicio.grupo)
    return { nombre: ejercicio.nombre, grupo: nombreDelGrupo, detalle: nombreDelGrupo }
  }),
)

// Si lo escrito ya es un ejercicio conocido, se pone su grupo.
watch(nombre, alEscribirNombre)

function alEscribirNombre() {
  const clave = claveDeEjercicio(nombre.value)
  const conocido = conocidos.value.find((c) => claveDeEjercicio(c.nombre) === clave) ?? estado.ultimaVez[clave]
  if (conocido) {
    grupo.value = conocido.grupo
  }
}

function guardarEjercicio() {
  errorDeEjercicio.value = ''
  try {
    agregarEjercicio(nombre.value, grupo.value)
    nombre.value = ''
    grupo.value = ''
    agregando.value = false
  } catch (fallo) {
    errorDeEjercicio.value = fallo.mensaje
  }
}

// --- Terminar ---
const terminando = ref(false)
const nombreDeSesion = ref('')
const nota = ref('')
const errorAlTerminar = ref('')
const enviando = ref(false)

// RN-012-14: pasadas las 2 horas ya no se ofrece confirmar; el Inicio dice qué no entró.
const vencida = ref(false)
const conCambios = computed(() => cambiadas.value.length > 0 && !vencida.value)

function abrirCierre() {
  vencida.value = debeCerrarse(new Date(sesion.value.inicio), new Date())
  terminando.value = true
}

async function terminar(accion) {
  errorAlTerminar.value = ''
  enviando.value = true
  try {
    await accion(nombreDeSesion.value, nota.value)
  } catch (fallo) {
    errorAlTerminar.value = fallo.mensaje
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <main v-if="sesion" class="pantalla pantalla--densa">
    <!-- T-007-20: el encabezado común, con su barra compacta al bajar entre ejercicios. -->
    <Encabezado titulo="Sesión en curso" :subtitulo="resumenDeSeries">
      <template #accion>
        <!-- RF-007-02: la sesión sigue; se ve en la franja sobre la barra. -->
        <button class="boton boton--texto" type="button" @click="emit('volver')">Minimizar</button>
      </template>
    </Encabezado>

    <EstadoDeSincronizacion />

    <TarjetaDeEjercicio v-for="ejercicio in sesion.ejercicios" :key="ejercicio.id" :ejercicio="ejercicio" />

    <p v-if="sesion.ejercicios.length === 0 && !agregando" class="suave">
      Aún no hay ejercicios. Agrega el primero para empezar a registrar.
    </p>

    <form v-if="agregando" class="tarjeta" @submit.prevent="guardarEjercicio">
      <h2>Nuevo ejercicio</h2>
      <BuscadorDeEjercicio v-model="nombre" :opciones="conocidos" @elegir="(conocido) => (grupo = conocido.grupo)" />
      <label class="campo">
        <span>Grupo muscular</span>
        <select v-model="grupo">
          <option value="" disabled>Elige uno</option>
          <option v-for="opcion in grupos" :key="opcion" :value="opcion">{{ opcion }}</option>
          <option v-if="grupo && !grupos.includes(grupo)" :value="grupo">{{ grupo }}</option>
        </select>
      </label>
      <p v-if="errorDeEjercicio" class="mensaje mensaje--error" role="alert">{{ errorDeEjercicio }}</p>
      <div class="fila">
        <button class="boton boton--principal" type="submit">Agregar</button>
        <button class="boton boton--texto" type="button" @click="agregando = false">Cancelar</button>
      </div>
    </form>
    <button v-else class="boton boton--ancho" type="button" @click="agregando = true">+ Ejercicio</button>

    <form
      v-if="terminando"
      class="tarjeta"
      @submit.prevent="terminar(conCambios ? confirmarCambiosYTerminar : terminarSesion)"
    >
      <h2>Terminar sesión</h2>
      <!-- RF-012-03: nada de lo corregido se pierde sin que lo decidas. -->
      <Correcciones
        v-if="conCambios"
        :titulo="cambiadas.length === 1 ? 'Corregiste 1 serie y no la confirmaste:' : `Corregiste ${cambiadas.length} series y no las confirmaste:`"
        :lista="cambiadas"
      />
      <p v-if="confirmadas === 0" class="mensaje mensaje--aviso">
        No confirmaste ninguna serie: esta sesión se descartará y no quedará en tu historial.
      </p>
      <template v-else>
        <label class="campo">
          <span>Nombre (opcional)</span>
          <input v-model="nombreDeSesion" type="text" :maxlength="LARGO_MAXIMO_NOMBRE" placeholder="Sesión libre" />
        </label>
        <label class="campo">
          <span>Nota (opcional)</span>
          <textarea v-model="nota" rows="2" :maxlength="LARGO_MAXIMO_NOTA" placeholder="¿Cómo te fue?"></textarea>
        </label>
      </template>
      <p v-if="errorAlTerminar" class="mensaje mensaje--error" role="alert">{{ errorAlTerminar }}</p>
      <template v-if="conCambios">
        <button class="boton boton--principal boton--ancho" type="submit" :disabled="enviando">
          Confirmar cambios y terminar
        </button>
        <button class="boton boton--secundario boton--ancho" type="button" :disabled="enviando" @click="terminar(terminarSesion)">
          Terminar sin los cambios
        </button>
        <button class="boton boton--texto" type="button" @click="terminando = false">Seguir entrenando</button>
      </template>
      <div v-else class="fila">
        <button class="boton boton--principal" type="submit" :disabled="enviando">
          {{ confirmadas === 0 ? 'Descartar sesión' : 'Terminar' }}
        </button>
        <button class="boton boton--texto" type="button" @click="terminando = false">Seguir entrenando</button>
      </div>
    </form>
    <button v-else class="boton boton--principal boton--ancho" type="button" @click="abrirCierre">
      Terminar sesión
    </button>
  </main>
</template>
