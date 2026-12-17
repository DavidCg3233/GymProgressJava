// Lo que decide la vista previa de importar una rutina (spec 010, T-010-09).
// Funciones puras: la pantalla las llama con lo que hay en el celular.

import { claveDeEjercicio } from './ejercicios.js'
import { hayErrores } from './rutinaEnTexto.js'

/** RN-002-01: el nombre se compara sin mayúsculas ni tildes, como en el servidor. */
export function nombreRepetido(nombre, rutinas) {
  const clave = claveDeEjercicio(nombre)
  return clave !== '' && rutinas.some((rutina) => claveDeEjercicio(rutina.nombre) === clave)
}

/** Flujo 3a: los ejercicios bien leídos que no están en el catálogo, una vez cada uno. */
export function ejerciciosNuevos(lectura, catalogo) {
  const conocidos = new Set(catalogo.map((ejercicio) => claveDeEjercicio(ejercicio.nombre)))
  const nuevos = new Map()
  for (const fila of lectura.filas) {
    if (fila.error === null && !conocidos.has(fila.clave) && !nuevos.has(fila.clave)) {
      nuevos.set(fila.clave, { clave: fila.clave, nombre: fila.nombre })
    }
  }
  return [...nuevos.values()]
}

/** RF-010-03 y 04: sin errores, con un nombre libre y con el grupo de cada ejercicio nuevo. */
export function puedeGuardar(lectura, { rutinas, ejercicios, grupos }) {
  return (
    !hayErrores(lectura) &&
    !nombreRepetido(lectura.nombre, rutinas) &&
    ejerciciosNuevos(lectura, ejercicios).every((nuevo) => Boolean(grupos[nuevo.clave]))
  )
}
