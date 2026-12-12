"""Importar una rutina con ejercicios por tiempo (T-011-18).

Spec 011 · RN-011-13 · CA-011-09a por la API.
Un ejercicio nuevo con tiempo se crea por tiempo con el "Gana" elegido en la
vista previa (`ganas`, por clave). Uno que existe con otro tipo es un error
de su línea, y no se guarda nada.
"""

import pytest

from rutinas.models import Ejercicio, Rutina

from .conftest import nuevo_id

pytestmark = pytest.mark.django_db

IMPORTAR = "/api/rutinas/importar/"


def importar(api, texto, grupos=None, ganas=None, id_rutina=None):
    datos = {"id_rutina": id_rutina or nuevo_id(), "texto": texto, "grupos": grupos or {}}
    if ganas is not None:
        datos["ganas"] = ganas
    return api.client.post(IMPORTAR, data=datos, content_type="application/json")


def _grupo(cuenta, clave):
    from rutinas.models import GrupoMuscular

    return str(GrupoMuscular.objects.get(usuario=cuenta, clave=clave).pk)


def plancha_por_tiempo(api):
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{nuevo_id()}/", nombre="Plancha isométrica", grupo=_grupo(api.cuenta, "abdomen"),
        control="tiempo", gana="mas",
    )
    assert respuesta.status_code == 200, respuesta.content


def test_ca_011_09a_lee_la_plancha_y_crea_el_sprint_por_tiempo(api):
    plancha_por_tiempo(api)
    id_rutina = nuevo_id()

    respuesta = importar(
        api,
        "Pista\nPlancha isométrica 3x1:00 10 kg\nSprint en cuesta 6x15s 100m",
        grupos={"sprint en cuesta": _grupo(api.cuenta, "pierna")},
        ganas={"sprint en cuesta": "menos"},
        id_rutina=id_rutina,
    )

    assert respuesta.status_code == 200, respuesta.content
    previstos = respuesta.json()["rutina"]["ejercicios"]
    assert [(p["nombre"], p["series"], p["reps"], p["tiempo"], p["distancia"], float(p["peso"])) for p in previstos] == [
        ("Plancha isométrica", 3, None, 60, None, 10.0),
        ("Sprint en cuesta", 6, None, 15, 100, 0.0),
    ]
    [nuevo] = respuesta.json()["ejercicios_nuevos"]
    assert (nuevo["nombre"], nuevo["control"], nuevo["gana"]) == ("Sprint en cuesta", "tiempo", "menos")


def test_ca_011_09a_press_de_banca_con_tiempo_es_error_de_su_linea(api):
    id_rutina = nuevo_id()

    respuesta = importar(api, "Pecho\nPress de banca 4x30s", id_rutina=id_rutina)

    assert respuesta.status_code == 400
    assert respuesta.json()["linea"] == 2
    assert "Press de banca se mide en reps" in respuesta.json()["mensaje"]
    assert not Rutina.objects.filter(pk=id_rutina).exists()


def test_un_ejercicio_por_tiempo_con_reps_tambien_es_error(api):
    plancha_por_tiempo(api)

    respuesta = importar(api, "Core\nCrunch 3x20\nPlancha isométrica 3x45")

    assert respuesta.status_code == 400
    assert respuesta.json()["linea"] == 3
    assert "Plancha isométrica se mide en tiempo" in respuesta.json()["mensaje"]


def test_un_nuevo_por_tiempo_sin_gana_pide_elegirlo_y_no_crea_nada(api):
    antes = Ejercicio.objects.filter(usuario=api.cuenta).count()

    respuesta = importar(api, "Pista\nSprint en cuesta 6x15s 100m", grupos={"sprint en cuesta": _grupo(api.cuenta, "pierna")})

    assert respuesta.status_code == 400
    assert respuesta.json()["linea"] == 2
    assert "gana más tiempo o menos tiempo" in respuesta.json()["mensaje"]
    assert Ejercicio.objects.filter(usuario=api.cuenta).count() == antes


def test_un_nuevo_por_reps_sigue_igual_sin_ganas(api):
    respuesta = importar(api, "Espalda\nRemo Meadows 4x10 80 kg", grupos={"remo meadows": _grupo(api.cuenta, "espalda")})

    assert respuesta.status_code == 200, respuesta.content
    [nuevo] = respuesta.json()["ejercicios_nuevos"]
    assert (nuevo["control"], nuevo["gana"]) == ("reps", "")
