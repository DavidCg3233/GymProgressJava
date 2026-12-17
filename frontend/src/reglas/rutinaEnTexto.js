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
import {
  MAXIMO_DE_EJERCICIOS,
  NOMBRES_DE_LOS_DIAS,
  SERIES_PREVISTAS_MAXIMAS,
  SERIES_PREVISTAS_MINIMAS,
  validarNombreDeRutina,
  validarSeriesPrevistas,
} from './rutinas.js'
import {
  REPETICIONES_MAXIMAS,
  REPETICIONES_MINIMAS,
  leerTiempo,
  textoDeDistancia,
  textoDeTiempo,
  validarDistancia,
  validarPeso,
  validarRepeticiones,
  validarTiempo,
} from './series.js'

// Spec 011 (RN-011-13): "3x45s", "3x45 s", "3x30 seg", "1x2min", "3x1:30", "1x1:30,5".
// El tiempo lleva unidad o dos puntos: "3x45" sin unidad sigue siendo reps.
const TIEMPO = String.raw`\d+:[0-5]\d(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:seg|min|s)(?![a-zñáéíóú])`
const SERIES_X_TIEMPO = new RegExp(String.raw`(^|[^\d.,])(\d+)\s*[xX×*]\s*(` + TIEMPO + ')', 'gi')
const MINUTOS = /^(\d+(?:[.,]\d+)?)\s*min$/i
const SEGUNDOS = /^(\d+(?:[.,]\d+)?)\s*(?:seg|s)$/i
// "100m", "100 m", "1,5km": la distancia va justo después del tiempo.
const DISTANCIA = /^(\d+(?:[.,]\d+)?)\s*(km|m)(?![a-zñáéíóú])\s*(.*)$/i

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

// RNF-010-02.
export const LARGO_MAXIMO_DEL_TEXTO = 5000

// RN-010-01: "Días: lunes, jueves".
const LINEA_DE_DIAS = /^d[ií]as\s*:(.*)$/i
const DIAS = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, domingo: 7 }

/**
 * RN-010-01: el nombre, los días y una fila por ejercicio, en el orden del texto.
 * Devuelve {nombre, lineaDelNombre, dias, filas, errores}; cada error es
 * {numero, mensaje}, con numero null cuando no es de una línea.
 * `lineaDelNombre` es solo de esta copia: la pantalla la usa para cambiar el
 * nombre en el texto (flujo 3d).
 */
export function leerRutina(texto) {
  if (texto.length > LARGO_MAXIMO_DEL_TEXTO) {
    const mensaje = `El texto admite máximo 5.000 caracteres; tiene ${conPuntos(texto.length)}.`
    return { nombre: '', lineaDelNombre: null, dias: [], filas: [], errores: [{ numero: null, mensaje }] }
  }
  if (!texto.trim()) {
    const errores = [{ numero: null, mensaje: 'Pega el texto de la rutina.' }]
    return { nombre: '', lineaDelNombre: null, dias: [], filas: [], errores }
  }

  let nombre = null
  let lineaDelNombre = null
  let dias = []
  const filas = []
  const errores = []
  const vistas = new Set()
  texto.split(/\r\n|\r|\n/).forEach((cruda, indice) => {
    const numero = indice + 1
    const linea = cruda.trim()
    if (!linea) {
      return
    }
    const deDias = LINEA_DE_DIAS.exec(linea)
    if (deDias) {
      try {
        dias = leerDias(deDias[1])
      } catch (error) {
        errores.push({ numero, mensaje: mensajeDe(error) })
      }
    } else if (nombre === null && !esDeEjercicio(linea)) {
      nombre = linea
      lineaDelNombre = numero
      try {
        validarNombreDeRutina(nombre)
      } catch (error) {
        errores.push({ numero, mensaje: mensajeDe(error) })
      }
    } else {
      const fila = { ...leerLinea(linea), numero }
      if (fila.error === null) {
        if (vistas.has(fila.clave)) {
          fila.error = `${fila.nombre} aparece dos veces.`
        }
        vistas.add(fila.clave)
      }
      filas.push(fila)
    }
  })

  if (nombre === null) {
    errores.push({ numero: null, mensaje: 'Escribe el nombre de la rutina en la primera línea.' })
  }
  if (filas.length === 0) {
    errores.push({ numero: null, mensaje: 'Agrega al menos un ejercicio.' })
  } else if (filas.length > MAXIMO_DE_EJERCICIOS) {
    errores.push({ numero: null, mensaje: `Máximo ${MAXIMO_DE_EJERCICIOS} ejercicios; hay ${filas.length}.` })
  }
  return { nombre: nombre ?? '', lineaDelNombre, dias, filas, errores }
}

// --- Correcciones de la vista previa (flujos 3c y 3d) ------------------------
// El servidor vuelve a leer el texto, así que cada corrección se hace en él.

const lineasDe = (texto) => texto.split(/\r\n|\r|\n/)

/** Flujo 3c: "12x4" pasa a "4x12" en la línea de esa fila; lo demás queda igual. */
export function aceptarPropuesta(texto, fila) {
  const lineas = lineasDe(texto)
  const original = lineas[fila.numero - 1]
  // El "@" se tapa con espacios del mismo largo: así las posiciones no cambian.
  const sinArroba = original.replace(ARROBA, (arroba) => ' '.repeat(arroba.length))
  const partes = [...sinArroba.matchAll(SERIES_X_REPS)].at(-1)
  const inicio = partes.index + partes[1].length
  const [series, reps] = fila.propuesta
  lineas[fila.numero - 1] = `${original.slice(0, inicio)}${series}x${reps}${original.slice(partes.index + partes[0].length)}`
  return lineas.join('\n')
}

/** Flujo 3d: cambia el nombre en su línea; si el texto no traía nombre, lo pone arriba. */
export function cambiarNombre(texto, lineaDelNombre, nombre) {
  const lineas = lineasDe(texto)
  if (lineaDelNombre === null) {
    return [nombre, ...lineas].join('\n')
  }
  lineas[lineaDelNombre - 1] = nombre
  return lineas.join('\n')
}

/**
 * RN-010-07: el texto que se comparte. Primera línea, el nombre; después
 * "Días: …" si tiene; un ejercicio por línea con coma decimal, y "PC" si el
 * peso es 0. leerRutina lo vuelve a leer igual (RF-010-07).
 */
export function escribirRutina({ nombre, dias = [], ejercicios }) {
  const lineas = [nombre]
  if (dias.length > 0) {
    const nombres = [...dias].sort((a, b) => a - b).map((dia) => NOMBRES_DE_LOS_DIAS[dia - 1].toLowerCase())
    lineas.push(`Días: ${nombres.join(', ')}`)
  }
  for (const { nombre: ejercicio, series, reps, peso, tiempo, distancia } of ejercicios) {
    const kilos = `${String(Number(peso)).replace('.', ',')} kg`
    if (tiempo !== null && tiempo !== undefined) {
      // Spec 011 (RN-011-13): "Plancha 3x1:30", "Sprint 6x15s 100m"; sin peso no se escribe "PC".
      const partes = [`${ejercicio} ${series}x${textoDeTiempo(Math.round(tiempo * 10)).replace(' ', '')}`]
      if (distancia) partes.push(textoDeDistancia(distancia).replace(' ', ''))
      if (Number(peso) > 0) partes.push(kilos)
      lineas.push(partes.join(' '))
      continue
    }
    lineas.push(`${ejercicio} ${series}x${reps} ${Number(peso) === 0 ? PESO_CORPORAL : kilos}`)
  }
  return lineas.join('\n')
}

/** RF-010-03: mientras haya un error, no se guarda. */
export function hayErrores(rutina) {
  return rutina.errores.length > 0 || rutina.filas.some((fila) => fila.error !== null)
}

/** Lee "lunes, jueves" o "Miercoles y SÁBADO": sin tildes ni mayúsculas, sin repetir. */
export function leerDias(texto) {
  const palabras = texto.split(/[,\s]+/).filter((palabra) => palabra && palabra.toLowerCase() !== 'y')
  const dias = new Set()
  for (const palabra of palabras) {
    const dia = DIAS[claveDeEjercicio(palabra)]
    if (dia === undefined) {
      throw new ErrorDeValidacion('dias', `No entendí el día «${palabra}».`)
    }
    dias.add(dia)
  }
  return [...dias].sort((a, b) => a - b)
}

function esDeEjercicio(linea) {
  const sinArroba = linea.replace(ARROBA, ' ')
  return [...sinArroba.matchAll(SERIES_X_TIEMPO)].length > 0 || [...sinArroba.matchAll(SERIES_X_REPS)].length > 0
}

function conPuntos(numero) {
  return String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Lee una línea de ejercicio. Devuelve {nombre, clave, series, reps, peso, error, propuesta}.
 * Si `error` no es null, lo demás puede estar incompleto. `propuesta` es [series, reps]
 * al revés cuando así sí caben (flujo 3c).
 */
export function leerLinea(texto) {
  const linea = texto.replace(ARROBA, ' ')
  const porTiempo = [...linea.matchAll(SERIES_X_TIEMPO)]
  if (porTiempo.length > 0) {
    return leerLineaPorTiempo(linea, porTiempo.at(-1))
  }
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

/** RN-011-13: "<nombre> <series>x<tiempo> [<distancia>] [<peso> kg]". */
function leerLineaPorTiempo(linea, partes) {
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
  try {
    validarSeriesPrevistas(series)
    const tiempo = leerTiempoEscrito(partes[3])
    let resto = linea.slice(fin).trim()
    let distancia = null
    const conDistancia = DISTANCIA.exec(resto)
    if (conDistancia) {
      const metros = Number(conDistancia[1].replace(',', '.'))
      distancia = validarDistancia(conDistancia[2].toLowerCase() === 'km' ? Number((metros * 1000).toFixed(6)) : conDistancia[1])
      resto = conDistancia[3].trim()
    }
    const peso = leerPeso(resto)
    return resultado({ nombre, clave, series, tiempo, distancia, peso })
  } catch (error) {
    return resultado({ nombre, clave, series, error: mensajeDe(error) })
  }
}

/** "45s", "45 s", "30 seg" o "13,8s"; "2min"; "1:30". Devuelve décimas. */
function leerTiempoEscrito(texto) {
  const limpio = texto.trim()
  const minutos = MINUTOS.exec(limpio)
  if (minutos) {
    return validarTiempo(Number((Number(minutos[1].replace(',', '.')) * 60).toFixed(6)))
  }
  const segundos = SEGUNDOS.exec(limpio)
  return leerTiempo(segundos ? segundos[1] : limpio)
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

function resultado({
  nombre = '',
  clave = '',
  series = null,
  reps = null,
  peso = null,
  tiempo = null,
  distancia = null,
  error = null,
  propuesta = null,
}) {
  // `numero` es la línea en el texto pegado; leerRutina la llena.
  // Spec 011: por tiempo, `tiempo` en décimas y `distancia` en metros.
  return { nombre, clave, series, reps, peso, tiempo, distancia, error, propuesta, numero: 0 }
}

function mensajeDe(error) {
  if (error instanceof ErrorDeValidacion) {
    return error.mensaje
  }
  throw error
}
