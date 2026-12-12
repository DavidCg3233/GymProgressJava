// Cómo se lee lo previsto o lo hecho de un ejercicio (T-011-26, y la usa T-011-13).
// Spec 011: CA-011-04a ("15 s · 100 m", "45 s · 10 kg"); por reps, lo de la 008.

import { describe, expect, it } from 'vitest'

import { textoDeMedida, textoDeRecord } from './series.js'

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

// HU-011-03 y CA-011-06a: cómo se lee un récord.
describe('textoDeRecord', () => {
  it.each([
    [{ peso: 70, reps: 6 }, 'Récord: 70 kg × 6'],
    [{ peso: 0, reps: 12 }, 'Récord: peso corporal × 12'],
    [{ peso: 0, tiempo: 45, distancia: null }, 'Récord: 45 s'],
    // RN-011-04 manda sobre el ejemplo de HU-011-03 ("Récord: 75 s"): desde 60 s es "1:15".
    [{ peso: 0, tiempo: 75, distancia: null }, 'Récord: 1:15'],
    [{ peso: 0, tiempo: 13.8, distancia: 100 }, 'Récord: 100 m en 13,8 s'],
    [{ peso: 10, tiempo: 40, distancia: null }, 'Récord: 40 s con 10 kg'],
    [{ peso: 0, tiempo: 330, distancia: 1500 }, 'Récord: 1,5 km en 5:30'],
  ])('%o se lee "%s"', (record, texto) => {
    expect(textoDeRecord(record)).toBe(texto)
  })
})
