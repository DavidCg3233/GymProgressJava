<script setup>
// Progreso (T-004-13 · RF-004-04, 05, 06, 11, 12 · RNF-004-02, 03).
// Lo calcula el servidor: sin conexión se avisa y se puede reintentar.
import { computed, onMounted, ref } from 'vue'

import Encabezado from '../componentes/Encabezado.vue'
import Esqueleto from '../componentes/Esqueleto.vue'
import Explicacion from '../componentes/Explicacion.vue'
import Icono from '../componentes/Icono.vue'
import { cargarProgreso, fijarMeta, mensajeDeProgreso } from '../estado/progreso.js'
import { EXPLICACIONES } from '../progreso/explicaciones.js'
import { META_MAXIMA, META_MINIMA } from '../reglas/progreso.js'
import Evolucion from './Evolucion.vue'
import PesoCorporal from './PesoCorporal.vue'

const emit = defineEmits(['volver'])

// T-003-10 y plan 003, 4.4: dos pestañas. La elegida se recuerda en el celular,
// para que quien entra a pesarse vuelva directo a Peso. Es una preferencia, no un dato personal.
const CLAVE_DE_PESTANA = 'gymprogress.pestana-de-progreso'
function leerPestana() {
  try {
    return localStorage.getItem(CLAVE_DE_PESTANA) === 'peso' ? 'peso' : 'entrenamiento'
  } catch {
    return 'entrenamiento'
  }
}
const pestana = ref(leerPestana())
function elegirPestana(valor) {
  pestana.value = valor
  try {
    localStorage.setItem(CLAVE_DE_PESTANA, valor)
  } catch {
    // Sin almacenamiento la pestaña simplemente no se recuerda.
  }
}

const datos = ref(null)
const error = ref('')
const errorDeMeta = ref('')
const ejercicio = ref(null) // el récord tocado: abre su evolución (RF-004-09)

const opcionesDeMeta = Array.from({ length: META_MAXIMA - META_MINIMA + 1 }, (_, n) => n + META_MINIMA)

const formatoCorto = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const fecha = (dia) => formatoCorto.format(new Date(`${dia}T12:00:00`))
const kg = (valor) => `${String(valor).replace('.', ',')} kg`

const estaSemana = computed(() => datos.value?.semanas.at(-1)?.sesiones ?? 0)
const mayorSemana = computed(() =>
  Math.max(1, datos.value?.meta ?? 0, ...(datos.value?.semanas ?? []).map((semana) => semana.sesiones)),
)
const mayorGrupo = computed(() => Math.max(1, ...(datos.value?.grupos ?? []).map((grupo) => grupo.series)))

async function cargar() {
  error.value = ''
  try {
    datos.value = await cargarProgreso()
  } catch (fallo) {
    error.value = mensajeDeProgreso(fallo)
  }
}

async function cambiarMeta(evento) {
  errorDeMeta.value = ''
  const valor = evento.target.value === '' ? null : Number(evento.target.value)
  try {
    await fijarMeta(valor)
    await cargar()
  } catch (fallo) {
    errorDeMeta.value = mensajeDeProgreso(fallo)
    evento.target.value = datos.value?.meta ?? ''
  }
}

onMounted(cargar)
</script>

<template>
  <Evolucion v-if="ejercicio" :clave="ejercicio.clave" :nombre="ejercicio.nombre" @volver="ejercicio = null" />

  <main v-else class="pantalla">
    <!-- T-007-12: sin botón "Inicio": la barra de abajo lleva a todas partes. -->
    <Encabezado titulo="Progreso" />

    <!-- T-007-23: control segmentado como el del iPhone; la marca se desliza a la pestaña elegida. -->
    <div class="pestanas" :class="{ 'pestanas--segunda': pestana === 'peso' }" role="tablist" aria-label="Qué progreso ver">
      <span class="pestanas__marca" aria-hidden="true" />
      <button
        v-for="opcion in [
          { valor: 'entrenamiento', texto: 'Entrenamiento' },
          { valor: 'peso', texto: 'Peso' },
        ]"
        :key="opcion.valor"
        class="pestanas__pestana"
        :class="{ 'pestanas__pestana--activa': pestana === opcion.valor }"
        type="button"
        role="tab"
        :aria-selected="pestana === opcion.valor"
        @click="elegirPestana(opcion.valor)"
      >
        {{ opcion.texto }}
      </button>
    </div>

    <PesoCorporal v-if="pestana === 'peso'" />

    <!-- RNF-004-02 -->
    <template v-else-if="error">
      <p class="mensaje mensaje--error" role="alert">{{ error }}</p>
      <button class="boton boton--ancho" type="button" @click="cargar">Reintentar</button>
    </template>

    <Esqueleto v-else-if="!datos" forma="progreso" />

    <!-- RF-004-12: sin sesiones, una invitación y nada más. -->
    <section v-else-if="datos.vacio" class="tarjeta al-llegar">
      <h2>Aún no hay nada que medir</h2>
      <p>Registra tu primera sesión y aquí verás tus récords, tus semanas y tus grupos musculares.</p>
      <button class="boton boton--principal boton--ancho" type="button" @click="emit('volver')">Ir a entrenar</button>
    </section>

    <template v-else>
      <!-- RF-004-05 y 11 -->
      <section class="tarjeta al-llegar">
        <header class="fila fila--separada">
          <h2>Esta semana</h2>
          <Explicacion :texto="EXPLICACIONES.semana" />
        </header>
        <p class="cifra">
          <template v-if="datos.meta">{{ estaSemana }} de {{ datos.meta }} esta semana</template>
          <template v-else>{{ estaSemana }} {{ estaSemana === 1 ? 'sesión' : 'sesiones' }} esta semana</template>
        </p>

        <div class="fila">
          <label class="campo meta">
            <span>Meta semanal</span>
            <select :value="datos.meta ?? ''" @change="cambiarMeta">
              <option value="">Sin meta</option>
              <option v-for="opcion in opcionesDeMeta" :key="opcion" :value="opcion">
                {{ opcion }} {{ opcion === 1 ? 'sesión' : 'sesiones' }}
              </option>
            </select>
          </label>
          <Explicacion :texto="EXPLICACIONES.meta" />
        </div>
        <p v-if="errorDeMeta" class="mensaje mensaje--error" role="alert">{{ errorDeMeta }}</p>

        <ol class="semanas" aria-label="Sesiones de las últimas 12 semanas">
          <li
            v-for="(semana, indice) in datos.semanas"
            :key="semana.inicio"
            class="semanas__semana"
            :style="{ '--orden': indice }"
            :class="{ 'semanas__semana--cumple': semana.cumple }"
            :aria-label="`Semana del ${fecha(semana.inicio)}: ${semana.sesiones}${semana.cumple ? ', cumplió la meta' : ''}`"
          >
            <span class="semanas__cifra">{{ semana.sesiones || '' }}</span>
            <span class="semanas__barra" :style="{ height: `${(semana.sesiones / mayorSemana) * 100}%` }" />
          </li>
        </ol>
        <p class="fila fila--separada suave semanas__pie">
          <span>{{ fecha(datos.semanas[0].inicio) }}</span>
          <span v-if="datos.meta" class="leyenda"><span class="leyenda__muestra" aria-hidden="true" /> cumplió la meta</span>
          <span>esta semana</span>
        </p>
      </section>

      <!-- RF-004-06 -->
      <section class="tarjeta al-llegar">
        <header class="fila fila--separada">
          <h2>Series por grupo esta semana</h2>
          <Explicacion :texto="EXPLICACIONES.grupos" />
        </header>
        <ul class="grupos">
          <li v-for="(grupo, indice) in datos.grupos" :key="grupo.nombre" class="grupos__grupo" :style="{ '--orden': indice }">
            <span>{{ grupo.nombre }}</span>
            <span class="grupos__barra"><span :style="{ width: `${(grupo.series / mayorGrupo) * 100}%` }" /></span>
            <strong>{{ grupo.series }}</strong>
          </li>
        </ul>
      </section>

      <!-- RF-004-04: tocar un récord abre su gráfica (RF-004-09). -->
      <section class="tarjeta al-llegar">
        <header class="fila fila--separada">
          <h2>Récords</h2>
          <Explicacion :texto="EXPLICACIONES.records" />
        </header>
        <button v-for="record in datos.records" :key="record.clave" class="record" type="button" @click="ejercicio = record">
          <span class="record__nombre">{{ record.nombre }}</span>
          <span class="record__valor">
            <strong>{{ record.peso_corporal ? 'peso corporal' : kg(record.peso) }} × {{ record.reps }}</strong>
            <span class="suave"> · {{ fecha(record.fecha) }}</span>
          </span>
          <Icono class="record__ir" nombre="derecha" :tamano="18" />
        </button>
      </section>
    </template>
  </main>
</template>

<style scoped>
.pestanas {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 2px;
  border-radius: var(--radio);
  background: var(--superficie-2);
}

/* La marca de la pestaña elegida: se desliza en vez de saltar (DESIGN.md, sección 7). */
.pestanas__marca {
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

.pestanas--segunda .pestanas__marca {
  transform: translateX(100%);
}

.pestanas__pestana {
  position: relative;
  /* 44 de alto cada pestaña (RNF-007-02); el riel mide 48 con su aire. */
  min-height: var(--tamano-toque);
  border: 0;
  background: none;
  color: var(--tinta-suave);
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color var(--duracion) ease;
}

.pestanas__pestana--activa {
  color: var(--tinta);
  font-weight: 600;
}

/* La explicación de un indicador baja a su propia línea (RNF-004-03). */
.tarjeta > header,
.fila {
  flex-wrap: wrap;
}

.leyenda {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.leyenda__muestra {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: linear-gradient(180deg, var(--plata-alto), var(--plata));
}

.cifra {
  margin: 0;
  /* T-007-30: las cifras grandes van en la letra de la marca. */
  font-family: var(--fuente-marca);
  font-size: 28px;
  line-height: 32px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.meta {
  flex: 1;
}

.semanas {
  list-style: none;
  margin: 0;
  padding: 0;
  height: 7rem;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--espacio-1);
  align-items: end;
}

.semanas__semana {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 2px;
}

.semanas__cifra {
  font-size: 0.75rem;
  color: var(--tinta-suave);
  /* El número aparece cuando su barra ya llegó: nunca flota sobre una barra vacía. */
  animation: al-llegar 240ms ease backwards;
  animation-delay: calc(380ms + var(--orden) * 28ms);
}

.semanas__barra {
  width: 100%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background: var(--linea);
  /* T-007-27 · El momento de Progreso: las 12 semanas crecen desde la base, una tras
   * otra, de la más vieja a esta semana. Solo al llegar los datos; cambiar la meta no lo repite. */
  transform-origin: bottom;
  animation: crecer-barra 560ms var(--curva) backwards;
  animation-delay: calc(var(--orden) * 28ms);
}

@keyframes crecer-barra {
  from {
    transform: scaleY(0);
  }
}

/* T-007-28: la semana cumplida es de metal, iluminada desde arriba. */
.semanas__semana--cumple .semanas__barra {
  background: linear-gradient(180deg, var(--plata-alto), var(--plata));
}

.semanas__semana:last-child .semanas__cifra {
  color: var(--tinta);
  font-weight: 700;
}

.semanas__pie {
  margin: 0;
  font-size: 0.75rem;
}

.grupos {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--espacio-2);
}

.grupos__grupo {
  display: grid;
  grid-template-columns: 6.5rem 1fr 2rem;
  align-items: center;
  gap: var(--espacio-2);
}

.grupos__grupo strong {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* Barras finas y en tinta suave: el número de la derecha es lo que se lee. */
.grupos__barra {
  height: 6px;
  border-radius: 3px;
  background: var(--superficie-2);
  overflow: hidden;
}

.grupos__barra span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--tinta-suave);
  /* T-007-27: crecen desde la izquierda, después de las semanas. */
  transform-origin: left;
  animation: crecer-grupo 560ms var(--curva) backwards;
  animation-delay: calc(200ms + var(--orden) * 40ms);
}

@keyframes crecer-grupo {
  from {
    transform: scaleX(0);
  }
}

.record {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px var(--espacio-2);
  align-items: center;
  min-height: var(--tamano-toque);
  padding: var(--espacio-2) 0;
  border: 0;
  border-top: var(--grueso-linea) solid var(--linea);
  background: none;
  color: var(--tinta);
  text-align: left;
  font: inherit;
  cursor: pointer;
}

.record__nombre,
.record__valor {
  grid-column: 1;
}

.record__ir {
  grid-column: 2;
  grid-row: 1 / span 2;
  color: var(--tinta-suave);
}

.record__valor strong {
  font-variant-numeric: tabular-nums;
}
</style>
