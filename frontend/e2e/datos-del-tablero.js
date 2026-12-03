// Respuestas de GET /api/progreso/tablero/ para las pruebas que no dependen
// de lo que tenga la cuenta (plan 009, sección 4.3). Fechas alrededor del 2 de diciembre de 2026.

export const VACIO = { vacio: true, peso: null }

export const CON_DATOS = {
  vacio: false,
  hoy: '2026-12-02',
  racha: 3,
  semana: { sesiones: 1, meta: 4, volumen: 2580, cambio_volumen: 20, series: 6 },
  constancia: { desde: '2026-09-14', dias_entrenados: ['2026-11-25', '2026-11-30'] },
  // CA-009-06a.
  volumen_por_semana: [
    { inicio: '2026-10-12', volumen: 3100 },
    { inicio: '2026-10-19', volumen: 0 },
    { inicio: '2026-10-26', volumen: 3800 },
    { inicio: '2026-11-02', volumen: 4200 },
    { inicio: '2026-11-09', volumen: 3900 },
    { inicio: '2026-11-16', volumen: 4400 },
    { inicio: '2026-11-23', volumen: 4000 },
    { inicio: '2026-11-30', volumen: 2580 },
  ],
  // CA-009-07a.
  grupos: [
    { nombre: 'Pecho', series: 9 },
    { nombre: 'Bíceps', series: 4 },
    { nombre: 'Pierna', series: 0 },
  ],
  records: {
    recientes: [
      {
        clave: 'curl de biceps',
        nombre: 'Curl de bíceps',
        peso: 15,
        reps: 12,
        fecha: '2026-12-01',
        mejora: { tipo: 'reps', valor: 2 },
      },
    ],
    ultimo: null,
  },
  fuerza: {
    clave: 'press de banca',
    nombre: 'Press de banca',
    opciones: [{ clave: 'press de banca', nombre: 'Press de banca' }],
    puntos: [
      { fecha: '2026-11-23', valor: 118.5 },
      { fecha: '2026-11-30', valor: 121.0 },
    ],
  },
  peso: {
    actual: 77.5,
    cambio: { kg: 0.5, direccion: 'bajo' },
    estatura: true,
    imc: { valor: 25.3, categoria: 'Sobrepeso' },
    imc_anterior: { valor: 25.8, categoria: 'Sobrepeso' },
  },
}

/**
 * El servidor del tablero lo pone la prueba: `respuesta` es un objeto (200),
 * un número (ese estado de error) o una función que devuelve cualquiera de los dos.
 * Solo funciona con el service worker bloqueado: lo que él pide no pasa por `route`.
 */
export async function servirTablero(pagina, respuesta, { demora = 0 } = {}) {
  await pagina.route('**/api/progreso/tablero/**', async (ruta) => {
    if (demora) await new Promise((listo) => setTimeout(listo, demora))
    const valor = typeof respuesta === 'function' ? respuesta() : respuesta
    if (typeof valor === 'number') {
      await ruta.fulfill({ status: valor, json: { detail: 'Falla de la prueba.' } })
    } else {
      await ruta.fulfill({ json: valor })
    }
  })
}
