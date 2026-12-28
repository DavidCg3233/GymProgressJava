// Cada cambio del usuario, convertido en la petición que lo guarda en el servidor.
//
// Son objetos simples { metodo, url, cuerpo }: se pueden enviar ya, o guardar
// en una cola y enviar cuando vuelva la conexión. Todas son repetibles: enviar
// dos veces la misma deja el mismo resultado.

export function guardarSesion(sesion) {
  return {
    metodo: 'PUT',
    url: `/api/sesiones/${sesion.id}/`,
    cuerpo: { nombre: sesion.nombre, inicio: sesion.inicio, fin: sesion.fin, nota: sesion.nota, rutina: sesion.rutina ?? null },
  }
}

/** Si la operación es el cierre de una sesión: la que lleva su hora de fin (RF-012-06). */
export function esCierreDeSesion(operacion) {
  return operacion.metodo === 'PUT' && operacion.url.startsWith('/api/sesiones/') && Boolean(operacion.cuerpo?.fin)
}

export function guardarEjercicio(sesion, ejercicio, momento) {
  return {
    metodo: 'PUT',
    url: `/api/sesiones/${sesion.id}/ejercicios/${ejercicio.id}/`,
    cuerpo: {
      nombre: ejercicio.nombre,
      grupo: ejercicio.grupo,
      orden: ejercicio.orden,
      nota: ejercicio.nota,
      momento: momento.toISOString(),
    },
  }
}

export function guardarSerie(ejercicio, serie, momento) {
  // Spec 011: una serie por tiempo lleva tiempo (segundos) y distancia en lugar de
  // reps. Una de reps viaja como siempre, así el servidor la lee igual que antes.
  const medida =
    serie.tiempo === null || serie.tiempo === undefined
      ? { reps: serie.reps }
      : { tiempo: serie.tiempo, distancia: serie.distancia ?? null }
  return {
    metodo: 'PUT',
    url: `/api/series/${serie.id}/`,
    cuerpo: {
      ejercicio: ejercicio.id,
      numero: serie.numero,
      peso: serie.peso,
      ...medida,
      confirmada: serie.confirmada,
      momento: momento.toISOString(),
    },
  }
}

export function quitarSerie(serie, momento) {
  return { metodo: 'DELETE', url: `/api/series/${serie.id}/`, cuerpo: { momento: momento.toISOString() } }
}
