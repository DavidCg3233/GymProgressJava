<script setup>
// Editor de rutina (T-002-15 · RF-002-03, 04, 08, 09, 20 · RNF-002-01).
import { computed, onUnmounted, reactive, ref, watch } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import BuscadorDeEjercicio from '../componentes/BuscadorDeEjercicio.vue'
import PasoNumerico from '../componentes/PasoNumerico.vue'
import Pregunta from '../componentes/Pregunta.vue'
import { usarPausaDeToques } from '../componentes/pausaDeToques.js'
import { guardarEjercicio, guardarRutina } from '../estado/rutinas.js'
import { estado } from '../estado/sesion.js'
import { descartarYSalir, salida, seguirEditando, vigilarSalida } from '../navegacion/salida.js'
import { claveDeEjercicio, nombreDeCualidad } from '../reglas/ejercicios.js'
import { ErrorDeValidacion } from '../reglas/errores.js'
import { nuevoPrevisto, validarPrevistos } from '../reglas/previsto.js'
import { recordDe as recordDeLaDistancia, referencia } from '../reglas/progreso.js'
import {
  DIAS_DE_LA_SEMANA,
  huellaDeRutina,
  NOMBRES_DE_LOS_DIAS,
  validarDias,
  validarEjerciciosDeRutina,
  validarNombreDeRutina,
} from '../reglas/rutinas.js'
import { textoDeRecord } from '../reglas/series.js'

const props = defineProps({ rutinaId: { type: String, default: null } })
const emit = defineEmits(['listo', 'cancelar'])

const original = estado.rutinas.find((rutina) => rutina.id === props.rutinaId)

// RN-008-01: el récord de un ejercicio, el mismo en todas las rutinas. Spec 011
// (RN-011-09): si gana menos tiempo, el de la distancia prevista.
const ganaDe = (previsto) => previsto.gana || undefined
const recordDe = (previsto) =>
  recordDeLaDistancia(estado.records[claveDeEjercicio(previsto.nombre)], previsto, ganaDe(previsto))
const DE_TIEMPO = { mas: 'Por tiempo · gana más', menos: 'Por tiempo · gana menos' }
// RF-011-11: la cualidad del catálogo, como etiqueta.
const cualidadDe = (previsto) =>
  nombreDeCualidad(estado.catalogo.ejercicios.find((ejercicio) => ejercicio.id === previsto.ejercicio)?.cualidad)

// RF-008-02 y RN-008-03: cada ejercicio muestra su referencia (el récord si supera
// lo previsto). Lo guardado no cambia hasta que se guarde la rutina (RN-008-04).
function conReferencia(previsto) {
  const control = previsto.control ?? 'reps'
  const valores = referencia(previsto, recordDe(previsto), ganaDe(previsto))
  return { ...previsto, control, gana: previsto.gana ?? '', ...valores, subioConRecord: valores.delRecord }
}

// Copia de trabajo: nada cambia en la rutina guardada hasta que el servidor acepte.
const formulario = reactive({
  nombre: original?.nombre ?? '',
  dias: [...(original?.dias ?? [])],
  ejercicios: (original?.ejercicios ?? []).map(conReferencia),
})

// RF-012-11: se compara con lo que se vio al abrir, con la subida por récord ya puesta (RN-012-13).
const alAbrir = huellaDeRutina(formulario)
onUnmounted(vigilarSalida(() => huellaDeRutina(formulario) !== alAbrir))

const error = ref('')
const guardando = ref(false)

// --- Días -------------------------------------------------------------------

function alternarDia(dia) {
  formulario.dias = formulario.dias.includes(dia) ? formulario.dias.filter((d) => d !== dia) : [...formulario.dias, dia]
}

// --- Agregar ejercicio ------------------------------------------------------

const nombreNuevo = ref('')
const grupoNuevo = ref('')
const nombreDeGrupo = (id) => estado.catalogo.grupos.find((grupo) => grupo.id === id)?.nombre ?? ''
// RF-008-10: sugerencias propias, con el grupo de cada ejercicio a la derecha.
const opcionesDelCatalogo = computed(() =>
  estado.catalogo.ejercicios.map((ejercicio) => ({ ...ejercicio, detalle: nombreDeGrupo(ejercicio.grupo) })),
)
const delCatalogo = computed(() =>
  estado.catalogo.ejercicios.find((ejercicio) => claveDeEjercicio(ejercicio.nombre) === claveDeEjercicio(nombreNuevo.value)),
)

const yaEsta = (ejercicio) => formulario.ejercicios.some((previsto) => previsto.ejercicio === ejercicio.id)

// RNF-USA-02: al corregir lo que decía el aviso, el aviso se quita. En el momento
// (sync), para no borrar el que se escriba justo después del cambio.
watch([formulario, nombreNuevo, grupoNuevo], () => (error.value = ''), { deep: true, flush: 'sync' })

// RN-012-10: confirma qué entró, porque el buscador se vacía de una vez.
const agregado = ref('')

/** RF-012-08: entra al final con sus valores de siempre; repetido, solo avisa. En los dos casos se vacía el buscador. */
function agregarDelCatalogo(ejercicio) {
  error.value = ''
  agregado.value = ''
  nombreNuevo.value = ''
  grupoNuevo.value = ''
  if (yaEsta(ejercicio)) {
    error.value = 'Ese ejercicio ya está en la rutina.'
    return
  }
  // RF-008-01: con récord, se proponen su peso y sus reps (o su tiempo).
  const record = recordDe({ nombre: ejercicio.nombre, gana: ejercicio.gana, distancia: null })
  if (quitado.value?.previsto.ejercicio === ejercicio.id) {
    olvidarQuitado() // Ya volvió: deshacer lo repetiría.
  }
  formulario.ejercicios.push(nuevoPrevisto(ejercicio, nombreDeGrupo(ejercicio.grupo), record))
  agregado.value = `${ejercicio.nombre}, agregado`
}

function elegirSugerencia(ejercicio) {
  agregarDelCatalogo(ejercicio)
  // Cierra el teclado para ver lo agregado; al volver a tocar el buscador, salen las sugerencias.
  document.activeElement?.blur()
}

// RN-012-09: Intro en el buscador agrega solo si es el nombre exacto de un ejercicio del catálogo.
function alPresionarIntroEnElBuscador(evento) {
  if (!evento.isComposing && delCatalogo.value) {
    agregarDelCatalogo(delCatalogo.value)
  }
}

// RF-012-07: en cualquier campo, Intro cierra el teclado y nada más. En un botón lo activa, como siempre.
function alPresionarIntro(evento) {
  if (evento.target.tagName !== 'INPUT' || evento.isComposing) return
  evento.preventDefault()
  evento.target.blur()
}

async function agregarEjercicio() {
  error.value = ''
  agregado.value = ''
  try {
    let ejercicio = delCatalogo.value
    if (!ejercicio) {
      // RF-002-09: no está en el catálogo, se crea con el grupo elegido.
      if (!grupoNuevo.value) {
        error.value = 'Elige el grupo muscular del ejercicio nuevo.'
        return
      }
      ejercicio = await guardarEjercicio({ nombre: nombreNuevo.value, grupo: grupoNuevo.value })
    }
    agregarDelCatalogo(ejercicio)
  } catch (fallo) {
    error.value = fallo.sinConexion ? 'Para crear un ejercicio necesitas conexión.' : fallo.mensaje
  }
}

// --- Ordenar y quitar (RF-002-20) -------------------------------------------

function mover(indice, desplazamiento) {
  const destino = indice + desplazamiento
  if (destino < 0 || destino >= formulario.ejercicios.length) return
  const lista = formulario.ejercicios
  ;[lista[indice], lista[destino]] = [lista[destino], lista[indice]]
}

// RF-012-10: como en la sesión, un doble toque quita uno solo y se puede deshacer 5 segundos (RN-008-09).
const DURACION_DE_DESHACER = 5_000
const { enPausa, cuentaElToque } = usarPausaDeToques()
const quitado = ref(null) // { previsto, indice }
let temporizador = null

function olvidarQuitado() {
  clearTimeout(temporizador)
  quitado.value = null
}

function quitar(indice) {
  if (!cuentaElToque()) return
  olvidarQuitado()
  agregado.value = ''
  const [previsto] = formulario.ejercicios.splice(indice, 1)
  quitado.value = { previsto, indice }
  temporizador = setTimeout(olvidarQuitado, DURACION_DE_DESHACER)
}

/** RN-012-12: vuelve a su lugar tal como estaba. No guarda la rutina. */
function deshacer() {
  const { previsto, indice } = quitado.value
  olvidarQuitado()
  formulario.ejercicios.splice(indice, 0, previsto)
}

onUnmounted(olvidarQuitado)

// --- Guardar ----------------------------------------------------------------

/** RN-012-11 y 15: algo escrito en el buscador que no está en la rutina se perdería al guardar. */
function exigirBuscadorResuelto() {
  const escrito = nombreNuevo.value.trim()
  if (escrito && !(delCatalogo.value && yaEsta(delCatalogo.value))) {
    throw new ErrorDeValidacion('ejercicios', `“${escrito}” no está en la rutina. Agrégalo o borra el texto.`)
  }
}

function validar() {
  exigirBuscadorResuelto()
  // Las mismas reglas que el servidor, para avisar sin esperar a la red.
  validarNombreDeRutina(formulario.nombre)
  validarDias(formulario.dias)
  validarEjerciciosDeRutina(formulario.ejercicios.map((previsto) => previsto.ejercicio))
  return validarPrevistos(formulario.ejercicios)
}

async function guardar() {
  error.value = ''
  agregado.value = ''
  let ejercicios
  try {
    ejercicios = validar()
  } catch (fallo) {
    error.value = fallo.mensaje
    return
  }
  guardando.value = true
  try {
    await guardarRutina({ id: props.rutinaId ?? undefined, nombre: formulario.nombre, dias: formulario.dias, ejercicios })
    emit('listo')
  } catch (fallo) {
    // RNF-002-01: sin conexión se avisa y lo escrito se conserva.
    error.value = fallo.sinConexion ? 'Sin conexión: tus cambios siguen aquí. Guárdalos cuando vuelva la señal.' : fallo.mensaje
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <main class="pantalla">
    <!-- "Atrás" descarta lo no guardado, como el antiguo "Cancelar"; si hay cambios, antes pregunta. -->
    <Encabezado :titulo="props.rutinaId ? 'Editar rutina' : 'Nueva rutina'" atras="Rutinas" @atras="emit('cancelar')" />

    <!-- RF-012-07: el formulario no se envía; guarda solo el botón "Guardar rutina". -->
    <form class="tarjeta" @submit.prevent @keydown.enter="alPresionarIntro">
      <label class="campo">
        <span>Nombre</span>
        <input v-model="formulario.nombre" type="text" maxlength="50" placeholder="Ej.: Pecho" />
      </label>

      <fieldset class="dias">
        <legend class="suave">Días (opcional)</legend>
        <button
          v-for="dia in DIAS_DE_LA_SEMANA"
          :key="dia"
          class="dias__dia"
          :class="{ 'dias__dia--activo': formulario.dias.includes(dia) }"
          type="button"
          :aria-pressed="formulario.dias.includes(dia)"
          :aria-label="NOMBRES_DE_LOS_DIAS[dia - 1]"
          @click="alternarDia(dia)"
        >
          {{ NOMBRES_DE_LOS_DIAS[dia - 1].slice(0, 2) }}
        </button>
      </fieldset>

      <div v-if="formulario.ejercicios.length > 0" class="editor__ejercicios" :class="{ 'sin-toques': enPausa }">
        <section v-for="(previsto, indice) in formulario.ejercicios" :key="previsto.ejercicio" class="previsto">
          <div class="fila fila--separada">
            <div>
              <strong>{{ indice + 1 }}. {{ previsto.nombre }}</strong>
              <span v-if="cualidadDe(previsto)" class="previsto__cualidad">{{ cualidadDe(previsto) }}</span>
              <p class="suave">
                {{ previsto.grupo }}<template v-if="previsto.control === 'tiempo'"> · {{ DE_TIEMPO[previsto.gana] }}</template>
              </p>
              <!-- RF-008-01, 02: el récord a la vista, y si la referencia ya subió con él. -->
              <p v-if="recordDe(previsto)" class="previsto__record">
                {{ textoDeRecord(recordDe(previsto)) }}<span v-if="previsto.subioConRecord"> · subió con tu récord</span>
              </p>
            </div>
            <div class="fila">
              <button class="boton boton--texto" type="button" :aria-label="`Subir ${previsto.nombre}`" :disabled="indice === 0" @click="mover(indice, -1)">↑</button>
              <button
                class="boton boton--texto"
                type="button"
                :aria-label="`Bajar ${previsto.nombre}`"
                :disabled="indice === formulario.ejercicios.length - 1"
                @click="mover(indice, 1)"
              >
                ↓
              </button>
              <button class="boton boton--texto" type="button" :aria-label="`Quitar ${previsto.nombre}`" @click="quitar(indice)">✕</button>
            </div>
          </div>
          <div class="previsto__valores">
            <PasoNumerico v-model="previsto.series" etiqueta="series" :paso="1" :minimo="1" :maximo="10" />
            <!-- RF-011-04: por tiempo, tiempo con −5 s / +5 s y distancia opcional en lugar de reps. -->
            <template v-if="previsto.control === 'tiempo'">
              <PasoNumerico v-model="previsto.tiempo" etiqueta="s" nombre="segundos" :paso="5" :minimo="1" :maximo="3600" decimales />
              <PasoNumerico v-model="previsto.distancia" etiqueta="m" nombre="metros" :paso="50" :minimo="50" :maximo="50000" />
            </template>
            <PasoNumerico v-else v-model="previsto.reps" etiqueta="reps" :paso="1" :minimo="1" :maximo="100" />
            <PasoNumerico v-model="previsto.peso" etiqueta="kg" :paso="0.5" :minimo="0" :maximo="500" decimales />
          </div>
        </section>
      </div>

      <div v-if="quitado" class="deshacer editor__deshacer" role="status">
        <span>{{ quitado.previsto.nombre }}, quitado</span>
        <button class="boton boton--texto" type="button" @click="deshacer">Deshacer</button>
      </div>

      <div class="tarjeta">
        <BuscadorDeEjercicio
          v-model="nombreNuevo"
          :opciones="opcionesDelCatalogo"
          etiqueta="Agregar ejercicio"
          placeholder="Busca en tu catálogo"
          @elegir="elegirSugerencia"
          @keydown.enter="alPresionarIntroEnElBuscador"
        />
        <label v-if="nombreNuevo.trim() && !delCatalogo" class="campo">
          <span>Es nuevo: elige su grupo muscular</span>
          <select v-model="grupoNuevo">
            <option value="" disabled>Elige uno</option>
            <option v-for="grupo in estado.catalogo.grupos" :key="grupo.id" :value="grupo.id">{{ grupo.nombre }}</option>
          </select>
        </label>
        <button class="boton" type="button" :disabled="!nombreNuevo.trim()" @click="agregarEjercicio">Agregar</button>
        <p class="suave editor__agregado" role="status">{{ agregado }}</p>
      </div>

      <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>

      <button class="boton boton--principal boton--ancho" type="button" :disabled="guardando" @click="guardar">
        {{ guardando ? 'Guardando…' : 'Guardar rutina' }}
      </button>
    </form>

    <Pregunta
      v-if="salida.preguntando"
      titulo="¿Descartar los cambios de esta rutina?"
      quedarse="Seguir editando"
      perder="Descartar"
      @quedarse="seguirEditando"
      @perder="descartarYSalir"
    />
  </main>
</template>

<style scoped>
/* Siempre presente, para que el lector de pantalla anuncie el cambio; vacío no ocupa espacio. */
.editor__agregado:empty {
  margin-top: calc(-1 * var(--espacio-3));
}

.editor__ejercicios {
  display: grid;
  gap: var(--espacio-3);
}

/* La rutina puede ser más alta que la pantalla: flota sobre la barra, siempre a la
   vista. Al final de la página cabe debajo de "Guardar rutina", sin taparlo. */
.editor__deshacer {
  position: fixed;
  left: var(--espacio-4);
  right: var(--espacio-4);
  bottom: var(--sobre-la-barra);
  z-index: 5;
  max-width: 32rem;
  margin: 0 auto;
  box-shadow: var(--sombra-flotante);
}

.dias {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  /* RNF-007-02: 7 botones de 44 con 8 de aire no caben en 375 px: van en 4 + 3. */
  grid-template-columns: repeat(4, minmax(var(--tamano-toque), 1fr));
  gap: var(--espacio-2);
}

.dias legend {
  margin-bottom: var(--espacio-2);
}

.dias__dia {
  min-height: var(--tamano-toque);
  border: 1px solid var(--linea);
  border-radius: var(--radio);
  background: var(--superficie);
  cursor: pointer;
  touch-action: manipulation;
}

.dias__dia--activo {
  background: var(--acento);
  border-color: var(--acento);
  color: var(--sobre-acento);
  font-weight: 600;
}

.previsto {
  display: grid;
  gap: var(--espacio-2);
  padding-bottom: var(--espacio-3);
  border-bottom: 1px solid var(--linea);
}

.previsto__cualidad {
  display: inline-block;
  margin-left: var(--espacio-2);
  padding: 1px 8px;
  border: 1px solid var(--linea);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--tinta-suave);
  vertical-align: 2px;
}

.previsto__record {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 600;
  color: var(--tinta);
}

.previsto__valores {
  display: grid;
  /* Cada control unido necesita 132 px (tres partes de 44): si no caben tres en
     una fila, pasan a dos renglones en vez de recortar el "+" (RNF-007-02). */
  grid-template-columns: repeat(auto-fit, minmax(calc(3 * var(--tamano-toque)), 1fr));
  gap: var(--espacio-2);
}
</style>
