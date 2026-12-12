"""Récords de los ejercicios por tiempo en el arranque (T-011-09).

Spec 011 · RF-011-06 · RN-011-08, 09 · CA-011-06a, 06b.
El récord viaja en segundos. Si gana menos tiempo, hay uno por distancia,
con la distancia como clave ("" sin distancia), como lo lee el celular.
"""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from rutinas.models import GrupoMuscular

from .conftest import nuevo_id
from tests.catalogo_de_base import id_para

pytestmark = pytest.mark.django_db

BOGOTA = ZoneInfo("America/Bogota")


@pytest.fixture
def martes_10(reloj, api):
    from .conftest import BACKEND

    reloj._ahora = datetime(2026, 11, 10, 20, tzinfo=BOGOTA)
    api.client.force_login(api.cuenta, backend=BACKEND)
    return reloj


def por_tiempo(api, nombre, gana, clave_grupo):
    grupo = GrupoMuscular.objects.get(usuario=api.cuenta, clave=clave_grupo)
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{id_para(api.cuenta, nombre)}/", nombre=nombre, grupo=str(grupo.pk), control="tiempo", gana=gana
    )
    assert respuesta.status_code == 200, respuesta.content


def sesion(api, dia, nombre, grupo, *series):
    """Una sesión terminada con las series dadas: [{"peso", "tiempo", "distancia"}, ...]."""
    inicio = datetime(2026, 11, dia, 18, tzinfo=BOGOTA)
    id = api.sesion(inicio=inicio)
    ejercicio = api.ejercicio(id, nombre=nombre, grupo=grupo, momento=inicio)
    for numero, campos in enumerate(series, start=1):
        respuesta = api.put(
            f"/api/series/{nuevo_id()}/",
            ejercicio=ejercicio, numero=numero, confirmada=True, momento=inicio.isoformat(), **({"peso": 0} | campos),
        )
        assert respuesta.status_code == 200, respuesta.content
    assert api.terminar(id, inicio, fin=inicio + timedelta(hours=1)).status_code == 200


def arranque(api):
    respuesta = api.get("/api/arranque/")
    assert respuesta.status_code == 200
    return respuesta.json()


def test_ca_011_06a_mas_tiempo_gana_el_que_tiene_mas_peso(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    sesion(api, 3, "Plancha isométrica", "Abdomen", {"tiempo": 60}, {"tiempo": 75}, {"tiempo": 40, "peso": 10})

    assert arranque(api)["records"]["plancha isometrica"] == {"peso": 10.0, "tiempo": 40, "distancia": None}


def test_ca_011_06a_sin_la_serie_con_peso_gana_el_mayor_tiempo(api, martes_10):
    por_tiempo(api, "Plancha isométrica", "mas", "abdomen")
    sesion(api, 3, "Plancha isométrica", "Abdomen", {"tiempo": 60}, {"tiempo": 75})

    assert arranque(api)["records"]["plancha isometrica"] == {"peso": 0.0, "tiempo": 75, "distancia": None}


def test_ca_011_06b_menos_tiempo_tiene_un_record_por_distancia(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 3, "Sprint", "Pierna", {"tiempo": 14.2, "distancia": 100}, {"tiempo": 29, "distancia": 200})
    sesion(api, 5, "Sprint", "Pierna", {"tiempo": 13.8, "distancia": 100}, {"tiempo": 31, "distancia": 200})

    assert arranque(api)["records"]["sprint"] == {
        "100": {"peso": 0.0, "tiempo": 13.8, "distancia": 100},
        "200": {"peso": 0.0, "tiempo": 29, "distancia": 200},
    }


def test_menos_tiempo_sin_distancia_usa_la_clave_vacia(api, martes_10):
    por_tiempo(api, "Cuerda", "menos", "pierna")
    sesion(api, 3, "Cuerda", "Pierna", {"tiempo": 50}, {"tiempo": 45})

    assert arranque(api)["records"]["cuerda"] == {"": {"peso": 0.0, "tiempo": 45, "distancia": None}}


def test_los_records_por_reps_no_cambian_de_forma(api, martes_10):
    """RNF-011-02: un celular sin actualizar sigue leyendo {peso, reps}."""
    api.sesion_terminada([(30, 10), (35, 5)], inicio=datetime(2026, 11, 3, 18, tzinfo=BOGOTA))

    assert arranque(api)["records"] == {"press inclinado": {"peso": 35.0, "reps": 5}}


def test_la_ultima_vez_trae_el_tiempo_y_la_distancia(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")
    sesion(api, 3, "Sprint", "Pierna", {"tiempo": 14.2, "distancia": 100})

    assert arranque(api)["ultima_vez"]["sprint"]["series"] == [
        {"numero": 1, "peso": 0.0, "reps": None, "tiempo": 14.2, "distancia": 100}
    ]


def test_el_catalogo_del_arranque_trae_como_se_mide(api, martes_10):
    por_tiempo(api, "Sprint", "menos", "pierna")

    sprint = next(e for e in arranque(api)["catalogo"]["ejercicios"] if e["nombre"] == "Sprint")
    assert (sprint["control"], sprint["gana"]) == ("tiempo", "menos")
