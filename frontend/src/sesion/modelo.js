// La sesión de entrenamiento tal como vive en el celular (spec 006).
//
// Funciones puras sobre objetos simples: no tocan la red, la pantalla ni el
// almacenamiento. Quien las llama decide qué hacer con el resultado (mostrarlo,
// guardarlo, enviarlo). Por eso se pueden probar solas y funcionan sin conexión.
//
// Si una validación falla, lanzan ErrorDeValidacion ANTES de cambiar nada.

import {
  SERIES_MAXIMAS,
  claveDeEjercicio,
  validarGrupoMuscular,
  validarNombreDeEjercicio,
} from '../reglas/ejercicios.js'
import { ErrorDeValidacion } from '../reglas/errores.js'
import { valoresParaSerie } from '../reglas/precarga.js'
import { recordDe as recordDeLaDistancia, recordsDe, referencia } from '../reglas/progreso.js'
import { leerTiempo, validarDistancia, validarPeso, validarRepeticiones, validarTiempo } from '../reglas/series.js'
import { debeDescartarse, horaDeCierreAutomatico } from '../reglas/sesiones.js'
import { nombreDeSesionLibre, validarNota } from '../reglas/textos.js'
import { renumerar } from './series.js'

/**
 * Spec 011, RNF-011-01 y 02: lo que falta es reps. Una sesión guardada en el
 * celular antes de la 011 no trae `control` ni `tiempo`; al leerla se completa
 * así, sin cambiar ningún valor. El almacén es de clave y valor: no cambia de versión.
 */
export function conLoQueFalta(sesion) {
  for (const ejercicio of sesion.ejercicios ?? []) {
    ejercicio.control ??= 'reps'
    ejercicio.gana ??= ''
    for (const serie of ejercicio.series ?? []) {
      serie.tiempo ??= null
      serie.distancia ??= null
    }
  }
  return sesion
}

/** RF-006-20: una sesión sin rutina, a la que se le agregan ejercicios sobre la marcha. */
export function nuevaSesionLibre({ id, ahora }) {
  return { id, nombre: '', rutina: null, inicio: ahora.toISOString(), fin: null, nota: '', ejercicios: [] }
}

// --- Spec 008: el récord manda -------------------------------------------------

/**
 * Spec 011: a lo de siempre ({ peso, reps }) le suma tiempo y distancia, solo si
 * la fuente es por tiempo. Así lo de reps queda con la forma de antes.
 */
function conMedida(base, fuente) {
  if (fuente.tiempo === null || fuente.tiempo === undefined) {
    return base
  }
  return { ...base, tiempo: fuente.tiempo, distancia: fuente.distancia ?? null }
}

/**
 * RN-008-01: el récord del ejercicio. El que trae el celular (arranque) manda;
 * si no lo tiene (datos guardados antes de la spec 008), sale de la última vez.
 * Spec 011 (RN-011-09, 10): si gana menos tiempo, el de la distancia de `previsto`.
 */
function recordDe(clave, records, ultimaVez, gana, previsto) {
  if (records?.[clave]) {
    return recordDeLaDistancia(records[clave], previsto, gana)
  }
  const mejor = recordDeLaDistancia(recordsDe(ultimaVez?.[clave]?.series ?? [], gana), previsto, gana)
  return mejor ? conMedida({ peso: mejor.peso, reps: mejor.reps }, mejor) : null
}

/** RF-008-03: lo que hice en esa serie la última vez, como pista debajo del número. */
function pistaDe(clave, numero, ultimaVez) {
  const serie = ultimaVez?.[clave]?.series.find((anterior) => anterior.numero === numero)
  return serie ? conMedida({ peso: serie.peso, reps: serie.reps }, serie) : null
}

/** Spec 011: "" (vacío) es por reps; para las reglas, eso es `undefined`. */
const ganaDe = (ejercicio) => ejercicio.gana || undefined

/**
 * RF-006-01 y RF-008-03: una sesión que copia la rutina tal como está ahora (RF-002-13).
 *
 * Cada ejercicio trae tantas series como las previstas, precargadas con su
 * referencia: lo previsto, o el récord si lo supera (RN-008-03). La última vez de
 * cada serie queda como pista. Funciona sin señal: solo usa lo guardado en el celular.
 *
 * @param {Function} nuevoId Genera un identificador nuevo para cada ejercicio y serie.
 */
export function nuevaSesionDesdeRutina({ rutina, ahora, ultimaVez, records, nuevoId }) {
  const sesion = { ...nuevaSesionLibre({ id: nuevoId(), ahora }), nombre: rutina.nombre, rutina: rutina.id }

  sesion.ejercicios = rutina.ejercicios.map((previsto, indice) => {
    const clave = claveDeEjercicio(previsto.nombre)
    const anterior = ultimaVez?.[clave]
    // Spec 011: cómo se mide viene en la rutina; una rutina guardada antes, por reps.
    const control = previsto.control ?? 'reps'
    const gana = ganaDe(previsto)
    const valores = referencia(previsto, recordDe(clave, records, ultimaVez, gana, previsto), gana)
    const series = []
    for (let numero = 1; numero <= previsto.series; numero += 1) {
      series.push({
        id: nuevoId(),
        numero,
        peso: valores.peso,
        reps: valores.reps ?? null,
        tiempo: valores.tiempo ?? null,
        distancia: control === 'tiempo' ? (previsto.distancia ?? null) : null,
        origen: valores.delRecord ? 'record' : 'rutina',
        pista: pistaDe(clave, numero, ultimaVez),
        confirmada: false,
      })
    }
    return {
      id: nuevoId(),
      nombre: anterior?.nombre ?? previsto.nombre,
      grupo: previsto.grupo,
      orden: indice + 1,
      nota: '',
      notaAnterior: anterior?.nota ?? '',
      control,
      gana: previsto.gana ?? '',
      series,
    }
  })
  return sesion
}

/**
 * RF-006-13 y RF-008-04: el ejercicio entra con una serie, precargada con su récord si lo tiene.
 * Spec 011: se mide como dice el catálogo; uno que no está en el catálogo, por reps (RN-011-16).
 */
export function agregarEjercicio(sesion, { id, idSerie, nombre, grupo, ultimaVez, records, catalogo }) {
  const nombreValido = validarNombreDeEjercicio(nombre)
  const grupoValido = validarGrupoMuscular(grupo)
  const clave = claveDeEjercicio(nombreValido)
  if (sesion.ejercicios.some((existente) => claveDeEjercicio(existente.nombre) === clave)) {
    throw new ErrorDeValidacion('nombre', 'Ese ejercicio ya está en la sesión.')
  }
  const delCatalogo = catalogo?.ejercicios?.find((ejercicio) => claveDeEjercicio(ejercicio.nombre) === clave)

  const ejercicio = {
    id,
    // Un ejercicio conocido conserva el nombre con que se registró, aunque hoy se escriba distinto.
    nombre: ultimaVez?.[clave]?.nombre ?? nombreValido,
    grupo: grupoValido,
    orden: sesion.ejercicios.length + 1,
    nota: '',
    // RF-006-23: lo que anoté la última vez, para verlo hoy.
    notaAnterior: ultimaVez?.[clave]?.nota ?? '',
    control: delCatalogo?.control ?? 'reps',
    gana: delCatalogo?.gana ?? '',
    series: [],
  }
  const primera = agregarSerie(ejercicio, { id: idSerie, ultimaVez })
  const record = recordDe(clave, records, ultimaVez, ganaDe(ejercicio), primera)
  if (record && ejercicio.control === 'tiempo') {
    Object.assign(primera, { peso: record.peso, tiempo: record.tiempo, distancia: record.distancia ?? null, origen: 'record' })
  } else if (record) {
    Object.assign(primera, { peso: record.peso, reps: record.reps, origen: 'record' })
  }
  sesion.ejercicios.push(ejercicio)
  return ejercicio
}

/** RF-006-12: agrega la serie siguiente, con los valores que le correspondan. */
export function agregarSerie(ejercicio, { id, ultimaVez }) {
  if (ejercicio.series.length >= SERIES_MAXIMAS) {
    throw new ErrorDeValidacion('numero', 'Un ejercicio admite entre 1 y 10 series.')
  }

  const anterior = ejercicio.series.at(-1) ?? null
  const numero = anterior ? anterior.numero + 1 : 1
  const precarga = valoresParaSerie({
    numero,
    historial: historialDesde(ultimaVez?.[claveDeEjercicio(ejercicio.nombre)]),
    serieAnterior: anterior && anterior.peso !== null ? anterior : null,
  })

  const serie = {
    id,
    numero,
    peso: precarga?.peso ?? null,
    reps: precarga?.reps ?? null,
    tiempo: precarga?.tiempo ?? null,
    distancia: precarga?.distancia ?? null,
    origen: precarga?.origen ?? null,
    pista: pistaDe(claveDeEjercicio(ejercicio.nombre), numero, ultimaVez),
    confirmada: false,
  }
  ejercicio.series.push(serie)
  return serie
}

/**
 * RF-008-08: quita una serie y numera las demás seguidas (RN-008-08).
 * Devuelve lo necesario para deshacer: la serie, su lugar y las que cambiaron
 * de número; o null si no estaba.
 */
export function quitarSerie(ejercicio, idSerie) {
  const indice = ejercicio.series.findIndex((serie) => serie.id === idSerie)
  if (indice === -1) {
    return null
  }
  const [serie] = ejercicio.series.splice(indice, 1)
  return { serie, indice, renumeradas: renumerar(ejercicio.series) }
}

/**
 * RF-008-09 y RN-008-09: devuelve una serie quitada a su lugar, con su número y
 * sus valores. Devuelve las demás series que cambiaron de número.
 */
export function restaurarSerie(ejercicio, { serie, indice }) {
  ejercicio.series.splice(Math.min(indice, ejercicio.series.length), 0, serie)
  return renumerar(ejercicio.series).filter((otra) => otra !== serie)
}

/**
 * RF-006-24: los valores de una serie, ya válidos, o el error que dice qué corregir.
 * Spec 011 (RF-011-05): por tiempo, el tiempo (número, "13,8" o "1:30") y la
 * distancia opcional en lugar de reps. En el celular el tiempo va en segundos,
 * como en la API.
 */
export function validarSerie({ peso, reps, tiempo, distancia }, control = 'reps') {
  const pesoValido = validarPeso(peso)
  if (control === 'tiempo') {
    const decimas = typeof tiempo === 'string' ? leerTiempo(tiempo) : validarTiempo(tiempo)
    return { peso: pesoValido, reps: null, tiempo: decimas / 10, distancia: validarDistancia(distancia) }
  }
  return { peso: pesoValido, reps: validarRepeticiones(reps) }
}

/** RF-006-03 y 14: confirma (o corrige) una serie con valores válidos. Ya no queda nada por confirmar. */
export function confirmarSerie(serie, valores, control = 'reps') {
  Object.assign(serie, validarSerie(valores, control), { confirmada: true })
  delete serie.borrador
  return serie
}

/** RF-006-22 y 23: nota de la sesión o de un ejercicio. */
export function anotar(destino, nota) {
  destino.nota = validarNota(nota)
  return destino
}

/** El nombre y la nota con que se termina, ya válidos, o el error que dice qué corregir. */
export function validarCierre(sesion, { nombre, nota }) {
  // Sin nombre escrito, una sesión de rutina conserva el de la rutina; una libre se llama "Sesión libre".
  return { nombre: nombreDeSesionLibre(nombre?.trim() ? nombre : sesion.nombre), nota: validarNota(nota) }
}

/** RF-006-07, 19 y 21: termina la sesión. Devuelve si debe descartarse por no tener nada. */
export function terminarSesion(sesion, { ahora, nombre, nota }) {
  const valido = validarCierre(sesion, { nombre, nota })

  // RN-006-12: aunque se termine tarde, ninguna sesión dura más de 2 horas.
  const cierreMaximo = horaDeCierreAutomatico(new Date(sesion.inicio))
  const fin = ahora.getTime() > cierreMaximo.getTime() ? cierreMaximo : ahora

  sesion.nombre = valido.nombre
  sesion.nota = valido.nota
  sesion.fin = fin.toISOString()
  return { sesion, descartada: debeDescartarse(seriesConfirmadas(sesion)) }
}

export function seriesConfirmadas(sesion) {
  return sesion.ejercicios.reduce(
    (total, ejercicio) => total + ejercicio.series.filter((serie) => serie.confirmada).length,
    0,
  )
}

/** RN-006-09: solo cuenta como hecho un ejercicio con alguna serie confirmada. */
export function ejerciciosHechos(sesion) {
  return sesion.ejercicios.filter((ejercicio) => ejercicio.series.some((serie) => serie.confirmada))
}

/**
 * El servidor ya entrega "la última vez" resuelta serie por serie. Se le da
 * la forma de historial que espera `valoresParaSerie`.
 */
function historialDesde(resumen) {
  if (!resumen) {
    return []
  }
  return [{ fin: 'ultima-vez', series: resumen.series.map((serie) => ({ ...serie, confirmada: true })) }]
}

/**
 * RN-006-08 y RN-006-16: incorpora una sesión terminada a "la última vez".
 *
 * Hace en el celular lo mismo que el servidor, para que la siguiente sesión
 * precargue lo de hoy aunque no haya habido señal para preguntarle.
 * Devuelve un objeto nuevo: no modifica el que recibe.
 */
export function incorporarAUltimaVez(ultimaVez, sesion) {
  // Copia en datos simples: structuredClone no sabe copiar los objetos reactivos de Vue.
  const nueva = JSON.parse(JSON.stringify(ultimaVez))

  for (const ejercicio of sesion.ejercicios) {
    const confirmadas = ejercicio.series.filter((serie) => serie.confirmada)
    if (confirmadas.length === 0) {
      continue
    }
    const clave = claveDeEjercicio(ejercicio.nombre)
    const porNumero = new Map((nueva[clave]?.series ?? []).map((serie) => [serie.numero, serie]))
    for (const serie of confirmadas) {
      porNumero.set(serie.numero, conMedida({ numero: serie.numero, peso: serie.peso, reps: serie.reps }, serie))
    }
    nueva[clave] = {
      nombre: ejercicio.nombre,
      grupo: ejercicio.grupo,
      nota: ejercicio.nota,
      series: [...porNumero.values()].sort((a, b) => a.numero - b.numero),
    }
  }
  return nueva
}
