// Reglas de un ejercicio dentro de una sesión (specs 006 y 002).
// Espejo de backend/reglas/ejercicios.py.

import { ErrorDeValidacion } from './errores.js'
import { exigirTexto } from './textos.js'

// RN-002-07 y RN-002-08.
export const LARGO_MAXIMO_NOMBRE_DE_EJERCICIO = 50
export const LARGO_MAXIMO_GRUPO = 30

// RN-006-05.
export const SERIES_MINIMAS = 1
export const SERIES_MAXIMAS = 10

const TILDE_DE_LA_ENIE = '̃'
const MARCAS_DE_ACENTO = /\p{M}/gu

export function validarNombreDeEjercicio(valor) {
  const nombre = exigirTexto(valor, 'nombre').trim()
  if (!nombre) {
    throw new ErrorDeValidacion('nombre', 'Escribe el nombre del ejercicio.')
  }
  if (nombre.length > LARGO_MAXIMO_NOMBRE_DE_EJERCICIO) {
    throw new ErrorDeValidacion('nombre', `El nombre del ejercicio admite máximo ${LARGO_MAXIMO_NOMBRE_DE_EJERCICIO} caracteres.`)
  }
  return nombre
}

export function validarGrupoMuscular(valor) {
  const grupo = exigirTexto(valor, 'grupo').trim()
  if (!grupo) {
    throw new ErrorDeValidacion('grupo', 'Elige el grupo muscular.')
  }
  if (grupo.length > LARGO_MAXIMO_GRUPO) {
    throw new ErrorDeValidacion('grupo', `El grupo muscular admite máximo ${LARGO_MAXIMO_GRUPO} caracteres.`)
  }
  return grupo
}

/**
 * Forma canónica del nombre, para reconocer el mismo ejercicio escrito de otra manera.
 * Ignora mayúsculas, tildes y espacios repetidos, pero conserva la ñ: en español es otra letra.
 */
export function claveDeEjercicio(nombre) {
  const sinTildes = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(MARCAS_DE_ACENTO, (marca) => (marca === TILDE_DE_LA_ENIE ? marca : ''))
    .normalize('NFC')
  return sinTildes.trim().split(/\s+/).join(' ')
}

// --- Spec 011: cómo se mide (RN-011-01 a 03) --------------------------------

/** RN-011-01 y 02: por reps no hay "Gana"; por tiempo es obligatorio. */
export function validarControl(control, gana) {
  if (control !== 'reps' && control !== 'tiempo') {
    throw new ErrorDeValidacion('control', 'Elige cómo se mide: reps o tiempo.')
  }
  if (control === 'reps') {
    return { control: 'reps', gana: '' }
  }
  if (gana !== 'mas' && gana !== 'menos') {
    throw new ErrorDeValidacion('gana', 'Elige si gana más tiempo o menos tiempo.')
  }
  return { control: 'tiempo', gana }
}

/**
 * RN-011-03: por qué no se puede cambiar cómo se mide un ejercicio, o "" si se puede.
 * Lo sabe con lo que tiene el celular; el servidor lo vuelve a revisar al guardar.
 */
export function bloqueoDeControl(ejercicio, { ultimaVez, rutinas }) {
  if (!ejercicio?.id) {
    return ''
  }
  if (ultimaVez?.[claveDeEjercicio(ejercicio.nombre)]?.series?.length) {
    return 'Ya tiene series registradas: crea otro ejercicio.'
  }
  if (rutinas?.some((rutina) => rutina.ejercicios.some((previsto) => previsto.ejercicio === ejercicio.id))) {
    return 'Ya está en una rutina: crea otro ejercicio.'
  }
  return ''
}

// --- Cualidad (spec 011 · RN-011-14) -----------------------------------------

export const CUALIDADES = [
  { valor: 'fuerza', texto: 'Fuerza' },
  { valor: 'potencia', texto: 'Potencia' },
  { valor: 'velocidad', texto: 'Velocidad' },
  { valor: 'resistencia', texto: 'Resistencia' },
]

/** Opcional: vacía no tiene cualidad. El mismo mensaje que el servidor. */
export function validarCualidad(cualidad) {
  if (cualidad === null || cualidad === undefined || cualidad === '') return ''
  if (!CUALIDADES.some((opcion) => opcion.valor === cualidad)) {
    throw new ErrorDeValidacion('cualidad', 'Elige una cualidad: Fuerza, Potencia, Velocidad o Resistencia.')
  }
  return cualidad
}

/** RF-011-11: sin cualidad elegida, todos. */
export const filtrarPorCualidad = (ejercicios, cualidad) =>
  cualidad ? ejercicios.filter((ejercicio) => ejercicio.cualidad === cualidad) : ejercicios

export const nombreDeCualidad = (cualidad) => CUALIDADES.find((opcion) => opcion.valor === cualidad)?.texto ?? ''
