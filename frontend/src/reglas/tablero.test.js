// Cuentas de presentación del tablero (T-009-10 · plan 009, sección 3).
// Las cuentas de negocio las hace el servidor (backend/reglas/tablero.py);
// aquí solo dónde va el marcador del IMC y cómo se escribe cada número.

import { describe, expect, it } from 'vitest'

import {
  alturasDeVolumen,
  CORTES_DEL_IMC,
  diasDelMapa,
  posicionEnLaBarra,
  textoDeActualizado,
  textoDeCambio,
  textoDeCambioDePeso,
  textoDeImc,
  textoDeKilos,
  textoDeMejora,
  textoDePeso,
  textoDeSerie,
  tramoDelImc,
  tramosDelImc,
} from './tablero.js'

describe('la barra del IMC (RN-009-08, RN-009-09)', () => {
  it('CA-009-11b: 24,8 queda al 32,7 % del ancho', () => {
    expect(posicionEnLaBarra(24.8)).toBeCloseTo(32.67, 2)
  })

  it.each([
    [15, 0],
    [45, 100],
    [30, 50],
  ])('%s queda al %s %%', (imc, posicion) => {
    expect(posicionEnLaBarra(imc)).toBe(posicion)
  })

  it.each([
    [13.1, 0],
    [48, 100],
  ])('CA-009-11c: %s se pega al borde', (imc, posicion) => {
    expect(posicionEnLaBarra(imc)).toBe(posicion)
  })

  it('se ven los cortes 18,5, 25, 30, 35 y 40', () => {
    expect(CORTES_DEL_IMC).toEqual([18.5, 25, 30, 35, 40])
  })

  it('los 6 tramos de la OMS cubren la barra entera, sin huecos', () => {
    const tramos = tramosDelImc()

    expect(tramos.map((tramo) => tramo.nombre)).toEqual([
      'Bajo peso',
      'Normal',
      'Sobrepeso',
      'Obesidad I',
      'Obesidad II',
      'Obesidad III',
    ])
    expect(tramos[0].inicio).toBe(0)
    expect(tramos.at(-1).inicio + tramos.at(-1).ancho).toBeCloseTo(100, 10)
    tramos.slice(1).forEach((tramo, indice) => {
      expect(tramo.inicio).toBeCloseTo(tramos[indice].inicio + tramos[indice].ancho, 10)
    })
    expect(tramos[1]).toMatchObject({ desde: 18.5, hasta: 25 })
    expect(tramos[1].inicio).toBeCloseTo(11.67, 2)
  })
})

describe('cómo se escriben los números', () => {
  it.each([
    [2580, '2.580 kg'],
    [12450, '12.450 kg'],
    [0, '0 kg'],
    [37.5, '37,5 kg'],
    [77.5, '77,5 kg'],
  ])('RN-009-02: %s → %s', (kilos, texto) => {
    expect(textoDeKilos(kilos)).toBe(texto)
  })

  it.each([
    [20, '+20 %'],
    [-5, '−5 %'],
    [0, '0 %'],
  ])('RN-009-03: el cambio %s se escribe %s', (cambio, texto) => {
    expect(textoDeCambio(cambio)).toBe(texto)
  })

  it.each([
    [{ tipo: 'kg', valor: 2.5 }, '+2,5 kg'],
    [{ tipo: 'kg', valor: 5 }, '+5 kg'],
    [{ tipo: 'reps', valor: 2 }, '+2 reps'],
    [{ tipo: 'reps', valor: 1 }, '+1 rep'],
    // Spec 011 (RN-011-12): por tiempo, en segundos; si gana menos, con el signo menos.
    [{ tipo: 's', valor: 15 }, '+15 s'],
    [{ tipo: 's', valor: -0.4 }, '−0,4 s'],
  ])('RN-009-06: la mejora %o se escribe %s', (mejora, texto) => {
    expect(textoDeMejora(mejora)).toBe(texto)
  })
})

describe('cuándo se actualizó (RNF-009-02)', () => {
  const ahora = new Date(2026, 11, 2, 9, 15)

  it('CA-RNF-009-02a: hoy a las 7:40', () => {
    expect(textoDeActualizado(new Date(2026, 11, 2, 7, 40).toISOString(), ahora)).toBe('Actualizado hoy a las 7:40')
  })

  it('ayer', () => {
    expect(textoDeActualizado(new Date(2026, 11, 1, 21, 5).toISOString(), ahora)).toBe('Actualizado ayer a las 21:05')
  })

  it('otro día, con su fecha', () => {
    expect(textoDeActualizado(new Date(2026, 10, 28, 18, 0).toISOString(), ahora)).toBe(
      'Actualizado el 28 nov a las 18:00',
    )
  })
})

// --- T-009-17: el mapa de constancia (RF-009-05, RN-009-05) -------------------


describe('diasDelMapa', () => {
  // CA-009-05a: hoy es miércoles 2 de diciembre; el mapa empieza el lunes 14 de septiembre.
  const dias = diasDelMapa('2026-09-14', '2026-12-02', ['2026-11-25', '2026-11-30'])
  const de = (fecha) => dias.find((dia) => dia.fecha === fecha)

  it('son 84 cuadritos, de lunes a domingo, desde el lunes de hace 11 semanas', () => {
    expect(dias).toHaveLength(84)
    expect(dias[0].fecha).toBe('2026-09-14')
    expect(dias[6].fecha).toBe('2026-09-20')
    expect(dias.at(-1).fecha).toBe('2026-12-06')
  })

  it('CA-009-05a: marca los días entrenados, no el 1 dic, y del 3 al 6 dic aún no llegan', () => {
    expect(de('2026-11-25').estado).toBe('entrenado')
    expect(de('2026-11-30').estado).toBe('entrenado')
    expect(de('2026-12-01').estado).toBe('libre')
    expect(de('2026-12-02').estado).toBe('libre')
    expect(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'].map((fecha) => de(fecha).estado)).toEqual([
      'futuro',
      'futuro',
      'futuro',
      'futuro',
    ])
  })

  it('cruza el cambio de mes y de año sin saltarse días', () => {
    const enero = diasDelMapa('2026-11-16', '2027-02-03', [])
    expect(enero.map((dia) => dia.fecha)).toContain('2026-12-31')
    expect(enero.map((dia) => dia.fecha)).toContain('2027-01-01')
    expect(new Set(enero.map((dia) => dia.fecha)).size).toBe(84)
  })
})

// --- T-009-18: el volumen por semana (RF-009-06) ------------------------------

describe('alturasDeVolumen', () => {
  it('la semana más alta llena la barra y las demás van en proporción', () => {
    expect(alturasDeVolumen([3100, 0, 3800, 4200, 3900, 4400, 4000, 2580])).toEqual([70, 0, 86, 95, 89, 100, 91, 59])
  })

  it('sin volumen en ninguna semana, todas vacías (sin dividir entre 0)', () => {
    expect(alturasDeVolumen([0, 0, 0])).toEqual([0, 0, 0])
  })
})

// --- T-009-20 a 22: récords, fuerza y peso ------------------------------------

describe('textoDeImc', () => {
  it('siempre con un decimal y coma: "24,8", "25,0"', () => {
    expect(textoDeImc(24.8)).toBe('24,8')
    expect(textoDeImc(25)).toBe('25,0')
    expect(textoDeImc(13.1)).toBe('13,1')
  })
})

describe('textoDePeso', () => {
  it('CA-009-10a: con un decimal: "77,5 kg", "76,0 kg"', () => {
    expect(textoDePeso(77.5)).toBe('77,5 kg')
    expect(textoDePeso(76)).toBe('76,0 kg')
  })
})

describe('textoDeCambioDePeso', () => {
  it('CA-009-10a: con signo y un decimal: "−0,5 kg"', () => {
    expect(textoDeCambioDePeso({ kg: 0.5, direccion: 'bajo' })).toBe('−0,5 kg')
    expect(textoDeCambioDePeso({ kg: 1.2, direccion: 'subio' })).toBe('+1,2 kg')
    expect(textoDeCambioDePeso({ kg: 0, direccion: 'igual' })).toBe('Sin cambio')
  })

  it('sin registro anterior no hay cambio', () => {
    expect(textoDeCambioDePeso(null)).toBe('')
  })
})

describe('textoDeSerie', () => {
  it('"37,5 × 5" con peso; "12 reps" en peso corporal', () => {
    expect(textoDeSerie({ peso: 37.5, reps: 5 })).toBe('37,5 × 5')
    expect(textoDeSerie({ peso: 15, reps: 12 })).toBe('15 × 12')
    expect(textoDeSerie({ peso: 0, reps: 12 })).toBe('12 reps')
  })
})

describe('tramo del IMC', () => {
  it('CA-009-11b: 24,8 cae en Normal; los bordes van al tramo de arriba', () => {
    expect(tramoDelImc(24.8)).toBe('Normal')
    expect(tramoDelImc(25)).toBe('Sobrepeso')
    expect(tramoDelImc(13.1)).toBe('Bajo peso')
    expect(tramoDelImc(52)).toBe('Obesidad III')
  })
})

// Spec 011 · RN-011-12: "Plancha · 75 s", "Sprint 100 m · 13,8 s".
describe('textoDeSerie por tiempo', () => {
  it.each([
    [{ peso: 80, reps: 5 }, '80 × 5'],
    [{ peso: 0, reps: 12 }, '12 reps'],
    [{ peso: 0, reps: null, tiempo: 45, distancia: null }, '45 s'],
    [{ peso: 0, reps: null, tiempo: 75, distancia: null }, '1:15'],
    [{ peso: 0, reps: null, tiempo: 13.8, distancia: 100 }, '100 m · 13,8 s'],
    [{ peso: 10, reps: null, tiempo: 40, distancia: null }, '40 s · 10 kg'],
  ])('%o se lee "%s"', (serie, texto) => {
    expect(textoDeSerie(serie)).toBe(texto)
  })
})
