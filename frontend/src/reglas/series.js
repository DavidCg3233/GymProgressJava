// Reglas de una serie: peso y repeticiones (spec 006, RF-006-24); tiempo y distancia (spec 011).
//
// Estas reglas también existen en el servidor (backend/reglas/series.py), que
// es el único en el que se confía. Esta copia responde al instante y sin señal.

import { ErrorDeValidacion } from './errores.js'

// RN-006-02 y RN-006-03: de 0 a 500 kg en múltiplos de 0,5; 0 es peso corporal.
export const PESO_MINIMO = 0
export const PESO_MAXIMO = 500
export const PASO_DE_PESO = 0.5

// RN-006-04: entero de 1 a 100.
export const REPETICIONES_MINIMAS = 1
export const REPETICIONES_MAXIMAS = 100

const CAMPO_PESO = 'peso'
const CAMPO_REPS = 'reps'

/** Devuelve el peso como número, o explica por qué no es válido. */
export function validarPeso(valor) {
  if (estaVacio(valor)) {
    throw new ErrorDeValidacion(CAMPO_PESO, 'Escribe el peso.')
  }

  const peso = aNumero(valor)
  if (peso === null) {
    throw new ErrorDeValidacion(CAMPO_PESO, 'El peso debe ser un número.')
  }
  if (peso < PESO_MINIMO || peso > PESO_MAXIMO) {
    throw new ErrorDeValidacion(CAMPO_PESO, 'El peso debe estar entre 0 y 500 kg.')
  }
  if (!esMultiploDelPaso(peso)) {
    throw new ErrorDeValidacion(CAMPO_PESO, 'El peso va de a 0,5 kg.')
  }
  return peso
}

/** Devuelve las repeticiones como entero, o explica por qué no son válidas. */
export function validarRepeticiones(valor) {
  if (estaVacio(valor)) {
    throw new ErrorDeValidacion(CAMPO_REPS, 'Escribe las repeticiones.')
  }

  const cantidad = aNumero(valor)
  if (cantidad === null || !Number.isInteger(cantidad)) {
    throw new ErrorDeValidacion(CAMPO_REPS, 'Las repeticiones deben ser un número entero.')
  }
  if (cantidad < REPETICIONES_MINIMAS || cantidad > REPETICIONES_MAXIMAS) {
    throw new ErrorDeValidacion(CAMPO_REPS, 'Las repeticiones deben estar entre 1 y 100.')
  }
  return cantidad
}

function estaVacio(valor) {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '')
}

/** Convierte a número. Devuelve null si no es un número finito. */
function aNumero(valor) {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null
  }
  if (typeof valor !== 'string') {
    return null
  }
  // Number('30kg') da NaN, a diferencia de parseFloat, que devolvería 30.
  const numero = Number(valor.trim().replace(',', '.'))
  return Number.isFinite(numero) ? numero : null
}

/**
 * Un múltiplo de 0,5 multiplicado por 2 da un entero exacto. Así se evita el
 * operador de resto con decimales, que falla por la imprecisión de la coma flotante.
 */
function esMultiploDelPaso(peso) {
  return Number.isInteger(peso / PASO_DE_PESO)
}

// --- Tiempo y distancia (spec 011 · RN-011-04, 05) ------------------------------
// El tiempo se guarda en décimas de segundo, como entero: 13,8 s = 138. Así se
// compara exacto, sin errores de redondeo, igual en Python y en JavaScript.

// RN-011-04: de 1 s a 60 min, con una décima.
export const TIEMPO_MINIMO = 10
export const TIEMPO_MAXIMO = 36000

// RN-011-05: de 1 m a 50 km, en metros enteros.
export const DISTANCIA_MINIMA = 1
export const DISTANCIA_MAXIMA = 50000

const CAMPO_TIEMPO = 'tiempo'
const CAMPO_DISTANCIA = 'distancia'
const RANGO_DE_TIEMPO = 'El tiempo debe estar entre 1 s y 60 min.'
const FORMATO_DE_TIEMPO = 'Escribe el tiempo como 45, 13,8 o 1:30.'
// "1:30" o "1:30,5": minutos, y segundos de dos cifras (00 a 59).
const MINUTOS_Y_SEGUNDOS = /^(\d+):([0-5]\d(?:[.,]\d+)?)$/

/** Recibe segundos ("13,8", 45) y los devuelve en décimas, o explica por qué no sirven. */
export function validarTiempo(valor) {
  if (estaVacio(valor)) {
    throw new ErrorDeValidacion(CAMPO_TIEMPO, 'Escribe el tiempo.')
  }

  const segundos = aNumero(valor)
  if (segundos === null) {
    throw new ErrorDeValidacion(CAMPO_TIEMPO, 'El tiempo debe ser un número.')
  }
  // 13.8 * 10 da 138.00000000000003: se redondea a 9 cifras antes de mirar si es entero.
  const decimas = Math.round(segundos * 10 * 1e9) / 1e9
  if (decimas < TIEMPO_MINIMO || decimas > TIEMPO_MAXIMO) {
    throw new ErrorDeValidacion(CAMPO_TIEMPO, RANGO_DE_TIEMPO)
  }
  if (!Number.isInteger(decimas)) {
    throw new ErrorDeValidacion(CAMPO_TIEMPO, 'El tiempo admite una sola décima.')
  }
  return decimas
}

/** Lee el tiempo como se escribe en la sesión: "45", "13,8", "1:30" o "1:30,5". */
export function leerTiempo(texto) {
  const limpio = texto.trim()
  if (!limpio.includes(':')) {
    return validarTiempo(limpio)
  }
  const partes = MINUTOS_Y_SEGUNDOS.exec(limpio)
  if (partes === null) {
    throw new ErrorDeValidacion(CAMPO_TIEMPO, FORMATO_DE_TIEMPO)
  }
  // En décimas, para sumar sin coma flotante: 1:30,5 = 600 + 305.
  const decimasDeSegundos = Math.round(Number(partes[2].replace(',', '.')) * 10)
  return validarTiempo((Number(partes[1]) * 600 + decimasDeSegundos) / 10)
}

/** RN-011-04: "45 s" y "13,8 s" bajo el minuto; "1:30" y "1:30,5" desde el minuto. */
export function textoDeTiempo(decimas) {
  if (decimas < 600) {
    return `${conDecima(decimas)} s`
  }
  const minutos = Math.floor(decimas / 600)
  const resto = decimas % 600
  return `${minutos}:${resto < 100 ? '0' : ''}${conDecima(resto)}`
}

/** Devuelve los metros, o null si no hay distancia (es opcional). */
export function validarDistancia(valor) {
  if (estaVacio(valor)) {
    return null
  }
  const metros = aNumero(valor)
  if (metros === null || !Number.isInteger(metros)) {
    throw new ErrorDeValidacion(CAMPO_DISTANCIA, 'La distancia va en metros enteros.')
  }
  if (metros < DISTANCIA_MINIMA || metros > DISTANCIA_MAXIMA) {
    throw new ErrorDeValidacion(CAMPO_DISTANCIA, 'La distancia debe estar entre 1 m y 50 km.')
  }
  return metros
}

/** RN-011-05: "100 m" bajo el kilómetro; "1 km" y "1,5 km" desde el kilómetro. */
export function textoDeDistancia(metros) {
  if (metros < 1000) {
    return `${metros} m`
  }
  const kilometros = `${Math.floor(metros / 1000)},${String(metros % 1000).padStart(3, '0')}`.replace(/0+$/, '').replace(/,$/, '')
  return `${kilometros} km`
}

/**
 * Lo previsto o lo hecho de un ejercicio, como lo trae la API (tiempo en segundos).
 * Por reps: "70 kg × 6" o "peso corporal × 12" (spec 008). Por tiempo (CA-011-04a):
 * "13,8 s · 100 m" o "45 s · 10 kg"; la distancia y el peso solo si los hay.
 */
export function textoDeMedida({ peso, reps, tiempo = null, distancia = null }) {
  const kilos = `${String(peso).replace('.', ',')} kg`
  if (tiempo === null || tiempo === undefined) {
    return `${peso === 0 ? 'peso corporal' : kilos} × ${reps}`
  }
  const partes = [textoDeTiempo(Math.round(tiempo * 10))]
  if (distancia !== null && distancia !== undefined) {
    partes.push(textoDeDistancia(distancia))
  }
  if (peso > 0) {
    partes.push(kilos)
  }
  return partes.join(' · ')
}

/**
 * Las series confirmadas de un ejercicio, seguidas. La barra separa series; el
 * punto, las medidas de una. Los espacios dentro de una serie no se parten.
 */
export function textoDeSeries(series) {
  return series
    .filter((serie) => serie.confirmada)
    .map((serie) => textoDeMedida(serie).replaceAll(' ', '\u00a0'))
    .join(' / ')
}

/**
 * HU-011-03 y CA-011-06a: "Récord: 75 s", "Récord: 100 m en 13,8 s" o
 * "Récord: 40 s con 10 kg". Por reps, como siempre: "Récord: 70 kg × 6".
 */
export function textoDeRecord(record) {
  if (record.tiempo === null || record.tiempo === undefined) {
    return `Récord: ${textoDeMedida(record)}`
  }
  const tiempo = textoDeTiempo(Math.round(record.tiempo * 10))
  const base = record.distancia ? `${textoDeDistancia(record.distancia)} en ${tiempo}` : tiempo
  return `Récord: ${base}${record.peso > 0 ? ` con ${String(record.peso).replace('.', ',')} kg` : ''}`
}

/** 138 → "13,8"; 450 → "45": la décima solo si la hay. */
function conDecima(decimas) {
  const enteros = Math.floor(decimas / 10)
  const decima = decimas % 10
  return decima ? `${enteros},${decima}` : String(enteros)
}

/**
 * Un valor escrito en pantalla, para comparar: "53,0" es 53, "1:30" es 90 y vacío es
 * null. Lo que no se entiende queda como se escribió. No valida.
 */
export function valorEscrito(campo, escrito) {
  const texto = String(escrito ?? '').trim()
  if (texto === '') {
    return null
  }
  if (campo === 'tiempo' && texto.includes(':')) {
    try {
      return leerTiempo(texto) / 10
    } catch {
      return texto
    }
  }
  const numero = Number(texto.replace(',', '.'))
  return Number.isNaN(numero) ? texto : numero
}
