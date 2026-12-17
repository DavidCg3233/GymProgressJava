// Tiempo y distancia de una serie (T-011-01).
// Spec 011 · RN-011-04, 05 · CA-011-04b. El tiempo se guarda en décimas de
// segundo, como entero (plan 011, sección 5). Espejo de
// backend/tests/reglas/test_tiempo.py: mismos casos y mismos mensajes.

import { describe, expect, it } from 'vitest'

import { leerTiempo, textoDeDistancia, textoDeTiempo, validarDistancia, validarTiempo } from './series.js'

function errorDe(accion) {
  try {
    accion()
  } catch (error) {
    return { campo: error.campo, mensaje: error.mensaje }
  }
  throw new Error('Se esperaba un error de validación y no ocurrió.')
}

const RANGO = 'El tiempo debe estar entre 1 s y 60 min.'
const FORMATO = 'Escribe el tiempo como 45, 13,8 o 1:30.'

describe('tiempo (RN-011-04): de 1 s a 60 min, con una décima', () => {
  it.each([
    ['el mínimo, 1 s', 1, 10],
    ['45 s', '45', 450],
    ['una décima con coma', '13,8', 138],
    ['una décima con punto', '13.8', 138],
    ['un número', 13.8, 138],
    ['justo antes del minuto', '59.9', 599],
    ['el máximo, 60 min', 3600, 36000],
    ['un cero decimal no cuenta', '1.0', 10],
  ])('%s', (_, entrada, decimas) => {
    expect(validarTiempo(entrada)).toBe(decimas)
  })

  it.each([
    ['vacío', null, 'Escribe el tiempo.'],
    ['solo espacios', ' ', 'Escribe el tiempo.'],
    ['texto', 'rapido', 'El tiempo debe ser un número.'],
    ['un booleano', true, 'El tiempo debe ser un número.'],
    ['CA-011-04b: 0 s', 0, RANGO],
    ['menos de 1 s', '0.9', RANGO],
    ['CA-011-04b: 3.601 s', 3601, RANGO],
    ['negativo', -5, RANGO],
    ['CA-011-04b: 12,34 s', '12,34', 'El tiempo admite una sola décima.'],
  ])('%s se rechaza', (_, entrada, mensaje) => {
    expect(errorDe(() => validarTiempo(entrada))).toEqual({ campo: 'tiempo', mensaje })
  })
})

describe('leer el tiempo como se escribe en la sesión', () => {
  it.each([
    ['segundos', '45', 450],
    ['segundos con décima', '13,8', 138],
    ['minutos en cero', '0:45', 450],
    ['minuto y medio', '1:30', 900],
    ['con décima', '1:30,5', 905],
    ['con espacios', ' 2:05 ', 1250],
    ['el máximo', '60:00', 36000],
  ])('%s', (_, texto, decimas) => {
    expect(leerTiempo(texto)).toBe(decimas)
  })

  it.each([
    ['más de 59 segundos', '1:75', FORMATO],
    ['segundos de una cifra', '1:5', FORMATO],
    ['horas', '1:30:00', FORMATO],
    ['pasa de 60 min', '60:01', RANGO],
    ['vacío', '', 'Escribe el tiempo.'],
  ])('%s se rechaza', (_, texto, mensaje) => {
    expect(errorDe(() => leerTiempo(texto)).mensaje).toBe(mensaje)
  })

  it.each([
    [10, '1 s'],
    [450, '45 s'],
    [138, '13,8 s'],
    [599, '59,9 s'],
    [600, '1:00'],
    [900, '1:30'],
    [905, '1:30,5'],
    [36000, '60:00'],
  ])('%i décimas se escriben "%s"', (decimas, texto) => {
    expect(textoDeTiempo(decimas)).toBe(texto)
  })
})

describe('distancia (RN-011-05): opcional, de 1 m a 50 km en metros enteros', () => {
  it.each([
    ['vacía es sin distancia', null, null],
    ['texto vacío', '', null],
    ['el mínimo', 1, 1],
    ['100 m', '100', 100],
    ['el máximo', 50000, 50000],
    ['un cero decimal no cuenta', '1500.0', 1500],
  ])('%s', (_, entrada, metros) => {
    expect(validarDistancia(entrada)).toBe(metros)
  })

  it.each([
    ['CA-011-04b: 0 m', 0, 'La distancia debe estar entre 1 m y 50 km.'],
    ['CA-011-04b: 50.001 m', 50001, 'La distancia debe estar entre 1 m y 50 km.'],
    ['con decimales', '100,5', 'La distancia va en metros enteros.'],
    ['texto', 'lejos', 'La distancia va en metros enteros.'],
  ])('%s se rechaza', (_, entrada, mensaje) => {
    expect(errorDe(() => validarDistancia(entrada))).toEqual({ campo: 'distancia', mensaje })
  })

  it.each([
    [1, '1 m'],
    [100, '100 m'],
    [999, '999 m'],
    [1000, '1 km'],
    [1500, '1,5 km'],
    [1234, '1,234 km'],
    [50000, '50 km'],
  ])('%i m se escriben "%s"', (metros, texto) => {
    expect(textoDeDistancia(metros)).toBe(texto)
  })
})
