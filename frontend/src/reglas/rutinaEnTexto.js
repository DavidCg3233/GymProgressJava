// Una rutina escrita como texto (spec 010, plan 010, sección 4.1).
//
// "Press de banca 4x12 @2 50 kg" = 4 series de 12 repeticiones con 50 kg.
// La línea se lee por partes: primero se quita el "@", después se busca
// "series x reps", y lo que queda a la izquierda es el nombre y a la derecha el
// peso. Así un nombre puede llevar números ("Press 45 grados 4x10").
//
// Espejo de backend/reglas/rutina_en_texto.py, con la misma tabla de pruebas.
// El servidor vuelve a leer el texto al guardar: esta copia da la vista previa.

import { claveDeEjercicio, validarNombreDeEjercicio } from './ejercicios.js'
import { ErrorDeValidacion } from './errores.js'
import { SERIES_PREVISTAS_MAXIMAS, SERIES_PREVISTAS_MINIMAS, validarSeriesPrevistas } from './rutinas.js'
import { REPETICIONES_MAXIMAS, REPETICIONES_MINIMAS, validarPeso, validarRepeticiones } from './series.js'

// RN-010-04: "@2" (RIR) o "@8" (RPE), en cualquier lugar de la línea.
const ARROBA = /@\s*\d+(?:[.,]\d+)?/g

// RN-010-02, 03 y 09: "4x12", "4 X 12", "4×12", "4*12", y un rango "8-12", "8–12" u "8 a 12".
// Sin "lookbehind": Safari lo admite solo desde iOS 16.4. El primer grupo es lo
// que va justo antes de las series (inicio o algo que no es parte de un número).
const SERIES_X_REPS = /(^|[^\d.,])(\d+)\s*[xX×*]\s*(\d+)(?:\s*[-–]\s*(\d+)|\s+a\s+(\d+))?(?!\d)/g

// RN-010-05: "50", "52,5", "12.5", con "kg" opcional, pegado o no.
const PESO = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i
const PESO_CON_OTRA_UNIDAD = /^\d+(?:[.,]\d+)?\s*[^\d\s]+$/

// Lo que suele separar el nombre de las series: "Press militar - 4x10", "Press militar: 4x10".
const SEPARADORES_AL_FINAL = /[\s\-–:·,]+$/

export const PESO_CORPORAL = 'PC'

/**
 * Lee una línea de ejercicio. Devuelve {nombre, clave, series, reps, peso, error, propuesta}.
 * Si `error` no es null, lo demás puede estar incompleto. `propuesta` es [series, reps]
 * al revés cuando así sí caben (flujo 3c).
 */
export function leerLinea(texto) {
  const linea = texto.replace(ARROBA, ' ')
  const encontradas = [...linea.matchAll(SERIES_X_REPS)]
  if (encontradas.length === 0) {
    return resultado({ error: 'Falta series x reps, como 4x12.' })
  }
  const partes = encontradas.at(-1)
  const inicio = partes.index + partes[1].length
  const fin = partes.index + partes[0].length

  let nombre = linea.slice(0, inicio).trim().replace(SEPARADORES_AL_FINAL, '').split(/\s+/).join(' ')
  try {
    nombre = validarNombreDeEjercicio(nombre)
  } catch (error) {
    return resultado({ nombre, error: mensajeDe(error) })
  }
  const clave = claveDeEjercicio(nombre)

  const series = Number(partes[2])
  const tope = partes[4] ?? partes[5]
  const reps = tope === undefined ? Number(partes[3]) : Math.min(Number(partes[3]), Number(tope))
  try {
    validarSeriesPrevistas(series)
  } catch (error) {
    const propuesta = tope === undefined && caben(reps, series) ? [reps, series] : null
    return resultado({ nombre, clave, error: mensajeDe(error), propuesta })
  }
  try {
    validarRepeticiones(reps)
  } catch (error) {
    return resultado({ nombre, clave, error: mensajeDe(error) })
  }

  try {
    const peso = leerPeso(linea.slice(fin).trim())
    return resultado({ nombre, clave, series, reps, peso })
  } catch (error) {
    return resultado({ nombre, clave, series, reps, error: mensajeDe(error) })
  }
}

/** RN-010-05: sin peso, o "PC", es 0 (peso corporal). */
function leerPeso(texto) {
  if (!texto || texto.toLowerCase() === PESO_CORPORAL.toLowerCase()) {
    return 0
  }
  const numero = PESO.exec(texto)
  if (numero) {
    return validarPeso(numero[1])
  }
  if (PESO_CON_OTRA_UNIDAD.test(texto)) {
    throw new ErrorDeValidacion('peso', 'Solo se admite kg.')
  }
  throw new ErrorDeValidacion('peso', `No entendí el peso «${texto}».`)
}

function caben(series, reps) {
  const seriesCaben = series >= SERIES_PREVISTAS_MINIMAS && series <= SERIES_PREVISTAS_MAXIMAS
  return seriesCaben && reps >= REPETICIONES_MINIMAS && reps <= REPETICIONES_MAXIMAS
}

function resultado({ nombre = '', clave = '', series = null, reps = null, peso = null, error = null, propuesta = null }) {
  return { nombre, clave, series, reps, peso, error, propuesta }
}

function mensajeDe(error) {
  if (error instanceof ErrorDeValidacion) {
    return error.mensaje
  }
  throw error
}
