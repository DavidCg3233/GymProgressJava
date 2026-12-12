// Cómo se lee lo previsto o lo hecho de un ejercicio (T-011-26, y la usa T-011-13).
// Spec 011: CA-011-04a ("15 s · 100 m", "45 s · 10 kg"); por reps, lo de la 008.

import { describe, expect, it } from 'vitest'

import { textoDeMedida } from './series.js'

describe('textoDeMedida', () => {
  it.each([
    [{ peso: 70, reps: 6 }, '70 kg × 6'],
    [{ peso: 0, reps: 12 }, 'peso corporal × 12'],
    [{ peso: 22.5, reps: 10, tiempo: null, distancia: null }, '22,5 kg × 10'],
    [{ peso: 0, reps: null, tiempo: 55, distancia: null }, '55 s'],
    [{ peso: 0, reps: null, tiempo: 13.8, distancia: 100 }, '13,8 s · 100 m'],
    [{ peso: 10, reps: null, tiempo: 45, distancia: null }, '45 s · 10 kg'],
    [{ peso: 0, reps: null, tiempo: 90, distancia: 1500 }, '1:30 · 1,5 km'],
    [{ peso: 2.5, reps: null, tiempo: 15, distancia: 100 }, '15 s · 100 m · 2,5 kg'],
  ])('%o se lee "%s"', (valores, texto) => {
    expect(textoDeMedida(valores)).toBe(texto)
  })
})
