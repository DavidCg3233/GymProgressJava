// Lo previsto de un ejercicio en el editor de rutinas (spec 002 y 011).
// Por reps: series, reps y peso. Por tiempo (RF-011-04): series, tiempo,
// distancia opcional y peso. El tiempo viaja en segundos, como en la API.

import { ErrorDeValidacion } from './errores.js'
import { validarSeriesPrevistas } from './rutinas.js'
import { leerTiempo, validarDistancia, validarPeso, validarRepeticiones, validarTiempo } from './series.js'

/** Lo que se envía al servidor, con las mismas reglas que él (RN-011-04 a 06). */
export function validarPrevisto(previsto) {
  const base = { ejercicio: previsto.ejercicio, series: validarSeriesPrevistas(Number(previsto.series)) }
  if (previsto.control !== 'tiempo') {
    return { ...base, reps: validarRepeticiones(previsto.reps), peso: validarPeso(previsto.peso) }
  }
  const decimas = typeof previsto.tiempo === 'string' ? leerTiempo(previsto.tiempo) : validarTiempo(previsto.tiempo)
  return { ...base, tiempo: decimas / 10, distancia: validarDistancia(previsto.distancia), peso: validarPeso(previsto.peso) }
}

/** Todos los de la rutina, en orden. RNF-USA-02: el error dice en cuál ejercicio. */
export function validarPrevistos(previstos) {
  return previstos.map((previsto) => {
    try {
      return validarPrevisto(previsto)
    } catch (fallo) {
      if (!(fallo instanceof ErrorDeValidacion)) throw fallo
      const [primera, ...resto] = fallo.mensaje
      throw new ErrorDeValidacion(fallo.campo, `${previsto.nombre}: ${primera.toLowerCase()}${resto.join('')}`)
    }
  })
}

/**
 * RF-008-01: un ejercicio que se agrega a la rutina, con su récord si lo tiene.
 * Por tiempo sin récord: 3 series de 30 s, para ajustar con −5 s / +5 s.
 */
export function nuevoPrevisto(ejercicio, grupo, record) {
  const control = ejercicio.control ?? 'reps'
  const base = { ejercicio: ejercicio.id, nombre: ejercicio.nombre, grupo, control, gana: ejercicio.gana ?? '', series: 3, subioConRecord: false }
  if (control === 'tiempo') {
    return { ...base, reps: null, tiempo: record?.tiempo ?? 30, distancia: record?.distancia ?? null, peso: record?.peso ?? 0 }
  }
  return { ...base, reps: record?.reps ?? 10, tiempo: null, distancia: null, peso: record?.peso ?? 0 }
}
