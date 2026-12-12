"""El tablero y Progreso con ejercicios por tiempo (T-011-16).

Spec 011 · RF-011-08 · RN-011-12 · CA-011-08a · riesgo 1 del plan.
El volumen y la fuerza estimada usan solo ejercicios por reps; series por
grupo y constancia cuentan todo; los récords recientes traen tiempo y distancia.
"Hoy" es el martes 10 de noviembre de 2026; la semana empezó el lunes 9.
"""

import pytest

from .test_records_por_tiempo import martes_10, por_tiempo, sesion  # noqa: F401 (fixture)

pytestmark = pytest.mark.django_db


def tablero(api):
    respuesta = api.get("/api/progreso/tablero/")
    assert respuesta.status_code == 200, respuesta.content
    return respuesta.json()


def test_ca_011_08a_la_plancha_no_suma_volumen_ni_fuerza_pero_si_series(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    sesion(api, 9, "Press de banca", "Pecho", *[{"peso": 50, "reps": 10}] * 3)
    sesion(api, 10, "Plancha isométrica", "Abdomen", *[{"peso": 10, "tiempo": 60}] * 3)

    datos = tablero(api)

    assert datos["semana"]["volumen"] == 1500
    assert datos["volumen_por_semana"][-1]["volumen"] == 1500
    assert datos["semana"]["series"] == 6
    assert datos["semana"]["sesiones"] == 2
    assert {"nombre": "Abdomen", "series": 3} in datos["grupos"]
    assert [opcion["nombre"] for opcion in datos["fuerza"]["opciones"]] == ["Press de banca"]
    assert "2026-11-10" in datos["constancia"]["dias_entrenados"]


def test_solo_series_por_tiempo_no_rompe_el_tablero(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 9, "Sprint", "Pierna", {"tiempo": 14.2, "distancia": 100})

    datos = tablero(api)

    assert datos["semana"]["volumen"] == 0
    assert datos["semana"]["cambio_volumen"] is None
    assert datos["fuerza"] is None


def test_rn_011_12_records_recientes_con_tiempo_y_distancia(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 3, "Plancha isométrica", "Abdomen", {"tiempo": 60})
    sesion(api, 4, "Sprint", "Pierna", {"tiempo": 14.2, "distancia": 100})
    sesion(api, 9, "Plancha isométrica", "Abdomen", {"tiempo": 75})
    # A 200 m es la primera vez: no supera nada. A 100 m baja 0,4 s.
    sesion(api, 10, "Sprint", "Pierna", {"tiempo": 30, "distancia": 200}, {"tiempo": 13.8, "distancia": 100})

    recientes = tablero(api)["records"]["recientes"]

    assert [(r["nombre"], r["tiempo"], r["distancia"], r["mejora"]) for r in recientes] == [
        ("Sprint", 13.8, 100, {"tipo": "s", "valor": -0.4}),
        ("Plancha isométrica", 75, None, {"tipo": "s", "valor": 15}),
    ]
    assert recientes[0]["reps"] is None


def test_mas_tiempo_con_mas_peso_mejora_en_kg(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    sesion(api, 3, "Plancha isométrica", "Abdomen", {"tiempo": 60})
    sesion(api, 9, "Plancha isométrica", "Abdomen", {"tiempo": 40, "peso": 10})

    [record] = tablero(api)["records"]["recientes"]

    assert record["mejora"] == {"tipo": "kg", "valor": 10.0}


def test_progreso_lista_los_records_por_tiempo_y_por_distancia(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 3, "Press de banca", "Pecho", {"peso": 50, "reps": 10})
    sesion(api, 9, "Sprint", "Pierna", {"tiempo": 14.2, "distancia": 100}, {"tiempo": 30, "distancia": 200})

    respuesta = api.get("/api/progreso/")
    assert respuesta.status_code == 200, respuesta.content
    records = [(r["nombre"], r["reps"], r["tiempo"], r["distancia"]) for r in respuesta.json()["records"]]

    assert records == [("Press de banca", 10, None, None), ("Sprint", None, 14.2, 100), ("Sprint", None, 30, 200)]
