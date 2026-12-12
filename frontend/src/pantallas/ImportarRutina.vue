<script setup>
// Importar una rutina escrita como texto (T-010-09 · spec 010).
// RF-010-01, 03, 04 · flujos 3a a 3e · RNF-010-01, 03.
//
// La vista previa se arma en el celular (reglas/rutinaEnTexto.js) y no guarda
// nada. Cada corrección de un toque cambia el texto, porque al guardar el
// servidor lo vuelve a leer. Todo se pinta como texto, nunca como HTML.
import { computed, nextTick, reactive, ref } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import Segmentado from '../componentes/Segmentado.vue'
import { importarRutina } from '../estado/rutinas.js'
import { estado } from '../estado/sesion.js'
import { claveDeEjercicio } from '../reglas/ejercicios.js'
import { ejerciciosNuevos, errorDeTipo, nombreRepetido, puedeGuardar } from '../reglas/importar.js'
import { textoDeRecord } from '../reglas/series.js'
import { textoDeSerie } from '../reglas/tablero.js'
import { aceptarPropuesta, cambiarNombre, LARGO_MAXIMO_DEL_TEXTO, leerRutina } from '../reglas/rutinaEnTexto.js'
import { NOMBRES_DE_LOS_DIAS } from '../reglas/rutinas.js'

const emit = defineEmits(['listo', 'cancelar'])

// Plan 010, 4.2: el mismo id en cada intento, así un reintento no crea dos rutinas.
const id = crypto.randomUUID()

const texto = ref('')
const revisado = ref(false)
const grupos = reactive({})
// Spec 011 (RN-011-13): el "Gana" de cada ejercicio nuevo por tiempo.
const ganas = reactive({})
const GANAS = [
  { valor: 'mas', texto: 'Más tiempo' },
  { valor: 'menos', texto: 'Menos tiempo' },
]
const nombreNuevo = ref('')
const error = ref('')
const guardando = ref(false)
const titulo = ref(null)

const EJEMPLO = 'Pecho y tríceps\nDías: lunes, jueves\nPress de banca 4x12 50 kg\nFondos 3x10 PC'
const largo = computed(() => texto.value.length.toLocaleString('es-CO'))
const largoMaximo = LARGO_MAXIMO_DEL_TEXTO.toLocaleString('es-CO')

// Después de "Revisar", la vista previa sigue al texto.
const lectura = computed(() => (revisado.value ? leerRutina(texto.value) : null))
const nuevos = computed(() => (lectura.value ? ejerciciosNuevos(lectura.value, estado.catalogo.ejercicios) : []))
const clavesNuevas = computed(() => new Set(nuevos.value.map((nuevo) => nuevo.clave)))
const errorDeLaFila = (fila) => fila.error ?? errorDeTipo(fila, estado.catalogo.ejercicios)
// "3 series × 12 reps · 50 kg"; por tiempo, "6 series × 100 m · 15 s".
const medidaDe = (fila) =>
  fila.tiempo === null
    ? `${fila.series} series × ${fila.reps} reps · ${kg(fila.peso)}`
    : `${fila.series} series × ${textoDeSerie({ ...fila, tiempo: fila.tiempo / 10 })}`
const repetido = computed(() => Boolean(lectura.value) && nombreRepetido(lectura.value.nombre, estado.rutinas))
const listo = computed(
  () =>
    Boolean(lectura.value) &&
    puedeGuardar(lectura.value, { rutinas: estado.rutinas, ejercicios: estado.catalogo.ejercicios, grupos, ganas }),
)

const dias = (lista) => (lista.length === 0 ? 'Sin día' : lista.map((dia) => NOMBRES_DE_LOS_DIAS[dia - 1]).join(' · '))
const kg = (peso) => (peso === 0 ? 'peso corporal' : `${String(peso).replace('.', ',')} kg`)
const recordDe = (clave) => estado.records[clave] ?? null
const enLinea = (numero, mensaje) => (numero ? `Línea ${numero} · ${mensaje}` : mensaje)

async function revisar() {
  error.value = ''
  revisado.value = true
  // Lleva la vista a la vista previa: en el iPhone queda debajo del teclado.
  await nextTick()
  titulo.value?.focus()
}

function aceptar(fila) {
  texto.value = aceptarPropuesta(texto.value, fila)
}

function usarNombre() {
  const nombre = nombreNuevo.value.trim()
  if (nombre) {
    texto.value = cambiarNombre(texto.value, lectura.value.lineaDelNombre, nombre)
    nombreNuevo.value = ''
  }
}

async function guardar() {
  if (!listo.value || guardando.value) {
    return
  }
  error.value = ''
  guardando.value = true
  try {
    // Solo los grupos de los ejercicios nuevos que siguen en el texto.
    const elegidos = Object.fromEntries(nuevos.value.map((nuevo) => [nuevo.clave, grupos[nuevo.clave]]))
    const ganan = Object.fromEntries(nuevos.value.filter((nuevo) => nuevo.porTiempo).map((nuevo) => [nuevo.clave, ganas[nuevo.clave]]))
    const rutina = await importarRutina({ id, texto: texto.value, grupos: elegidos, ganas: ganan })
    emit('listo', rutina.id)
  } catch (fallo) {
    // Flujo 3e: sin señal se avisa y el texto se queda donde está.
    error.value = fallo.sinConexion
      ? 'Para guardar la rutina necesitas conexión. Tu texto sigue aquí.'
      : enLinea(fallo.datos?.linea, fallo.mensaje)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <main class="pantalla">
    <Encabezado titulo="Importar rutina" atras="Rutinas" @atras="emit('cancelar')" />

    <form class="tarjeta" @submit.prevent="revisar">
      <label class="campo">
        <span>Pega tu rutina: el nombre arriba y un ejercicio por línea</span>
        <textarea
          v-model="texto"
          rows="8"
          :placeholder="EJEMPLO"
          autocapitalize="sentences"
          spellcheck="false"
          aria-describedby="importar-largo"
        ></textarea>
      </label>
      <p id="importar-largo" class="suave importar__largo" :class="{ 'mensaje--error': texto.length > LARGO_MAXIMO_DEL_TEXTO }">
        {{ largo }} / {{ largoMaximo }} caracteres
      </p>
      <button v-if="!revisado" class="boton boton--secundario boton--ancho" type="submit" :disabled="!texto.trim()">
        Revisar
      </button>
    </form>

    <section v-if="lectura" class="tarjeta previa" aria-labelledby="importar-titulo">
      <p class="etiqueta">Vista previa</p>
      <h2 id="importar-titulo" ref="titulo" tabindex="-1">{{ lectura.nombre || 'Sin nombre' }}</h2>
      <p class="suave">{{ dias(lectura.dias) }}</p>

      <!-- Flujo 3d: el nombre ya existe; se cambia aquí y se reescribe en el texto. -->
      <div v-if="repetido" class="previa__nombre">
        <p class="mensaje mensaje--error">Ya tienes una rutina con ese nombre. Ponle otro:</p>
        <div class="fila">
          <label class="campo previa__campo">
            <span class="solo-lector">Nombre nuevo de la rutina</span>
            <input v-model="nombreNuevo" type="text" maxlength="50" @keydown.enter.prevent="usarNombre" />
          </label>
          <button class="boton" type="button" :disabled="!nombreNuevo.trim()" @click="usarNombre">Cambiar</button>
        </div>
      </div>

      <ul v-if="lectura.errores.length > 0" class="previa__errores">
        <li v-for="(fallo, indice) in lectura.errores" :key="indice" class="mensaje mensaje--error">
          {{ enLinea(fallo.numero, fallo.mensaje) }}
        </li>
      </ul>

      <ol class="previa__filas">
        <li v-for="fila in lectura.filas" :key="fila.numero" class="previa__fila">
          <template v-if="errorDeLaFila(fila)">
            <p class="mensaje mensaje--error">{{ enLinea(fila.numero, errorDeLaFila(fila)) }}</p>
            <!-- Flujo 3c: "12x4" casi siempre era "4x12". -->
            <button v-if="fila.propuesta" class="boton boton--secundario previa__propuesta" type="button" @click="aceptar(fila)">
              ¿{{ fila.propuesta[0] }} series de {{ fila.propuesta[1] }}?
            </button>
          </template>
          <template v-else>
            <div class="fila fila--separada">
              <p class="previa__ejercicio">{{ fila.nombre }}</p>
              <span v-if="clavesNuevas.has(fila.clave)" class="previa__nuevo">
                {{ fila.tiempo === null ? 'Nuevo' : 'Nuevo, por tiempo' }}
              </span>
            </div>
            <p class="suave">{{ medidaDe(fila) }}</p>
            <!-- Si gana menos tiempo hay un récord por distancia: aquí solo el de por reps o gana más. -->
            <p v-if="recordDe(fila.clave)?.peso !== undefined" class="suave">{{ textoDeRecord(recordDe(fila.clave)) }}</p>
            <!-- Flujo 3a: un ejercicio nuevo necesita su grupo (RN-002-08). -->
            <label v-if="clavesNuevas.has(fila.clave)" class="campo">
              <span>Grupo muscular de {{ fila.nombre }}</span>
              <select v-model="grupos[fila.clave]">
                <option :value="undefined" disabled>Elige uno</option>
                <option v-for="grupo in estado.catalogo.grupos" :key="grupo.id" :value="grupo.id">{{ grupo.nombre }}</option>
              </select>
            </label>
            <!-- RN-011-13: un nuevo por tiempo pregunta "Gana". -->
            <div v-if="clavesNuevas.has(fila.clave) && fila.tiempo !== null" class="campo">
              <span>¿Qué gana en {{ fila.nombre }}?</span>
              <Segmentado v-model="ganas[fila.clave]" :opciones="GANAS" :etiqueta="`Qué gana en ${fila.nombre}`" />
            </div>
          </template>
        </li>
      </ol>
    </section>

    <template v-if="lectura">
      <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>
      <button class="boton boton--principal boton--ancho" type="button" :disabled="!listo || guardando" @click="guardar">
        {{ guardando ? 'Guardando…' : 'Guardar rutina' }}
      </button>
    </template>
  </main>
</template>

<style scoped>
.importar__largo {
  font-size: 13px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.previa {
  gap: var(--espacio-2);
}

.previa h2:focus {
  outline: none;
}

.previa__nombre {
  display: grid;
  gap: var(--espacio-2);
}

.previa__campo {
  flex: 1;
}

.previa__errores {
  display: grid;
  gap: var(--espacio-1);
  padding: 0;
  list-style: none;
}

.previa__filas {
  display: grid;
  padding: 0;
  margin: var(--espacio-2) 0 0;
  list-style: none;
}

.previa__fila {
  display: grid;
  gap: var(--espacio-1);
  padding: var(--espacio-3) 0;
  border-top: var(--grueso-linea) solid var(--linea);
}

.previa__ejercicio {
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}

.previa__nuevo {
  flex: none;
  font-size: 13px;
  font-weight: 600;
  color: var(--acento);
}

.previa__propuesta {
  justify-self: start;
}
</style>
