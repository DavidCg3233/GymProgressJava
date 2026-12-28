// Lo escrito en una serie y sin confirmar (spec 012 · plan 012, sección 4.2).
//
// Vive en `serie.borrador`, dentro de la sesión guardada en el celular: por eso
// sobrevive a minimizar, recargar o cerrar la app, y se mueve con la serie al
// quitarla y deshacer. Nunca viaja al servidor: hasta que se confirme, lo que
// vale es lo último confirmado (RN-012-02).

import { leerTiempo, textoDeMedida } from '../reglas/series.js'

const CAMPOS = ['peso', 'reps', 'tiempo', 'distancia']

/** El valor escrito, para comparar: "53,0" es 53, "1:30" es 90 y vacío es null. */
function normalizar(campo, escrito) {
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

const iguales = (unos, otros) => CAMPOS.every((campo) => normalizar(campo, unos[campo]) === normalizar(campo, otros[campo]))

/**
 * RN-012-03: guarda lo escrito tal cual, también si no es válido. Si es igual a lo
 * que la serie ya tiene, no hay borrador (RN-012-01).
 * Devuelve si cambió algo que valga la pena guardar en el celular.
 */
export function escribir(serie, valores) {
  if (iguales(valores, serie)) {
    const habia = Boolean(serie.borrador)
    delete serie.borrador
    return habia
  }
  if (serie.borrador && CAMPOS.every((campo) => serie.borrador[campo] === valores[campo])) {
    return false
  }
  serie.borrador = Object.fromEntries(CAMPOS.map((campo) => [campo, valores[campo] ?? null]))
  return true
}

/** RN-012-01: confirmada, con algo distinto escrito encima. */
export function esCambiada(serie) {
  return Boolean(serie.confirmada && serie.borrador)
}

/** RN-012-04: las series cambiadas, con su valor confirmado y el nuevo. */
export function seriesCambiadas(sesion) {
  return sesion.ejercicios.flatMap((ejercicio) =>
    ejercicio.series.filter(esCambiada).map((serie) => ({
      ejercicio,
      serie,
      nombre: ejercicio.nombre,
      numero: serie.numero,
      antes: textoDeMedida(serie),
      ahora: textoDeBorrador(serie.borrador, ejercicio.control),
    })),
  )
}

/** Como `textoDeMedida`; lo que no es un número se muestra como se escribió, y lo vacío con "—". */
function textoDeBorrador(borrador, control) {
  const { peso, reps, tiempo, distancia } = Object.fromEntries(CAMPOS.map((campo) => [campo, normalizar(campo, borrador[campo])]))
  if (control !== 'tiempo') {
    return textoDeMedida({ peso: peso ?? '—', reps: reps ?? '—' })
  }
  if (typeof tiempo === 'number' && (distancia === null || typeof distancia === 'number')) {
    return textoDeMedida({ peso: peso ?? 0, tiempo, distancia })
  }
  const partes = [`${borrador.tiempo || '—'} s`]
  if (distancia !== null) partes.push(`${distancia} m`)
  if (peso) partes.push(`${String(peso).replace('.', ',')} kg`)
  return partes.join(' · ')
}
