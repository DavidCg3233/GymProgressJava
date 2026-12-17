"""Guardar una sesión con ejercicios por tiempo como rutina, por la API (T-011-26).

Spec 008 (RF-008-06, 07) con la medida de la spec 011 (plan 2.3).
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from rutinas.models import GrupoMuscular, Rutina

from .conftest import nuevo_id
from tests.catalogo_de_base import id_para

pytestmark = pytest.mark.django_db


def por_tiempo(api, nombre, gana, clave_grupo):
    grupo = GrupoMuscular.objects.get(usuario=api.cuenta, clave=clave_grupo)
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{id_para(api.cuenta, nombre)}/", nombre=nombre, grupo=str(grupo.pk), control="tiempo", gana=gana
    )
    assert respuesta.status_code == 200, respuesta.content
    return respuesta.json()["ejercicio"]["id"]


def sesion_con(api, ejercicios):
    """[(nombre, grupo, [{"tiempo": s, "distancia": m}, ...]), ...], terminada hace un rato."""
    inicio = timezone.now() - timedelta(hours=1)
    sesion = api.sesion(inicio=inicio)
    for orden, (nombre, grupo, series) in enumerate(ejercicios, start=1):
        id_ejercicio = api.ejercicio(sesion, nombre=nombre, grupo=grupo, orden=orden, momento=inicio)
        for numero, campos in enumerate(series, start=1):
            respuesta = api.put(
                f"/api/series/{nuevo_id()}/",
                ejercicio=id_ejercicio, numero=numero, peso=0, confirmada=True, momento=inicio.isoformat(), **campos,
            )
            assert respuesta.status_code == 200, respuesta.content
    assert api.terminar(sesion, inicio).status_code == 200
    return sesion


def a_rutina(api, sesion, **datos):
    return api.client.post(f"/api/sesiones/{sesion}/a-rutina/", data=datos, content_type="application/json")


def previstos(rutina):
    return [(p.ejercicio.nombre, p.series, p.reps, p.tiempo, p.distancia) for p in rutina.ejercicios.order_by("orden")]


@pytest.fixture
def ejercicios(api):
    return {
        "plancha": por_tiempo(api, "Plancha isométrica", "mas", "abdomen"),
        "sprint": por_tiempo(api, "Sprint", "menos", "pierna"),
    }


def test_una_sesion_con_plancha_y_sprint_se_vuelve_rutina_nueva(api, ejercicios):
    sesion = sesion_con(
        api,
        [
            ("Plancha isométrica", "Abdomen", [{"tiempo": 45}, {"tiempo": 55}]),
            ("Sprint", "Pierna", [{"tiempo": 14.2, "distancia": 100}, {"tiempo": 13.8, "distancia": 100}]),
        ],
    )

    vista = a_rutina(api, sesion, modo="nueva", confirmar=False).json()
    id_rutina = nuevo_id()
    respuesta = a_rutina(api, sesion, modo="nueva", id_rutina=id_rutina, nombre="Pista", dias=[], confirmar=True)

    assert [c["despues"] for c in vista["cambios"]] == [
        {"peso": 0.0, "reps": None, "tiempo": 55, "distancia": None},
        {"peso": 0.0, "reps": None, "tiempo": 13.8, "distancia": 100},
    ]
    assert respuesta.status_code == 200, respuesta.content
    assert previstos(Rutina.objects.get(pk=id_rutina)) == [
        ("Plancha isométrica", 2, None, 550, None),
        ("Sprint", 2, None, 138, 100),
    ]


def test_actualizar_mejora_el_sprint_a_la_misma_distancia(api, ejercicios):
    id_rutina = nuevo_id()
    guardada = api.put(
        f"/api/rutinas/{id_rutina}/",
        nombre="Pista",
        dias=[],
        ejercicios=[{"ejercicio": ejercicios["sprint"], "series": 6, "tiempo": 15, "distancia": 100, "peso": 0}],
    )
    assert guardada.status_code == 200, guardada.content
    sesion = sesion_con(api, [("Sprint", "Pierna", [{"tiempo": 14.2, "distancia": 100}])])

    vista = a_rutina(api, sesion, modo="actualizar", rutina=id_rutina, confirmar=False).json()
    respuesta = a_rutina(api, sesion, modo="actualizar", rutina=id_rutina, confirmar=True)

    assert vista["cambios"] == [
        {
            "tipo": "mejora",
            "nombre": "Sprint",
            "series": 6,
            "antes": {"peso": 0.0, "reps": None, "tiempo": 15, "distancia": 100},
            "despues": {"peso": 0.0, "reps": None, "tiempo": 14.2, "distancia": 100},
        }
    ]
    assert respuesta.status_code == 200, respuesta.content
    assert previstos(Rutina.objects.get(pk=id_rutina)) == [("Sprint", 6, None, 142, 100)]
