// Leer una rutina escrita como texto (T-010-01 y 02).
// Espejo de backend/tests/reglas/test_rutina_en_texto.py: mismos casos.

import { describe, expect, it } from 'vitest'

import { leerLinea } from './rutinaEnTexto.js'

// [línea, [nombre, series, reps, peso]]
const LINEAS_BUENAS = [
  // CA-010-01a: el "@2" se ignora (RN-010-04).
  ['Press de banca 4x12 @2 50 kg', ['Press de banca', 4, 12, 50]],
  // CA-010-01b: separadores, espacios, coma o punto, "kg" pegado u omitido, sin peso.
  ['Remo 4 X 10 52,5kg', ['Remo', 4, 10, 52.5]],
  ['Curl 3×15 12.5', ['Curl', 3, 15, 12.5]],
  ['Dominadas 3x8', ['Dominadas', 3, 8, 0]],
  ['Fondos 3*12 PC', ['Fondos', 3, 12, 0]],
  ['Fondos 3x12 pc', ['Fondos', 3, 12, 0]],
  ['Press de banca 4 x 12', ['Press de banca', 4, 12, 0]],
  // El "@" puede ir en cualquier lugar, y también es RPE (@8).
  ['Sentadilla 5x5 100 kg @8', ['Sentadilla', 5, 5, 100]],
  ['Sentadilla @1,5 5x5 100 kg', ['Sentadilla', 5, 5, 100]],
  // Un nombre con números.
  ['Press 45 grados 4x10 30 kg', ['Press 45 grados', 4, 10, 30]],
  // Espacios de más y un separador antes de las series.
  ['  Press   militar  -  4x10  ', ['Press militar', 4, 10, 0]],
  ['Press militar: 4x10', ['Press militar', 4, 10, 0]],
  // CA-010-01c: un rango toma el mínimo (RN-010-09).
  ['Remo 4x8-12 60 kg', ['Remo', 4, 8, 60]],
  ['Curl 3x10 a 15 12 kg', ['Curl', 3, 10, 12]],
  ['Curl 3x10–15', ['Curl', 3, 10, 0]],
  ['Curl 3x15-10', ['Curl', 3, 10, 0]],
  // Bordes de los rangos que ya existen.
  ['Prensa 1x1 500 kg', ['Prensa', 1, 1, 500]],
  ['Prensa 10x100 0,5 kg', ['Prensa', 10, 100, 0.5]],
]

// [línea, fragmento del error, propuesta o null]
const LINEAS_CON_ERROR = [
  // CA-010-03c.
  ['Press de banca 50 kg', 'Falta series x reps', null],
  ['Press de banca', 'Falta series x reps', null],
  // CA-010-03a y flujo 3c: 12 series no existen, al revés sí.
  ['Press de banca 12x4 50 kg', 'series', [4, 12]],
  // Sin propuesta si al revés tampoco cabe.
  ['Press de banca 12x11', 'series', null],
  ['Press de banca 0x10', 'series', null],
  ['Press de banca 4x0', 'repeticiones', null],
  ['Press de banca 4x101', 'repeticiones', null],
  ['Prensa 4x0-10', 'repeticiones', null],
  // CA-010-03b.
  ['Sentadilla 5x5 600 kg', 'entre 0 y 500', null],
  ['Prensa 4x10 100,3 kg', '0,5', null],
  ['Curl 3x12 30 lb', 'Solo se admite kg', null],
  ['Curl 3x12 mucho', 'No entendí el peso', null],
  // Sin nombre, o más largo de 50 (RN-002-07).
  ['4x12 50 kg', 'nombre', null],
  ['A'.repeat(51) + ' 4x12', '50', null],
]

describe('leerLinea', () => {
  it.each(LINEAS_BUENAS)('lee «%s»', (linea, [nombre, series, reps, peso]) => {
    const leida = leerLinea(linea)
    expect(leida.error).toBeNull()
    expect([leida.nombre, leida.series, leida.reps, leida.peso]).toEqual([nombre, series, reps, peso])
  })

  it('reconoce el ejercicio sin mayúsculas ni tildes (CA-010-04b)', () => {
    expect(leerLinea('press de BANCA 4x12').clave).toBe(leerLinea('Press de banca 4x12').clave)
  })

  it.each(LINEAS_CON_ERROR)('explica por qué no lee «%s»', (linea, fragmento, propuesta) => {
    const leida = leerLinea(linea)
    expect(leida.error).not.toBeNull()
    expect(leida.error.toLowerCase()).toContain(fragmento.toLowerCase())
    expect(leida.propuesta).toEqual(propuesta)
  })
})
