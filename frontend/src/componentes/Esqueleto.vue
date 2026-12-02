<script setup>
// Lo que se ve mientras llegan los datos (T-007-25 · DESIGN.md, sección 5).
// Tiene la silueta de lo que viene, para que nada salte cuando llega.
// Aparece solo si la espera pasa de 200 ms: lo que carga rápido no parpadea.
defineProps({
  // inicio · tablero · progreso · peso · grafica · lista
  forma: { type: String, default: 'lista' },
})

// Alturas de las 12 barras de la semana: no son datos, solo la silueta.
const BARRAS = [30, 55, 40, 70, 45, 80, 60, 35, 75, 50, 65, 90]
// T-009-15: las 8 semanas de volumen del tablero.
const BARRAS_DEL_TABLERO = [50, 0, 70, 65, 75, 35, 85, 45]
</script>

<template>
  <div class="esqueleto" role="status">
    <span class="solo-lector">Cargando…</span>

    <div class="esqueleto__cuerpo" aria-hidden="true">
      <!-- Inicio: saludo, lo que toca hoy, sesión libre y últimas sesiones. -->
      <template v-if="forma === 'inicio'">
        <div class="esqueleto__pila">
          <span class="esqueleto__bloque ancho-62 alto-32" />
          <span class="esqueleto__bloque ancho-42 alto-15" />
        </div>
        <div class="esqueleto__pila">
          <span class="esqueleto__bloque esqueleto__etiqueta ancho-22" />
          <div class="grupo esqueleto__caja">
            <span class="esqueleto__bloque ancho-55 alto-28" />
            <span class="esqueleto__bloque ancho-30 alto-15" />
            <span class="esqueleto__bloque esqueleto__boton" />
          </div>
        </div>
        <span class="esqueleto__bloque esqueleto__boton esqueleto__boton--suelto" />
        <div class="esqueleto__pila">
          <span class="esqueleto__bloque esqueleto__etiqueta ancho-34" />
          <div class="grupo">
            <div v-for="n in 3" :key="n" class="esqueleto__fila">
              <span class="esqueleto__bloque" :style="{ width: `${48 - n * 6}%` }" />
              <span class="esqueleto__bloque ancho-22 alto-15" />
            </div>
          </div>
        </div>
      </template>

      <!-- Tablero del Inicio (T-009-15): las cifras de la semana, el mapa de constancia y el volumen. -->
      <template v-else-if="forma === 'tablero'">
        <div class="tarjeta">
          <div class="esqueleto__dos">
            <div v-for="n in 4" :key="n" class="esqueleto__pila">
              <span class="esqueleto__bloque ancho-45 alto-13" />
              <span class="esqueleto__bloque ancho-55 alto-28" />
            </div>
          </div>
        </div>
        <div class="tarjeta">
          <span class="esqueleto__bloque ancho-38 alto-15" />
          <div class="esqueleto__mapa">
            <span v-for="n in 84" :key="n" class="esqueleto__cuadro" />
          </div>
        </div>
        <div class="tarjeta">
          <span class="esqueleto__bloque ancho-42 alto-15" />
          <div class="esqueleto__barras esqueleto__barras--ocho">
            <span
              v-for="(alto, indice) in BARRAS_DEL_TABLERO"
              :key="indice"
              class="esqueleto__bloque"
              :style="{ height: `${Math.max(alto, 4)}%` }"
            />
          </div>
        </div>
      </template>

      <!-- Progreso: esta semana con sus barras, series por grupo y récords. -->
      <template v-else-if="forma === 'progreso'">
        <div class="tarjeta">
          <span class="esqueleto__bloque ancho-38 alto-22" />
          <span class="esqueleto__bloque ancho-58 alto-28" />
          <span class="esqueleto__bloque esqueleto__campo" />
          <div class="esqueleto__barras">
            <span v-for="(alto, indice) in BARRAS" :key="indice" class="esqueleto__bloque" :style="{ height: `${alto}%` }" />
          </div>
        </div>
        <div class="tarjeta">
          <span class="esqueleto__bloque ancho-64 alto-22" />
          <div v-for="n in 4" :key="n" class="esqueleto__grupo">
            <span class="esqueleto__bloque alto-15" />
            <span class="esqueleto__bloque" :style="{ width: `${100 - n * 18}%`, height: '6px' }" />
            <span class="esqueleto__bloque alto-15" />
          </div>
        </div>
        <div class="tarjeta">
          <span class="esqueleto__bloque ancho-30 alto-22" />
          <div v-for="n in 3" :key="n" class="esqueleto__pila esqueleto__record">
            <span class="esqueleto__bloque" :style="{ width: `${56 - n * 5}%` }" />
            <span class="esqueleto__bloque ancho-38 alto-15" />
          </div>
        </div>
      </template>

      <!-- Peso: registrar, los tres datos y la gráfica. -->
      <template v-else-if="forma === 'peso'">
        <div class="tarjeta">
          <div class="esqueleto__dos">
            <div v-for="n in 2" :key="n" class="esqueleto__pila">
              <span class="esqueleto__bloque ancho-45 alto-13" />
              <span class="esqueleto__bloque esqueleto__campo" />
            </div>
          </div>
          <span class="esqueleto__bloque esqueleto__boton" />
        </div>
        <div class="tarjeta">
          <div class="esqueleto__tres">
            <div v-for="n in 3" :key="n" class="esqueleto__pila">
              <span class="esqueleto__bloque ancho-55 alto-15" />
              <span class="esqueleto__bloque ancho-80 alto-22" />
            </div>
          </div>
          <span class="esqueleto__bloque esqueleto__lienzo" />
        </div>
      </template>

      <!-- Evolución de un ejercicio: el selector y la gráfica. -->
      <template v-else-if="forma === 'grafica'">
        <div class="tarjeta">
          <span class="esqueleto__bloque esqueleto__campo" />
          <span class="esqueleto__bloque esqueleto__lienzo" />
          <div class="esqueleto__extremos">
            <span class="esqueleto__bloque ancho-28 alto-15" />
            <span class="esqueleto__bloque ancho-28 alto-15" />
          </div>
        </div>
      </template>

      <!-- Una lista de filas de dos renglones, como el Historial. -->
      <div v-else class="grupo">
        <div v-for="n in 6" :key="n" class="esqueleto__fila esqueleto__fila--doble">
          <span class="esqueleto__bloque" :style="{ width: `${62 - (n % 3) * 9}%` }" />
          <span class="esqueleto__bloque" :style="{ width: `${78 - (n % 2) * 14}%`, height: '13px' }" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Entra tarde y sin moverse: si los datos llegan antes de 200 ms, nunca se vio. */
.esqueleto {
  animation: mostrar-esqueleto 240ms ease 200ms backwards;
}

@keyframes mostrar-esqueleto {
  from {
    opacity: 0;
  }
}

.esqueleto__cuerpo {
  display: grid;
  gap: var(--espacio-6);
}

.esqueleto__pila {
  display: grid;
  gap: var(--espacio-2);
}

.esqueleto__caja {
  display: grid;
  gap: var(--espacio-3);
  padding: var(--espacio-5) var(--espacio-4) var(--espacio-4);
}

/* Cada bloque es un renglón de texto o un control que viene. */
.esqueleto__bloque {
  position: relative;
  display: block;
  height: 17px;
  border-radius: 6px;
  background: var(--superficie-2);
  overflow: hidden;
}

/* La luz que pasa por encima: solo transform, así no repinta la pantalla. */
.esqueleto__bloque::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent, var(--brillo), transparent);
  animation: brillar 1.6s ease-in-out 200ms infinite;
}

@keyframes brillar {
  to {
    transform: translateX(100%);
  }
}

/*
 * Medidas de cada renglón (T-007-32). Van en clases y no en el atributo style: la política
 * de contenido de producción ignora los estilos escritos en el HTML. Las que salen
 * de una cuenta (:style) sí se aplican, porque Vue las pone por código.
 */
.ancho-22 { width: 22%; }
.ancho-28 { width: 28%; }
.ancho-30 { width: 30%; }
.ancho-34 { width: 34%; }
.ancho-38 { width: 38%; }
.ancho-42 { width: 42%; }
.ancho-45 { width: 45%; }
.ancho-55 { width: 55%; }
.ancho-58 { width: 58%; }
.ancho-62 { width: 62%; }
.ancho-64 { width: 64%; }
.ancho-80 { width: 80%; }
.alto-13 { height: 13px; }
.alto-15 { height: 15px; }
.alto-22 { height: 22px; }
.alto-28 { height: 28px; }
.alto-32 { height: 32px; }

.esqueleto__etiqueta {
  height: 12px;
  margin-left: var(--espacio-1);
}

.esqueleto__boton {
  width: 100%;
  height: 50px;
  border-radius: var(--radio);
}

.esqueleto__boton--suelto {
  height: var(--tamano-toque);
}

.esqueleto__campo {
  width: 100%;
  height: var(--tamano-toque);
  border-radius: var(--radio);
}

.esqueleto__lienzo {
  width: 100%;
  height: auto;
  aspect-ratio: 300 / 160;
  border-radius: var(--radio);
}

.esqueleto__fila {
  min-height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espacio-3);
  padding: var(--espacio-2) var(--espacio-4);
  border-top: var(--grueso-linea) solid var(--linea);
}

.esqueleto__fila:first-child {
  border-top: 0;
}

.esqueleto__fila--doble {
  display: grid;
  align-content: center;
  gap: 6px;
  min-height: 64px;
}

.esqueleto__barras {
  height: 7rem;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--espacio-1);
  align-items: end;
}

.esqueleto__barras--ocho {
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: var(--espacio-2);
}

/* El mapa de constancia: 12 semanas por 7 días, un cuadrito quieto por día (sin brillo: son 84). */
.esqueleto__mapa {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  gap: 3px;
}

.esqueleto__cuadro {
  aspect-ratio: 1;
  border-radius: 3px;
  background: var(--superficie-2);
}

.esqueleto__barras .esqueleto__bloque {
  border-radius: 4px 4px 0 0;
}

.esqueleto__grupo {
  display: grid;
  grid-template-columns: 6.5rem 1fr 2rem;
  align-items: center;
  gap: var(--espacio-2);
}

.esqueleto__record {
  padding-top: var(--espacio-2);
  border-top: var(--grueso-linea) solid var(--linea);
}

.esqueleto__dos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--espacio-3);
}

.esqueleto__tres {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--espacio-3);
}

.esqueleto__extremos {
  display: flex;
  justify-content: space-between;
}
</style>
