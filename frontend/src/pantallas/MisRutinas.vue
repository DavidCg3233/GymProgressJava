<script setup>
// Mis rutinas (T-002-14 · RF-002-01, 06, 21 · RNF-USA-04).
import { ref } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import EstadoDeSincronizacion from '../componentes/EstadoDeSincronizacion.vue'
import { compartirTexto } from '../datos/compartir.js'
import { duplicarRutina, eliminarRutina } from '../estado/rutinas.js'
import { empezarSesionDesdeRutina, estado } from '../estado/sesion.js'
import { escribirRutina } from '../reglas/rutinaEnTexto.js'
import { NOMBRES_DE_LOS_DIAS } from '../reglas/rutinas.js'

const emit = defineEmits(['volver', 'editar', 'sesion', 'catalogo', 'importar'])

const error = ref('')
const confirmandoEliminar = ref(null)
const ocupado = ref(false)
// Spec 010: la rutina que se acaba de copiar muestra "Copiado" un momento.
const copiada = ref(null)
let temporizador = null

const dias = (rutina) =>
  rutina.dias.length === 0 ? 'Sin día' : rutina.dias.map((dia) => NOMBRES_DE_LOS_DIAS[dia - 1].slice(0, 3)).join(' · ')

function mensajeDe(fallo) {
  return fallo.sinConexion ? 'Para cambiar tus rutinas necesitas conexión.' : fallo.mensaje
}

async function intentar(accion) {
  error.value = ''
  ocupado.value = true
  try {
    await accion()
  } catch (fallo) {
    error.value = mensajeDe(fallo)
  } finally {
    ocupado.value = false
  }
}

function empezar(rutina) {
  error.value = ''
  try {
    // Funciona sin señal: usa la rutina guardada en el celular.
    empezarSesionDesdeRutina(rutina)
    emit('sesion')
  } catch (fallo) {
    error.value = fallo.mensaje
  }
}

/**
 * RF-010-06: sin red, desde lo que hay en el celular. Se llama directo desde el
 * toque, sin esperar nada antes: si no, Safari no abre la hoja de compartir.
 */
async function compartir(rutina) {
  error.value = ''
  const resultado = await compartirTexto(escribirRutina(rutina))
  if (resultado === 'fallo') {
    error.value = 'No se pudo compartir ni copiar la rutina.'
  } else if (resultado === 'copiado') {
    copiada.value = rutina.id
    clearTimeout(temporizador)
    temporizador = setTimeout(() => (copiada.value = null), 2000)
  }
}

function eliminar(rutina) {
  return intentar(async () => {
    await eliminarRutina(rutina.id)
    confirmandoEliminar.value = null
  })
}
</script>

<template>
  <main class="pantalla">
    <!-- T-007-13: sin botón "Inicio": la barra de abajo lleva a todas partes. -->
    <Encabezado titulo="Mis rutinas">
      <template #accion>
        <button class="boton boton--texto" type="button" @click="emit('catalogo')">Catálogo</button>
      </template>
    </Encabezado>

    <EstadoDeSincronizacion />
    <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>

    <p v-if="estado.rutinas.length === 0" class="suave">
      Aún no tienes rutinas. Crea la primera para empezar tus sesiones con los ejercicios ya listos.
    </p>

    <!-- T-007-22: nombre y "Empezar" en una línea; las acciones de la rutina debajo, separadas
         por una línea fina. Tres botones negros grandes competían entre sí: ahora "Empezar" es
         secundario y "Eliminar" va en rojo, como pide DESIGN.md para el peligro. -->
    <section v-for="rutina in estado.rutinas" :key="rutina.id" class="tarjeta rutina">
      <header class="rutina__cabeza">
        <div class="rutina__textos">
          <h2>{{ rutina.nombre }}</h2>
          <p class="suave">
            {{ dias(rutina) }} · {{ rutina.ejercicios.length }} {{ rutina.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios' }}
          </p>
        </div>
        <button
          class="boton boton--secundario rutina__empezar"
          type="button"
          :disabled="Boolean(estado.sesion)"
          @click="empezar(rutina)"
        >
          Empezar
        </button>
      </header>

      <!-- RNF-USA-04: eliminar no se puede deshacer. -->
      <div v-if="confirmandoEliminar === rutina.id" class="rutina__pie rutina__confirmar">
        <p>¿Eliminar "{{ rutina.nombre }}"? Tus sesiones pasadas con esta rutina se conservan.</p>
        <div class="fila">
          <button class="boton boton--peligro" type="button" :disabled="ocupado" @click="eliminar(rutina)">Sí, eliminar</button>
          <button class="boton boton--texto" type="button" @click="confirmandoEliminar = null">Cancelar</button>
        </div>
      </div>
      <div v-else class="rutina__pie fila fila--separada">
        <button class="boton boton--texto" type="button" @click="emit('editar', rutina.id)">Editar</button>
        <button class="boton boton--texto" type="button" :disabled="ocupado" @click="intentar(() => duplicarRutina(rutina.id))">
          Duplicar
        </button>
        <!-- Spec 010: el nombre accesible empieza por lo que se lee (WCAG 2.5.3). -->
        <button class="boton boton--texto" type="button" aria-label="Compartir como texto" @click="compartir(rutina)">
          {{ copiada === rutina.id ? 'Copiado' : 'Compartir' }}
        </button>
        <button class="boton boton--peligro" type="button" @click="confirmandoEliminar = rutina.id">Eliminar</button>
      </div>
    </section>

    <p class="solo-lector" role="status">{{ copiada ? 'Rutina copiada.' : '' }}</p>

    <p v-if="estado.sesion" class="suave">Tienes una sesión en curso: termínala para empezar otra.</p>

    <div class="fila nuevas">
      <button class="boton" type="button" @click="emit('editar', null)">+ Nueva rutina</button>
      <button class="boton" type="button" @click="emit('importar')">Importar de texto</button>
    </div>
  </main>
</template>

<style scoped>
.rutina {
  gap: 0;
  padding-bottom: var(--espacio-1);
}

.rutina__cabeza {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espacio-3);
  padding-bottom: var(--espacio-3);
}

.rutina__textos {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.rutina__empezar {
  flex: none;
  padding: 0 var(--espacio-5);
}

.rutina__pie {
  margin: 0 calc(-1 * var(--espacio-2));
  padding-top: var(--espacio-1);
  border-top: var(--grueso-linea) solid var(--linea);
}

.rutina__pie .boton {
  font-size: 15px;
}

/* Spec 010: los dos caben en una línea a 375 px, sin partir el texto. */
.nuevas > .boton {
  flex: 1;
  padding: 0 var(--espacio-3);
  white-space: nowrap;
}

.rutina__confirmar {
  display: grid;
  gap: var(--espacio-2);
  padding: var(--espacio-3) var(--espacio-2) 0;
}
</style>
