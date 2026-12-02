// Cuentas de presentación del tablero (T-009-10 · plan 009, sección 3).
// Las cuentas de negocio las hace el servidor (backend/reglas/tablero.py);
// aquí solo dónde va el marcador del IMC y cómo se escribe cada número.

import { describe, expect, it } from 'vitest'

import {
  CORTES_DEL_IMC,
  posicionEnLaBarra,
  textoDeActualizado,
  textoDeCambio,
  textoDeKilos,
  textoDeMejora,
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
