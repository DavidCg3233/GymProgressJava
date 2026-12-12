// Reglas de progreso que el celular necesita sin señal (spec 004, plan 004 sección 5).
// Espejo parcial de backend/reglas/progreso.py: el resto lo calcula el servidor.

import { ErrorDeValidacion } from './errores.js'

// RN-004-08.
export const META_MINIMA = 1
export const META_MAXIMA = 14

const dosCifras = (numero) => String(numero).padStart(2, '0')

/** Día del calendario en el reloj del celular, como "2026-11-15". */
export function fechaLocal(momento) {
  return `${momento.getFullYear()}-${dosCifras(momento.getMonth() + 1)}-${dosCifras(momento.getDate())}`
}

/** RN-004-02: el lunes de la semana de `dia` ("AAAA-MM-DD"). */
export function inicioDeSemana(dia) {
  const [anio, mes, numero] = dia.split('-').map(Number)
  const fecha = new Date(anio, mes - 1, numero)
  const diasDesdeElLunes = (fecha.getDay() + 6) % 7
  fecha.setDate(fecha.getDate() - diasDesdeElLunes)
  return fechaLocal(fecha)
}

/** RN-004-08: una semana cumple si llegó a la meta. Sin meta no se juzga. */
export function cumple(sesiones, meta) {
  return meta === null ? null : sesiones >= meta
}

/** RN-004-08: entero de 1 a 14, o null para no tener meta. */
export function validarMeta(valor) {
  if (valor === null) {
    return null
  }
  if (!Number.isInteger(valor) || valor < META_MINIMA || valor > META_MAXIMA) {
    throw new ErrorDeValidacion('meta', `La meta va de ${META_MINIMA} a ${META_MAXIMA} sesiones por semana.`)
  }
  return valor
}

/** RF-004-10: ids de las rutinas hechas hoy. Una lista de otro día ya no vale (plan 004, 4.5). */
export function rutinasHechasHoy(hechas, hoy) {
  return hechas?.fecha === hoy ? hechas.rutinas : []
}

// --- Spec 008: el récord manda ------------------------------------------------

/**
 * Spec 011, plan 4.1: lo que se compara para saber cuál serie es mejor (más es mejor).
 * `gana` es el del ejercicio: vacío es por reps (lo de siempre); "mas" o
 * "menos" es por tiempo.
 * - Reps (RN-004-03): más peso, y con el mismo peso, más reps.
 * - Gana más tiempo (RN-011-08): más peso, y con el mismo peso, más tiempo.
 * - Gana menos tiempo (RN-011-09): solo el tiempo, el menor. El peso no cuenta;
 *   la distancia la separa quien llama (un récord por distancia).
 */
export function medida(serie, gana) {
  if (gana === 'menos') {
    return [-serie.tiempo]
  }
  if (gana === 'mas') {
    return [serie.peso, serie.tiempo]
  }
  return [serie.peso, serie.reps]
}

/** Compara dos medidas por orden, como las tuplas de Python: 1 si `a` es mayor, -1 si es menor. */
function comparar(a, b) {
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      return a[i] > b[i] ? 1 : -1
    }
  }
  return 0
}

/**
 * RN-008-02: más peso supera, sin importar las reps; con el mismo peso, más reps.
 * Empatar no es superar. Sin récord anterior, cualquier serie lo supera.
 * Por tiempo, según `medida` (RN-011-08 y 09).
 */
export function supera(nueva, anterior, gana) {
  if (!anterior) {
    return true
  }
  return comparar(medida(nueva, gana), medida(anterior, gana)) > 0
}

/** RN-004-03 y RN-008-01: la serie que supera a todas; en empate, la primera (la más antigua). */
export function mejorSerie(series, gana) {
  return series.reduce((mejor, serie) => (supera(serie, mejor, gana) ? serie : mejor), null)
}

/** La distancia como clave del récord: "100", o "" sin distancia (viaja así en el JSON). */
export function claveDeDistancia(distancia) {
  return distancia === null || distancia === undefined ? '' : String(distancia)
}

/**
 * RN-011-09: si gana menos tiempo, un récord por distancia ({"100": serie});
 * si no, el récord de siempre (una serie, o null).
 */
export function recordsDe(series, gana) {
  if (gana !== 'menos') {
    return mejorSerie(series, gana)
  }
  const porDistancia = {}
  for (const serie of series) {
    const clave = claveDeDistancia(serie.distancia)
    porDistancia[clave] = supera(serie, porDistancia[clave], gana) ? serie : porDistancia[clave]
  }
  return porDistancia
}

/**
 * RN-011-09 y 10: el récord que le toca a lo previsto. Si gana menos tiempo,
 * el de su misma distancia; si no, el único que hay.
 */
export function recordDe(records, previsto, gana) {
  if (gana === 'menos') {
    return records?.[claveDeDistancia(previsto.distancia)] ?? null
  }
  return records ?? null
}

/**
 * RN-008-03: lo previsto en la rutina, reemplazado por el récord solo si lo supera.
 * No cambia lo guardado: se calcula al mostrar (RN-008-04). Por tiempo
 * (RN-011-10), lo que se reemplaza es el tiempo en lugar de las reps.
 */
export function referencia(previsto, record, gana) {
  const delRecord = Boolean(record) && supera(record, previsto, gana)
  const fuente = delRecord ? record : previsto
  if (gana === 'mas' || gana === 'menos') {
    return { peso: fuente.peso, tiempo: fuente.tiempo, delRecord }
  }
  return { peso: fuente.peso, reps: fuente.reps, delRecord }
}
