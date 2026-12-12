<script setup>
// Mi catálogo de ejercicios (T-002-16 · RF-002-15 a 19 · RNF-USA-04).
// Spec 011 (T-011-12): cada ejercicio dice cómo se mide y, si es por tiempo, qué gana.
// T-011-19: y su cualidad opcional, con un filtro por cualidad (RF-011-10, 11).
import { computed, reactive, ref } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import Segmentado from '../componentes/Segmentado.vue'
import { eliminarEjercicio, eliminarGrupo, guardarEjercicio, guardarGrupo, usoDeEjercicio } from '../estado/rutinas.js'
import { estado } from '../estado/sesion.js'
import { bloqueoDeControl, CUALIDADES, filtrarPorCualidad, nombreDeCualidad, validarControl } from '../reglas/ejercicios.js'

const MEDIDAS = [
  { valor: 'reps', texto: 'Reps' },
  { valor: 'tiempo', texto: 'Tiempo' },
]
const GANAS = [
  { valor: 'mas', texto: 'Más tiempo' },
  { valor: 'menos', texto: 'Menos tiempo' },
]
const DE_TIEMPO = { mas: 'Por tiempo · gana más', menos: 'Por tiempo · gana menos' }

const emit = defineEmits(['volver'])

const error = ref('')
const aviso = ref('')
const ocupado = ref(false)

// RF-011-11: con un filtro, solo los grupos que tienen ejercicios de esa cualidad.
const filtro = ref('')
const porGrupo = computed(() =>
  estado.catalogo.grupos
    .map((grupo) => ({
      ...grupo,
      ejercicios: filtrarPorCualidad(estado.catalogo.ejercicios, filtro.value).filter((ejercicio) => ejercicio.grupo === grupo.id),
    }))
    .filter((grupo) => !filtro.value || grupo.ejercicios.length > 0),
)
const detalleDe = (ejercicio) =>
  [ejercicio.control === 'tiempo' ? DE_TIEMPO[ejercicio.gana] : '', nombreDeCualidad(ejercicio.cualidad)].filter(Boolean).join(' · ')

async function intentar(accion, enError = error) {
  error.value = ''
  errorDelFormulario.value = ''
  aviso.value = ''
  ocupado.value = true
  try {
    await accion()
  } catch (fallo) {
    enError.value = fallo.sinConexion ? 'Para cambiar tu catálogo necesitas conexión.' : fallo.mensaje
  } finally {
    ocupado.value = false
  }
}

// El error de un formulario va junto a él: a 375 px, el de arriba no se vería.
const errorDelFormulario = ref('')

/** RN-011-01 y 02: por reps no hay "Gana"; al pasar a tiempo hay que elegirlo. */
function alCambiarMedida(formulario, control) {
  formulario.control = control
  formulario.gana = control === 'tiempo' ? formulario.ganaOriginal || '' : ''
}

function conControlValido(formulario, accion) {
  try {
    validarControl(formulario.control, formulario.gana)
  } catch (fallo) {
    errorDelFormulario.value = fallo.mensaje
    return
  }
  return intentar(accion, errorDelFormulario)
}

// --- Crear un ejercicio (RF-011-01, 02) ------------------------------------

const nuevo = reactive({ nombre: '', grupo: '', control: 'reps', gana: '', ganaOriginal: '', cualidad: '' })

function crearEjercicio() {
  return conControlValido(nuevo, async () => {
    const ejercicio = await guardarEjercicio(nuevo)
    aviso.value = `"${ejercicio.nombre}" quedó en tu catálogo.`
    Object.assign(nuevo, { nombre: '', control: 'reps', gana: '', cualidad: '' })
  })
}

// --- Editar un ejercicio ----------------------------------------------------

const editando = ref(null) // { id, nombre, grupo, control, gana }

// RN-011-03: con series o en una rutina, cómo se mide ya no cambia; la pantalla dice por qué.
const bloqueo = computed(() => bloqueoDeControl(editando.value, estado))

function editar(ejercicio) {
  const control = ejercicio.control ?? 'reps'
  editando.value = { ...ejercicio, control, gana: ejercicio.gana ?? '', ganaOriginal: ejercicio.gana ?? '', cualidad: ejercicio.cualidad ?? '' }
  errorDelFormulario.value = ''
  confirmando.value = null
}

function guardarEdicion() {
  return conControlValido(editando.value, async () => {
    await guardarEjercicio(editando.value)
    editando.value = null
  })
}

// --- Eliminar un ejercicio (RF-002-17, 18) ----------------------------------

const confirmando = ref(null) // { ejercicio, rutinas }

function pedirEliminar(ejercicio) {
  editando.value = null
  return intentar(async () => {
    confirmando.value = { ejercicio, rutinas: await usoDeEjercicio(ejercicio.id) }
  })
}

function eliminar() {
  return intentar(async () => {
    const eliminadas = await eliminarEjercicio(confirmando.value.ejercicio.id)
    if (eliminadas.length > 0) {
      aviso.value = `También se eliminó: ${eliminadas.map((rutina) => rutina.nombre).join(', ')}.`
    }
    confirmando.value = null
  })
}

// --- Grupos (RF-002-19) -----------------------------------------------------

const grupoNuevo = ref('')

function crearGrupo() {
  return intentar(async () => {
    await guardarGrupo({ nombre: grupoNuevo.value })
    grupoNuevo.value = ''
  })
}

function renombrarGrupo(grupo) {
  const nombre = window.prompt('Nuevo nombre del grupo', grupo.nombre)
  if (nombre !== null && nombre.trim() && nombre !== grupo.nombre) {
    return intentar(() => guardarGrupo({ id: grupo.id, nombre }))
  }
}
</script>

<template>
  <main class="pantalla">
    <Encabezado titulo="Mi catálogo" atras="Rutinas" @atras="emit('volver')" />

    <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>
    <p v-if="aviso" class="mensaje mensaje--aviso" role="status">{{ aviso }}</p>

    <!-- RF-002-17 y 18: antes de eliminar se ve en qué rutinas está. -->
    <section v-if="confirmando" class="tarjeta">
      <p>¿Eliminar "{{ confirmando.ejercicio.nombre }}" de tu catálogo?</p>
      <p v-if="confirmando.rutinas.length === 0" class="suave">No está en ninguna rutina.</p>
      <template v-else>
        <p class="suave">Se quitará de estas rutinas:</p>
        <ul>
          <li v-for="rutina in confirmando.rutinas" :key="rutina.id">
            {{ rutina.nombre }}<strong v-if="rutina.quedaria_vacia"> (quedaría vacía y se eliminará)</strong>
          </li>
        </ul>
      </template>
      <p class="suave">Tus sesiones pasadas lo conservan.</p>
      <div class="fila">
        <button class="boton boton--peligro" type="button" :disabled="ocupado" @click="eliminar">Sí, eliminar</button>
        <button class="boton boton--texto" type="button" @click="confirmando = null">Cancelar</button>
      </div>
    </section>

    <label class="campo tarjeta">
      <span>Filtrar por cualidad</span>
      <select v-model="filtro">
        <option value="">Todas</option>
        <option v-for="opcion in CUALIDADES" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
      </select>
    </label>
    <p v-if="filtro && porGrupo.length === 0" class="suave">Ningún ejercicio tiene esa cualidad todavía.</p>

    <section v-for="grupo in porGrupo" :key="grupo.id" class="tarjeta">
      <header class="fila fila--separada">
        <h2>{{ grupo.nombre }}</h2>
        <div class="fila">
          <button class="boton boton--texto" type="button" @click="renombrarGrupo(grupo)">Renombrar</button>
          <button class="boton boton--texto" type="button" :disabled="ocupado" @click="intentar(() => eliminarGrupo(grupo.id))">
            Eliminar
          </button>
        </div>
      </header>

      <p v-if="grupo.ejercicios.length === 0" class="suave">Sin ejercicios.</p>

      <div v-for="ejercicio in grupo.ejercicios" :key="ejercicio.id" class="ejercicio">
        <form v-if="editando?.id === ejercicio.id" class="ejercicio__edicion" @submit.prevent="guardarEdicion">
          <input v-model="editando.nombre" type="text" maxlength="50" aria-label="Nombre del ejercicio" />
          <select v-model="editando.grupo" aria-label="Grupo muscular">
            <option v-for="opcion in estado.catalogo.grupos" :key="opcion.id" :value="opcion.id">{{ opcion.nombre }}</option>
          </select>
          <div class="campo">
            <span>Se mide en</span>
            <Segmentado
              :model-value="editando.control"
              :opciones="MEDIDAS"
              etiqueta="Se mide en"
              :deshabilitado="Boolean(bloqueo)"
              @update:model-value="(control) => alCambiarMedida(editando, control)"
            />
          </div>
          <div v-if="editando.control === 'tiempo'" class="campo">
            <span>Gana</span>
            <Segmentado v-model="editando.gana" :opciones="GANAS" etiqueta="Gana" :deshabilitado="Boolean(bloqueo)" />
          </div>
          <p v-if="bloqueo" class="suave">{{ bloqueo }}</p>
          <select v-model="editando.cualidad" aria-label="Cualidad (opcional)">
            <option value="">Sin cualidad</option>
            <option v-for="opcion in CUALIDADES" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
          </select>
          <p v-if="errorDelFormulario" class="mensaje mensaje--error" role="alert">{{ errorDelFormulario }}</p>
          <div class="fila">
            <button class="boton boton--principal" type="submit" :disabled="ocupado">Guardar</button>
            <button class="boton boton--texto" type="button" @click="editando = null">Cancelar</button>
          </div>
        </form>
        <div v-else class="fila fila--separada">
          <span class="ejercicio__nombre">
            {{ ejercicio.nombre }}
            <small v-if="detalleDe(ejercicio)" class="suave">{{ detalleDe(ejercicio) }}</small>
          </span>
          <div class="fila">
            <button class="boton boton--texto" type="button" @click="editar(ejercicio)">Editar</button>
            <button class="boton boton--texto" type="button" :aria-label="`Eliminar ${ejercicio.nombre}`" @click="pedirEliminar(ejercicio)">✕</button>
          </div>
        </div>
      </div>
    </section>

    <!-- RF-011-01 y 02: un ejercicio nuevo dice cómo se mide y, por tiempo, qué gana. -->
    <form class="tarjeta formulario" @submit.prevent="crearEjercicio">
      <h2>Nuevo ejercicio</h2>
      <label class="campo">
        <span>Nombre</span>
        <input v-model="nuevo.nombre" type="text" maxlength="50" placeholder="Ej.: Plancha" />
      </label>
      <label class="campo">
        <span>Grupo muscular</span>
        <select v-model="nuevo.grupo">
          <option value="" disabled>Elige uno</option>
          <option v-for="opcion in estado.catalogo.grupos" :key="opcion.id" :value="opcion.id">{{ opcion.nombre }}</option>
        </select>
      </label>
      <div class="campo">
        <span>Se mide en</span>
        <Segmentado
          :model-value="nuevo.control"
          :opciones="MEDIDAS"
          etiqueta="Se mide en"
          @update:model-value="(control) => alCambiarMedida(nuevo, control)"
        />
      </div>
      <div v-if="nuevo.control === 'tiempo'" class="campo">
        <span>Gana</span>
        <Segmentado v-model="nuevo.gana" :opciones="GANAS" etiqueta="Gana" />
      </div>
      <label class="campo">
        <span>Cualidad (opcional)</span>
        <select v-model="nuevo.cualidad">
          <option value="">Sin cualidad</option>
          <option v-for="opcion in CUALIDADES" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
        </select>
      </label>
      <p v-if="errorDelFormulario && !editando" class="mensaje mensaje--error" role="alert">{{ errorDelFormulario }}</p>
      <button class="boton boton--principal" type="submit" :disabled="ocupado || !nuevo.nombre.trim() || !nuevo.grupo">
        Crear ejercicio
      </button>
    </form>

    <form class="tarjeta" @submit.prevent="crearGrupo">
      <label class="campo">
        <span>Nuevo grupo muscular</span>
        <input v-model="grupoNuevo" type="text" maxlength="30" placeholder="Ej.: Cardio" />
      </label>
      <button class="boton" type="submit" :disabled="ocupado || !grupoNuevo.trim()">Crear grupo</button>
    </form>
  </main>
</template>

<style scoped>
.ejercicio {
  border-top: 1px solid var(--linea);
  padding-top: var(--espacio-2);
}

.ejercicio__edicion,
.formulario {
  display: grid;
  gap: var(--espacio-3);
}

.ejercicio__nombre {
  display: grid;
}

.ejercicio__nombre small {
  font-size: 13px;
}

.ejercicio__edicion input,
.ejercicio__edicion select {
  min-height: var(--tamano-toque);
  padding: var(--espacio-2) var(--espacio-3);
  border: 1px solid var(--linea);
  border-radius: var(--radio);
  background: var(--superficie);
}
</style>
