// Leer una rutina escrita como texto (T-010-01 y 02).
// Espejo de backend/tests/reglas/test_rutina_en_texto.py: mismos casos.

import { describe, expect, it } from 'vitest'

import { escribirRutina, hayErrores, leerLinea, leerRutina } from './rutinaEnTexto.js'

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

// --- T-010-02: la rutina completa (RN-010-01, 06, RNF-010-02) ---------------------

describe('leerRutina', () => {
  it('lee nombre, días y ejercicios (CA-010-01a)', () => {
    const rutina = leerRutina('Pecho y tríceps\nDías: lunes, jueves\nPress de banca 4x12 @2 50 kg')
    expect(rutina.errores).toEqual([])
    expect([rutina.nombre, rutina.dias]).toEqual(['Pecho y tríceps', [1, 4]])
    expect(rutina.filas.map((f) => [f.numero, f.nombre, f.series, f.reps, f.peso])).toEqual([
      [3, 'Press de banca', 4, 12, 50],
    ])
  })

  it.each([
    ['Días: lunes, jueves', [1, 4]],
    ['dias: Miercoles y SÁBADO', [3, 6]],
    ['Días: domingo lunes', [1, 7]],
    ['Días: lunes, lunes', [1]],
    ['Días:', []],
  ])('lee «%s» sin tildes ni mayúsculas', (linea, dias) => {
    expect(leerRutina(`Pierna\n${linea}\nSentadilla 4x8`).dias).toEqual(dias)
  })

  it('un día que no existe es un error con su línea', () => {
    const rutina = leerRutina('Pierna\nDías: lunes, funday\nSentadilla 4x8')
    expect(rutina.errores.map((e) => [e.numero, e.mensaje.includes('funday')])).toEqual([[2, true]])
  })

  it('las líneas vacías se ignoran pero cuentan para el número', () => {
    const rutina = leerRutina('Pierna\r\n\r\nSentadilla 4x8 80 kg\r\n   \r\nZancadas 3x12')
    expect(rutina.filas.map((f) => f.numero)).toEqual([3, 5])
    expect(rutina.errores).toEqual([])
  })

  it('sin nombre se pide uno', () => {
    const rutina = leerRutina('Sentadilla 4x8 80 kg')
    expect(rutina.nombre).toBe('')
    expect(rutina.errores.some((e) => e.mensaje.includes('nombre de la rutina'))).toBe(true)
  })

  it('un nombre de rutina de más de 50 es un error', () => {
    expect(leerRutina('P'.repeat(51) + '\nSentadilla 4x8').errores.map((e) => e.numero)).toEqual([1])
  })

  it('otra línea sin series después del nombre es un ejercicio con error (CA-010-03c)', () => {
    const rutina = leerRutina('Pecho\nPress de banca 50 kg\nFondos 3x10')
    expect(rutina.nombre).toBe('Pecho')
    expect(rutina.filas.map((f) => [f.numero, f.error !== null])).toEqual([
      [2, true],
      [3, false],
    ])
    expect(rutina.filas[0].error).toContain('Falta series x reps')
  })

  it('un ejercicio repetido marca la segunda vez', () => {
    const rutina = leerRutina('Pecho\nPress de banca 4x12\npress de BANCA 3x10')
    expect(rutina.filas[0].error).toBeNull()
    expect(rutina.filas[1].error).toContain('aparece dos veces')
  })

  it('más de 20 ejercicios es un error', () => {
    const lineas = Array.from({ length: 21 }, (_, i) => `Ejercicio ${i + 1} 3x10`).join('\n')
    expect(leerRutina(`Larga\n${lineas}`).errores.some((e) => e.mensaje.includes('Máximo 20 ejercicios'))).toBe(true)
  })

  it('sin ejercicios es un error', () => {
    expect(leerRutina('Solo el nombre').errores.some((e) => e.mensaje.includes('al menos un ejercicio'))).toBe(true)
  })

  it.each(['', '   \n  \n'])('un texto vacío no tiene vista previa (CA-010-03d)', (texto) => {
    const rutina = leerRutina(texto)
    expect(rutina.filas).toEqual([])
    expect(rutina.errores.map((e) => e.mensaje)).toEqual(['Pega el texto de la rutina.'])
  })

  it('un texto de más de 5.000 caracteres no se lee (RNF-010-02)', () => {
    const rutina = leerRutina('Pierna\nSentadilla 4x8\n' + 'x'.repeat(5000))
    expect(rutina.filas).toEqual([])
    expect(rutina.errores[0].mensaje).toContain('5.000')
    expect(leerRutina(('Pierna\nSentadilla 4x8\n' + ' '.repeat(5000)).slice(0, 5000)).errores).toEqual([])
  })

  it('hayErrores dice si se puede guardar', () => {
    expect(hayErrores(leerRutina('Pierna\nSentadilla 4x8'))).toBe(false)
    expect(hayErrores(leerRutina('Pierna\nSentadilla 12x4'))).toBe(true)
    expect(hayErrores(leerRutina('Sentadilla 4x8'))).toBe(true)
  })
})

// --- T-010-03: escribir una rutina (RN-010-07, RF-010-07) --------------------------

const PIERNA = {
  nombre: 'Pierna',
  dias: [1],
  ejercicios: [
    { nombre: 'Sentadilla', series: 4, reps: 8, peso: 82.5 },
    { nombre: 'Zancadas', series: 3, reps: 12, peso: 0 },
  ],
}

describe('escribirRutina', () => {
  it('escribe el texto exacto de CA-010-06a', () => {
    expect(escribirRutina(PIERNA)).toBe('Pierna\nDías: lunes\nSentadilla 4x8 82,5 kg\nZancadas 3x12 PC')
  })

  it('omite "Días:" si la rutina no tiene días, y escribe los días en orden', () => {
    expect(escribirRutina({ ...PIERNA, dias: [] }).split('\n')[1]).toBe('Sentadilla 4x8 82,5 kg')
    expect(escribirRutina({ ...PIERNA, dias: [6, 3, 7] }).split('\n')[1]).toBe('Días: miércoles, sábado, domingo')
  })

  it.each([
    ['la de CA-010-06a', PIERNA],
    ['todos los días y pesos de borde', {
      nombre: 'Todo el cuerpo',
      dias: [1, 2, 3, 4, 5, 6, 7],
      ejercicios: [
        { nombre: 'Press 45 grados', series: 10, reps: 100, peso: 500 },
        { nombre: 'Curl', series: 1, reps: 1, peso: 0.5 },
        { nombre: 'Fondos', series: 3, reps: 12, peso: 0 },
      ],
    }],
  ])('lo exportado se vuelve a leer igual: %s (CA-010-07a)', (_, rutina) => {
    const leida = leerRutina(escribirRutina(rutina))
    expect(hayErrores(leida)).toBe(false)
    expect(leida.nombre).toBe(rutina.nombre)
    expect(leida.dias).toEqual(rutina.dias)
    expect(leida.filas.map(({ nombre, series, reps, peso }) => ({ nombre, series, reps, peso }))).toEqual(rutina.ejercicios)
  })
})
