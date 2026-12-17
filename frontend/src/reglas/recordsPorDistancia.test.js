// Récords por distancia (T-011-03).
// Spec 011 · RN-011-09 · CA-011-06b y la mitad "sprint" de CA-011-06c.
// Si gana menos tiempo hay un récord por distancia, con la distancia como
// texto ("100"; "" sin distancia), porque así viaja en el JSON del arranque.
// Espejo de backend/tests/reglas/test_records_por_distancia.py.

import { describe, expect, it } from 'vitest'

import { claveDeDistancia, recordDe, recordsDe, referencia } from './progreso.js'

const sprint = (tiempo, distancia, id) => ({ peso: 0, tiempo, distancia, id })

describe('recordsDe (RN-011-09)', () => {
  it('CA-011-06b: uno por distancia', () => {
    const series = [sprint(142, 100, 1), sprint(138, 100, 2), sprint(290, 200, 3)]

    expect(recordsDe(series, 'menos')).toEqual({ 100: sprint(138, 100, 2), 200: sprint(290, 200, 3) })
  })

  it('las series sin distancia forman su grupo', () => {
    const series = [sprint(600, null, 1), sprint(580, null, 2), sprint(142, 100, 3)]

    expect(recordsDe(series, 'menos')).toEqual({ '': sprint(580, null, 2), 100: sprint(142, 100, 3) })
  })

  it('si gana más tiempo o es por reps hay un solo récord', () => {
    const plancha = [{ peso: 0, tiempo: 600, id: 1 }, { peso: 0, tiempo: 750, id: 2 }]
    const banca = [{ peso: 50, reps: 10, id: 1 }, { peso: 55, reps: 8, id: 2 }]

    expect(recordsDe(plancha, 'mas').id).toBe(2)
    expect(recordsDe(banca).id).toBe(2)
    expect(recordsDe([], 'menos')).toEqual({})
    expect(recordsDe([])).toBeNull()
  })

  it('claveDeDistancia', () => {
    expect([claveDeDistancia(100), claveDeDistancia(null), claveDeDistancia(undefined)]).toEqual(['100', '', ''])
  })
})

describe('el récord que le toca a lo previsto (RN-011-09 y 10)', () => {
  const records = { 100: sprint(138, 100), 200: sprint(290, 200) }

  it('CA-011-06c: sprint de 100 m en 15 s con récord a 100 m de 13,8 s propone 13,8 s', () => {
    const previsto = { peso: 0, tiempo: 150, distancia: 100 }

    expect(referencia(previsto, recordDe(records, previsto, 'menos'), 'menos')).toEqual({
      peso: 0,
      tiempo: 138,
      delRecord: true,
    })
  })

  it('a una distancia sin récord, se queda lo previsto', () => {
    expect(recordDe(records, { distancia: 400 }, 'menos')).toBeNull()
  })

  it('si gana más tiempo o es por reps, el récord es el único que hay', () => {
    const unico = { peso: 0, tiempo: 750 }
    expect(recordDe(unico, { distancia: 100 }, 'mas')).toBe(unico)
    expect(recordDe(undefined, {}, 'mas')).toBeNull()
  })
})
