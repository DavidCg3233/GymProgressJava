// La cualidad de un ejercicio (T-011-19). Spec 011 · RF-011-10, 11 · RN-011-14 · CA-011-10a.

import { describe, expect, it } from 'vitest'

import { CUALIDADES, filtrarPorCualidad, nombreDeCualidad, validarCualidad } from './ejercicios.js'

describe('cualidad', () => {
  it('son cuatro, en este orden', () => {
    expect(CUALIDADES.map((c) => c.texto)).toEqual(['Fuerza', 'Potencia', 'Velocidad', 'Resistencia'])
  })

  it.each([
    ['velocidad', 'velocidad'],
    ['', ''],
    [null, ''],
    [undefined, ''],
  ])('%s es válida', (valor, esperado) => {
    expect(validarCualidad(valor)).toBe(esperado)
  })

  it('una que no existe se rechaza con el mismo mensaje del servidor', () => {
    expect(() => validarCualidad('flexibilidad')).toThrow('Elige una cualidad: Fuerza, Potencia, Velocidad o Resistencia.')
  })

  it('CA-011-10a: filtrar por Velocidad deja solo el sprint; sin filtro, todos', () => {
    const ejercicios = [
      { nombre: 'Sprint', cualidad: 'velocidad' },
      { nombre: 'Press de banca', cualidad: '' },
      { nombre: 'Curl' }, // de antes de la 011
    ]
    expect(filtrarPorCualidad(ejercicios, 'velocidad').map((e) => e.nombre)).toEqual(['Sprint'])
    expect(filtrarPorCualidad(ejercicios, '')).toHaveLength(3)
  })

  it('el nombre para la etiqueta', () => {
    expect(nombreDeCualidad('resistencia')).toBe('Resistencia')
    expect(nombreDeCualidad('')).toBe('')
    expect(nombreDeCualidad(undefined)).toBe('')
  })
})
