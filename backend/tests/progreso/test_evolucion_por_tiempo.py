"""La evolución de un ejercicio por tiempo (T-011-15).

Spec 011 · RF-011-07 · RN-011-11 · CA-011-07a.
El mejor tiempo de cada sesión, en segundos. Si gana menos tiempo, una línea
por distancia, empezando por la más usada; el celular cambia entre ellas.
"""

import pytest

from .test_records_por_tiempo import martes_10, por_tiempo, sesion  # noqa: F401 (fixture)

pytestmark = pytest.mark.django_db


def evolucion(api, clave):
    respuesta = api.get(f"/api/progreso/evolucion/?clave={clave}")
    assert respuesta.status_code == 200, respuesta.content
    return respuesta.json()


def test_ca_011_07a_una_linea_por_distancia_empezando_por_la_mas_usada(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 2, "Sprint", "Pierna", {"tiempo": 31, "distancia": 200})
    sesion(api, 3, "Sprint", "Pierna", {"tiempo": 14.6, "distancia": 100}, {"tiempo": 14.2, "distancia": 100})
    sesion(api, 9, "Sprint", "Pierna", {"tiempo": 13.8, "distancia": 100}, {"tiempo": 30, "distancia": 200})

    datos = evolucion(api, "sprint")

    assert datos["control"] == "tiempo" and datos["gana"] == "menos"
    assert datos["lineas"] == [
        {"distancia": 100, "puntos": [
            {"fecha": "2026-11-03", "tiempo": 14.2, "peso": 0.0},
            {"fecha": "2026-11-09", "tiempo": 13.8, "peso": 0.0},
        ]},
        {"distancia": 200, "puntos": [
            {"fecha": "2026-11-02", "tiempo": 31, "peso": 0.0},
            {"fecha": "2026-11-09", "tiempo": 30, "peso": 0.0},
        ]},
    ]


def test_mas_tiempo_grafica_el_mayor_tiempo_de_cada_sesion(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    sesion(api, 3, "Plancha isométrica", "Abdomen", {"tiempo": 60}, {"tiempo": 75})
    sesion(api, 9, "Plancha isométrica", "Abdomen", {"tiempo": 40, "peso": 10}, {"tiempo": 80})

    datos = evolucion(api, "plancha isometrica")

    assert datos["gana"] == "mas"
    assert datos["lineas"] == [
        {"distancia": None, "puntos": [
            {"fecha": "2026-11-03", "tiempo": 75, "peso": 0.0},
            {"fecha": "2026-11-09", "tiempo": 80, "peso": 0.0},
        ]},
    ]


def test_por_reps_sigue_como_antes(api, martes_10):
    sesion(api, 3, "Press de banca", "Pecho", {"peso": 50, "reps": 10})

    datos = evolucion(api, "press de banca")

    assert "control" not in datos
    assert datos["puntos"][0]["pesada"] == 50.0
