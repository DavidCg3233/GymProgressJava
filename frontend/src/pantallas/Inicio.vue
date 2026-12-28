<script setup>
// Pantalla de inicio: lo primero es empezar o continuar la sesión (RNF-006-03).
// Orden de la spec 009 (RF-009-01, 02): continuar → rutinas de hoy → sesión libre (siempre)
// → tablero → últimas sesiones. Lo de entrenar sale de lo guardado en el celular y no
// espera al tablero (RNF-004-01, RNF-009-01).
import { computed, ref } from 'vue'

import Correcciones from '../componentes/Correcciones.vue'
import Encabezado from '../componentes/Encabezado.vue'
import EstadoDeSincronizacion from '../componentes/EstadoDeSincronizacion.vue'
import GuardarComoRutina from '../componentes/GuardarComoRutina.vue'
import Icono from '../componentes/Icono.vue'
import MenuDeCuenta from '../componentes/MenuDeCuenta.vue'
import Tablero from '../componentes/Tablero.vue'
import { acceso } from '../estado/acceso.js'
import { cerrarAvisoDeCorrecciones, empezarSesionDesdeRutina, empezarSesionLibre, estado } from '../estado/sesion.js'
import { fechaLocal, rutinasHechasHoy } from '../reglas/progreso.js'
import { textoDeMedida } from '../reglas/series.js'

// Las demás secciones se abren desde la barra inferior (RF-007-01).
const emit = defineEmits(['sesion', 'contrasena', 'rutinas', 'detalle'])

// RF-004-01 y RN-004-11: rutinas que tienen marcado hoy (1 = lunes ... 7 = domingo).
const ahora = new Date()
const hoy = ((ahora.getDay() + 6) % 7) + 1
const rutinasDeHoy = computed(() => estado.rutinas.filter((rutina) => rutina.dias.includes(hoy)))
// RF-004-10.
const hechas = computed(() => rutinasHechasHoy(estado.hechasHoy, fechaLocal(ahora)))

const formatoDeFecha = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })
const fecha = (iso) => formatoDeFecha.format(new Date(iso))

function empezarRutina(rutina) {
  error.value = ''
  try {
    empezarSesionDesdeRutina(rutina)
    emit('sesion')
  } catch (fallo) {
    error.value = fallo.mensaje
  }
}

const error = ref('')
// RF-008-06, 07: guardar la sesión que se acaba de terminar como rutina.
const guardandoComoRutina = ref(false)

const formatoDeHoy = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
const textoDeHoy = (() => {
  const texto = formatoDeHoy.format(ahora)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
})()

function empezar() {
  error.value = ''
  try {
    empezarSesionLibre()
    emit('sesion')
  } catch (fallo) {
    error.value = fallo.mensaje
  }
}
</script>

<template>
  <main class="pantalla">
    <Encabezado :titulo="`Hola, ${acceso.cuenta.nombre}`" :subtitulo="textoDeHoy">
      <template #accion>
        <!-- RF-007-07 -->
        <MenuDeCuenta @contrasena="emit('contrasena')" />
      </template>
    </Encabezado>

    <!-- RF-012-04: se queda hasta que lo cierras; lo confirmado antes no cambió. -->
    <section v-if="estado.correccionesPerdidas.length > 0" class="tarjeta" role="status">
      <Correcciones
        titulo="Tu sesión se cerró a las 2 horas. Estas correcciones no entraron:"
        :lista="estado.correccionesPerdidas"
      />
      <button class="boton boton--secundario boton--ancho" type="button" @click="cerrarAvisoDeCorrecciones">Entendido</button>
    </section>

    <!-- RF-006-07: resumen de la sesión que se acaba de terminar. -->
    <section v-if="estado.resumen" class="seccion" role="status">
      <h2 class="etiqueta">Sesión guardada</h2>
      <ul class="grupo">
        <li class="grupo__fila">
          <strong>{{ estado.resumen.nombre }}</strong>
          <span class="grupo__detalle">
            {{ estado.resumen.ejercicios.length }} {{ estado.resumen.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios' }}
          </span>
        </li>
        <li v-for="ejercicio in estado.resumen.ejercicios" :key="ejercicio.id" class="grupo__fila">
          <span class="grupo__texto">
            <span>{{ ejercicio.nombre }}</span>
            <span class="suave numeros">
              {{ ejercicio.series.filter((serie) => serie.confirmada).map((serie) => (serie.tiempo === null || serie.tiempo === undefined ? `${String(serie.peso).replace('.', ',')} × ${serie.reps}` : textoDeMedida(serie))).join(' · ') }}
            </span>
          </span>
        </li>
      </ul>
      <button v-if="!guardandoComoRutina" class="boton boton--secundario boton--ancho" type="button" @click="guardandoComoRutina = true">
        Guardar como rutina
      </button>
    </section>

    <GuardarComoRutina
      v-if="estado.resumen && guardandoComoRutina"
      :id-sesion="estado.resumen.id"
      :nombre-sugerido="estado.resumen.nombre"
      @cerrar="guardandoComoRutina = false"
    />

    <EstadoDeSincronizacion />
    <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>

    <!-- RF-004-02 / RF-006-02: si hay una sesión en curso, lo primero es continuarla. -->
    <button v-if="estado.sesion" class="boton boton--principal boton--ancho" type="button" @click="emit('sesion')">
      Continuar sesión{{ estado.sesion.nombre ? `: ${estado.sesion.nombre}` : '' }}
    </button>

    <template v-else>
      <!-- RF-004-01 y 10: las rutinas de hoy primero; la ya hecha queda marcada. -->
      <section v-if="rutinasDeHoy.length > 0" class="seccion">
        <h2 class="etiqueta">Hoy toca</h2>
        <div v-for="rutina in rutinasDeHoy" :key="rutina.id" class="grupo inicio__hoy inicio__hoy--toca">
          <div class="inicio__rutina">
            <strong class="inicio__nombre">{{ rutina.nombre }}</strong>
            <span class="suave">
              {{ rutina.ejercicios.length }} {{ rutina.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios' }}
            </span>
            <span v-if="hechas.includes(rutina.id)" class="logrado inicio__hecha">
              <Icono nombre="palomita" :tamano="14" :grosor="2.5" />
              Hecha hoy
            </span>
          </div>
          <button
            class="boton boton--ancho"
            :class="hechas.includes(rutina.id) ? 'boton--secundario' : 'boton--principal'"
            type="button"
            @click="empezarRutina(rutina)"
          >
            {{ hechas.includes(rutina.id) ? `Repetir ${rutina.nombre}` : `Empezar ${rutina.nombre}` }}
          </button>
        </div>
      </section>

      <!-- RF-004-03: sin rutina hoy, elegir cualquiera o ir libre. -->
      <section v-else class="seccion">
        <h2 class="etiqueta">Hoy</h2>
        <div class="grupo inicio__hoy">
          <p>Hoy no tienes rutina asignada.</p>
          <button v-if="estado.rutinas.length > 0" class="boton boton--secundario boton--ancho" type="button" @click="emit('rutinas')">
            Elegir una rutina
          </button>
        </div>
      </section>

      <button class="boton boton--ancho" :class="{ 'boton--principal': rutinasDeHoy.length === 0 }" type="button" @click="empezar">
        Empezar sesión libre
      </button>
    </template>

    <!-- RF-009-02: el tablero, debajo de lo de entrenar y también con una sesión en curso. -->
    <Tablero @detalle="emit('detalle', $event)" />

    <!-- RF-004-07: las 3 últimas sesiones terminadas. -->
    <section v-if="estado.recientes.length > 0" class="seccion">
      <h2 class="etiqueta">Últimas sesiones</h2>
      <ul class="grupo">
        <li v-for="reciente in estado.recientes" :key="reciente.id" class="grupo__fila">
          <span>{{ reciente.nombre || 'Sesión libre' }}</span>
          <span class="grupo__detalle">{{ fecha(reciente.inicio) }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.inicio__hoy {
  display: grid;
  gap: var(--espacio-4);
  padding: var(--espacio-5) var(--espacio-4) var(--espacio-4);
}

/* T-007-26: lo que toca hoy es lo único con luz propia en el Inicio: un reflejo metálico desde
 * la esquina de arriba y el borde de arriba más marcado (T-007-28). Lo demás queda en blanco y negro. */
.inicio__hoy--toca {
  background:
    radial-gradient(130% 100% at 100% 0, var(--luz-marca), transparent 62%) padding-box,
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    linear-gradient(180deg, var(--borde-marca), var(--borde-abajo) 55%) border-box;
}

.inicio__rutina {
  display: grid;
  gap: var(--espacio-1);
}

/* Lo que toca hoy es lo más grande del Inicio después del saludo. */
.inicio__nombre {
  /* T-007-30: la letra de la marca, como los títulos. */
  font-family: var(--fuente-marca);
  font-size: 28px;
  line-height: 32px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.inicio__hecha {
  display: inline-flex;
  align-items: center;
  gap: var(--espacio-1);
}
</style>
