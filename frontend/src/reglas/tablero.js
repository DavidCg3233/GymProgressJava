// Cuentas de presentación del tablero (spec 009 · plan 009, sección 3).
// Las cuentas de negocio las hace el servidor (backend/reglas/tablero.py):
// aquí solo dónde va el marcador del IMC y cómo se escribe cada número.

import { textoDeDistancia, textoDeTiempo } from './series.js'

// RN-009-09: la barra es lineal, de 15 a 45.
export const IMC_MINIMO = 15
export const IMC_MAXIMO = 45

// RN-009-08: límites de las 6 categorías de la OMS.
export const CORTES_DEL_IMC = [18.5, 25, 30, 35, 40]
const NOMBRES_DEL_IMC = ['Bajo peso', 'Normal', 'Sobrepeso', 'Obesidad I', 'Obesidad II', 'Obesidad III']

/** RN-009-09: % del ancho de la barra; fuera de la escala, pegado al borde (CA-009-11c). */
export function posicionEnLaBarra(imc) {
  const posicion = ((imc - IMC_MINIMO) / (IMC_MAXIMO - IMC_MINIMO)) * 100
  return Math.min(100, Math.max(0, posicion))
}

/** Los 6 tramos, con su inicio y su ancho en % de la barra. */
export function tramosDelImc() {
  const bordes = [IMC_MINIMO, ...CORTES_DEL_IMC, IMC_MAXIMO]
  return NOMBRES_DEL_IMC.map((nombre, indice) => {
    const desde = bordes[indice]
    const hasta = bordes[indice + 1]
    const inicio = posicionEnLaBarra(desde)
    return { nombre, desde, hasta, inicio, ancho: posicionEnLaBarra(hasta) - inicio }
  })
}

// Siempre con punto de miles ("2.580"), como en Colombia; la coma para el decimal.
const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1, useGrouping: 'always' })

/** RN-009-02: "2.580 kg", "37,5 kg". */
export const textoDeKilos = (kilos) => `${numero.format(kilos)} kg`

/** RN-009-03: con signo; el menos es el signo tipográfico, no un guion. */
export function textoDeCambio(cambio) {
  if (cambio > 0) return `+${numero.format(cambio)} %`
  if (cambio < 0) return `−${numero.format(-cambio)} %`
  return '0 %'
}

/**
 * RN-009-06: "+2,5 kg" si subió el peso; "+2 reps" si subieron las repeticiones.
 * Spec 011: "+15 s" si subió el tiempo; "−0,4 s" si bajó (gana menos tiempo).
 */
export function textoDeMejora({ tipo, valor }) {
  if (tipo === 'kg') return `+${textoDeKilos(valor)}`
  if (tipo === 's') return `${valor < 0 ? '−' : '+'}${numero.format(Math.abs(valor))} s`
  return `+${valor} ${valor === 1 ? 'rep' : 'reps'}`
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "30 nov": corto y sin el "de" que pone el formato del sistema. */
export const fechaCorta = (fecha) => `${fecha.getDate()} ${MESES[fecha.getMonth()]}`

/** RNF-009-02: "Actualizado hoy a las 7:40", "ayer a las 21:05" o "el 28 nov a las 18:00". */
export function textoDeActualizado(momento, ahora = new Date()) {
  const cuando = new Date(momento)
  const hora = `${cuando.getHours()}:${String(cuando.getMinutes()).padStart(2, '0')}`
  const dias = Math.round((medianoche(ahora) - medianoche(cuando)) / 86_400_000)
  const dia = dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : `el ${fechaCorta(cuando)}`
  return `Actualizado ${dia} a las ${hora}`
}

const medianoche = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime()

// --- T-009-17: el mapa de constancia (RF-009-05, RN-009-05) -------------------

const DIAS_DEL_MAPA = 12 * 7

/** "2026-12-02" como fecha local (sin pasar por UTC, que la correría un día). */
const fechaDe = (iso) => {
  const [anio, mes, dia] = iso.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}
const isoDe = (fecha) =>
  `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`

/**
 * Los 84 cuadritos del mapa, de lunes a domingo, desde `desde` (un lunes).
 * Cada uno: `entrenado`, `libre` o `futuro` (aún no llega: no se pinta).
 */
export function diasDelMapa(desde, hoy, entrenados) {
  const marcados = new Set(entrenados)
  const inicio = fechaDe(desde)
  return Array.from({ length: DIAS_DEL_MAPA }, (_, indice) => {
    const fecha = isoDe(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + indice))
    const estado = fecha > hoy ? 'futuro' : marcados.has(fecha) ? 'entrenado' : 'libre'
    return { fecha, estado }
  })
}

// --- T-009-18: el volumen por semana (RF-009-06) ------------------------------

/** Alto de cada barra en %, frente a la semana más alta. */
export function alturasDeVolumen(volumenes) {
  const mayor = Math.max(0, ...volumenes)
  return volumenes.map((volumen) => (mayor === 0 ? 0 : Math.round((volumen / mayor) * 100)))
}

/** "2026-11-30" → "30 nov". */
export const fechaCortaDe = (iso) => fechaCorta(fechaDe(iso))

// --- T-009-20 a 22: récords, fuerza y peso ------------------------------------

const unDecimal = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** RN-009-08: el IMC siempre con un decimal ("25,0"), como en la tabla de la spec. */
export const textoDeImc = (valor) => unDecimal.format(valor)

/** RF-009-10: el peso corporal con un decimal, como en Peso corporal: "76,0 kg". */
export const textoDePeso = (kilos) => `${unDecimal.format(kilos)} kg`

/** RN-009-11: "−0,5 kg", "+1,2 kg" o "Sin cambio"; sin registro anterior, nada. */
export function textoDeCambioDePeso(cambio) {
  if (!cambio) return ''
  if (cambio.direccion === 'igual') return 'Sin cambio'
  return `${cambio.direccion === 'bajo' ? '−' : '+'}${unDecimal.format(cambio.kg)} kg`
}

/** Una serie como se lee en el gimnasio: "37,5 × 5"; en peso corporal, "12 reps". */
export function textoDeSerie({ peso, reps, tiempo, distancia }) {
  if (tiempo === null || tiempo === undefined) {
    return peso > 0 ? `${numero.format(peso)} × ${reps}` : `${reps} reps`
  }
  // RN-011-12: "100 m · 13,8 s", "40 s · 10 kg".
  const partes = [distancia ? textoDeDistancia(distancia) : '', textoDeTiempo(Math.round(tiempo * 10))]
  return [...partes, peso > 0 ? textoDeKilos(peso) : ''].filter(Boolean).join(' · ')
}

/** El nombre del tramo en el que cae un IMC (para marcarlo en la barra). */
export function tramoDelImc(valor) {
  const indice = CORTES_DEL_IMC.filter((corte) => valor >= corte).length
  return NOMBRES_DEL_IMC[indice]
}
