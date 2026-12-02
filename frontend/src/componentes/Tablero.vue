<script setup>
// El tablero del Inicio (T-009-15 · spec 009 · plan 009, sección 4.1).
//
// Va debajo de las opciones de entrenar y nunca las hace esperar (RNF-009-01):
// se pide al montarse, aparte del arranque, y mientras llega se ve su silueta.
// Sin señal muestra lo último guardado con su hora y nunca un error (RNF-009-02).
import { onMounted } from 'vue'

import { cargarTablero, tablero } from '../estado/tablero.js'
import { EXPLICACIONES } from '../progreso/explicaciones.js'
import { textoDeActualizado } from '../reglas/tablero.js'
import BarrasDeGrupos from './BarrasDeGrupos.vue'
import BarrasDeVolumen from './BarrasDeVolumen.vue'
import CifrasDeLaSemana from './CifrasDeLaSemana.vue'
import Esqueleto from './Esqueleto.vue'
import Explicacion from './Explicacion.vue'
import FuerzaEstimada from './FuerzaEstimada.vue'
import MapaDeConstancia from './MapaDeConstancia.vue'
import RecordsRecientes from './RecordsRecientes.vue'
import TarjetaDePeso from './TarjetaDePeso.vue'

onMounted(cargarTablero)
</script>

<template>
  <section class="seccion tablero" aria-labelledby="titulo-del-tablero">
    <h2 id="titulo-del-tablero" class="etiqueta">Tu progreso</h2>

    <Esqueleto v-if="!tablero.datos && tablero.cargando" forma="tablero" />

    <!-- RF-009-13: sin sesiones terminadas, una invitación y nada más: sin gráficas, ceros ni racha. -->
    <p v-else-if="tablero.datos?.vacio" class="grupo tablero__aviso">
      Termina tu primera sesión y aquí verás tu racha, tu constancia y tus récords.
    </p>

    <template v-else-if="tablero.datos">
      <p v-if="tablero.sinConexion" class="tablero__actualizado suave">
        {{ textoDeActualizado(tablero.actualizado, new Date()) }}
      </p>
      <!-- Las tarjetas, en el orden de RF-009-02. -->
      <div class="tablero__tarjetas">
        <CifrasDeLaSemana :racha="tablero.datos.racha" :semana="tablero.datos.semana" />

        <section class="tarjeta" aria-labelledby="titulo-constancia">
          <header class="tablero__titulo">
            <h3 id="titulo-constancia">Constancia</h3>
            <span class="suave">Últimas 12 semanas</span>
          </header>
          <MapaDeConstancia
            :desde="tablero.datos.constancia.desde"
            :hoy="tablero.datos.hoy"
            :dias-entrenados="tablero.datos.constancia.dias_entrenados"
          />
        </section>

        <section class="tarjeta" aria-labelledby="titulo-volumen">
          <header class="tablero__titulo">
            <h3 id="titulo-volumen">Volumen por semana</h3>
            <span class="suave">kg</span>
          </header>
          <BarrasDeVolumen :semanas="tablero.datos.volumen_por_semana" />
        </section>

        <section class="tarjeta" aria-labelledby="titulo-grupos">
          <header class="tablero__titulo">
            <h3 id="titulo-grupos">Series por grupo esta semana</h3>
          </header>
          <BarrasDeGrupos :grupos="tablero.datos.grupos" />
        </section>
        <section class="tarjeta" aria-labelledby="titulo-records">
          <header class="tablero__titulo">
            <h3 id="titulo-records">Récords recientes</h3>
            <span class="suave">30 días</span>
          </header>
          <RecordsRecientes :records="tablero.datos.records" />
        </section>

        <section class="tarjeta" aria-labelledby="titulo-fuerza">
          <header class="tablero__titulo">
            <h3 id="titulo-fuerza">Fuerza estimada</h3>
            <Explicacion :texto="EXPLICACIONES.fuerza" />
          </header>
          <FuerzaEstimada :fuerza="tablero.datos.fuerza" />
        </section>

        <section class="tarjeta" aria-labelledby="titulo-peso">
          <header class="tablero__titulo">
            <h3 id="titulo-peso">Peso</h3>
          </header>
          <TarjetaDePeso :peso="tablero.datos.peso" />
        </section>
      </div>
    </template>

    <!-- Sin señal y sin nada guardado: un aviso tranquilo, nunca una pantalla de error. -->
    <p v-else-if="tablero.sinConexion" class="grupo tablero__aviso suave">
      Sin conexión. Tu progreso aparecerá cuando vuelva la señal.
    </p>

    <p v-else-if="tablero.error" class="mensaje mensaje--error" role="alert">{{ tablero.error }}</p>
  </section>
</template>

<style scoped>
.tablero__tarjetas {
  display: grid;
  gap: var(--espacio-3);
}

.tablero__titulo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--espacio-2);
}

.tablero__titulo span {
  font-size: 13px;
}

.tablero__aviso {
  padding: var(--espacio-4);
}

.tablero__actualizado {
  margin: 0 var(--espacio-1);
  font-size: 13px;
  line-height: 18px;
}
</style>
