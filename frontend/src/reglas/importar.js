// Lo que decide la vista previa de importar una rutina (spec 010, T-010-09).
// Funciones puras: la pantalla las llama con lo que hay en el celular.

import { claveDeEjercicio } from './ejercicios.js'
import { hayErrores } from './rutinaEnTexto.js'

/** RN-002-01: el nombre se compara sin mayúsculas ni tildes, como en el servidor. */
export function nombreRepetido(nombre, rutinas) {
  const clave = claveDeEjercicio(nombre)
  return clave !== '' && rutinas.some((rutina) => claveDeEjercicio(rutina.nombre) === clave)
}

/**
 * Flujo 3a: los ejercicios bien leídos que no están en el catálogo, una vez cada uno.
 * Spec 011 (RN-011-13): `porTiempo` si la línea trae tiempo; se crea por tiempo y pide "Gana".
 */
export function ejerciciosNuevos(lectura, catalogo) {
  const conocidos = new Set(catalogo.map((ejercicio) => claveDeEjercicio(ejercicio.nombre)))
  const nuevos = new Map()
  for (const fila of lectura.filas) {
    if (fila.error === null && !conocidos.has(fila.clave) && !nuevos.has(fila.clave)) {
      nuevos.set(fila.clave, { clave: fila.clave, nombre: fila.nombre, porTiempo: fila.tiempo !== null })
    }
  }
  return [...nuevos.values()]
}

/**
 * RN-011-13: un ejercicio del catálogo por reps que llega con tiempo, o al revés,
 * es un error de su línea. Uno de antes de la 011 (sin control) es por reps.
 */
export function errorDeTipo(fila, catalogo) {
  if (fila.error !== null) return null
  const ejercicio = catalogo.find((uno) => claveDeEjercicio(uno.nombre) === fila.clave)
  if (!ejercicio) return null
  const delCatalogoPorTiempo = ejercicio.control === 'tiempo'
  if ((fila.tiempo !== null) === delCatalogoPorTiempo) return null
  return `${ejercicio.nombre} se mide en ${delCatalogoPorTiempo ? 'tiempo' : 'reps'}.`
}

/**
 * RF-010-03 y 04: sin errores, con un nombre libre y con el grupo de cada ejercicio nuevo.
 * Spec 011: sin errores de tipo, y con "Gana" para cada nuevo por tiempo.
 */
export function puedeGuardar(lectura, { rutinas, ejercicios, grupos, ganas = {} }) {
  return (
    !hayErrores(lectura) &&
    !nombreRepetido(lectura.nombre, rutinas) &&
    lectura.filas.every((fila) => errorDeTipo(fila, ejercicios) === null) &&
    ejerciciosNuevos(lectura, ejercicios).every((nuevo) => Boolean(grupos[nuevo.clave]) && (!nuevo.porTiempo || Boolean(ganas[nuevo.clave])))
  )
}
