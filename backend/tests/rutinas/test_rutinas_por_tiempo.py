"""Rutinas con ejercicios por tiempo, por la API (T-011-07).

Spec 011 · RF-011-04 · RN-011-04 a 06 · CA-011-04a, 04b.
La API lleva el tiempo en segundos; la base, en décimas.
"""

import pytest

from rutinas.models import Ejercicio, GrupoMuscular, RutinaEjercicio

from .conftest import nuevo_id
from tests.catalogo_de_base import id_para

pytestmark = pytest.mark.django_db


def grupo(api, clave):
    return str(GrupoMuscular.objects.get(usuario=api.cuenta, clave=clave).pk)


def por_tiempo(api, nombre, gana, clave_grupo="pierna"):
    id = id_para(api.cuenta, nombre)
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{id}/", nombre=nombre, grupo=grupo(api, clave_grupo), control="tiempo", gana=gana
    )
    assert respuesta.status_code == 200, respuesta.content
    return id


def de_reps(api, clave):
    return str(Ejercicio.objects.get(usuario=api.cuenta, clave=clave).pk)


def guardar(api, *previstos, id=None):
    return api.put(f"/api/rutinas/{id or nuevo_id()}/", nombre="Pista", dias=[], ejercicios=list(previstos))


@pytest.fixture
def sprint(api):
    return por_tiempo(api, "Sprint", "menos")


@pytest.fixture
def plancha(api):
    # "Plancha" del catálogo de base es por reps; esta es otra, por tiempo.
    return por_tiempo(api, "Plancha isométrica", "mas", "abdomen")


def test_ca_011_04a_una_rutina_con_ejercicios_por_tiempo(api, sprint, plancha):
    respuesta = guardar(
        api,
        {"ejercicio": sprint, "series": 6, "tiempo": 15, "distancia": 100, "peso": 0},
        {"ejercicio": plancha, "series": 3, "tiempo": 45, "peso": 10},
        {"ejercicio": de_reps(api, "press de banca"), "series": 4, "reps": 10, "peso": 60},
    )

    assert respuesta.status_code == 200, respuesta.content
    ejercicios = respuesta.json()["rutina"]["ejercicios"]
    assert [(e["nombre"], e["series"], e["reps"], e["tiempo"], e["distancia"], e["peso"]) for e in ejercicios] == [
        ("Sprint", 6, None, 15, 100, 0),
        ("Plancha isométrica", 3, None, 45, None, 10),
        ("Press de banca", 4, 10, None, None, 60),
    ]
    assert [(e["control"], e["gana"]) for e in ejercicios] == [("tiempo", "menos"), ("tiempo", "mas"), ("reps", "")]
    # En la base, en décimas de segundo.
    assert list(RutinaEjercicio.objects.order_by("orden").values_list("tiempo", flat=True)) == [150, 450, None]


def test_el_tiempo_admite_una_decima(api, sprint):
    respuesta = guardar(api, {"ejercicio": sprint, "series": 1, "tiempo": 13.8, "distancia": 100, "peso": 0})

    assert respuesta.status_code == 200, respuesta.content
    assert respuesta.json()["rutina"]["ejercicios"][0]["tiempo"] == 13.8


@pytest.mark.parametrize(
    ("campos", "mensaje"),
    [
        pytest.param({"tiempo": 0}, "El tiempo debe estar entre 1 s y 60 min.", id="0 s"),
        pytest.param({"tiempo": 3601}, "El tiempo debe estar entre 1 s y 60 min.", id="3601 s"),
        pytest.param({"tiempo": 12.34}, "El tiempo admite una sola décima.", id="12,34 s"),
        pytest.param({"tiempo": 15, "distancia": 0}, "La distancia debe estar entre 1 m y 50 km.", id="0 m"),
        pytest.param({"tiempo": 15, "distancia": 50001}, "La distancia debe estar entre 1 m y 50 km.", id="50001 m"),
        pytest.param({"tiempo": 15, "distancia": 99.5}, "La distancia va en metros enteros.", id="metros con decimales"),
        pytest.param({}, "Escribe el tiempo.", id="sin tiempo"),
        pytest.param({"reps": 10}, "Este ejercicio se mide por tiempo.", id="reps en uno por tiempo"),
        pytest.param({"tiempo": 15, "reps": 10}, "Este ejercicio se mide por tiempo.", id="reps y tiempo"),
    ],
)
def test_ca_011_04b_un_tiempo_o_una_distancia_fuera_de_regla_se_rechaza(api, sprint, campos, mensaje):
    respuesta = guardar(api, {"ejercicio": sprint, "series": 3, "peso": 0, **campos})

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, mensaje)
    assert not RutinaEjercicio.objects.exists()


@pytest.mark.parametrize(
    "campos",
    [
        pytest.param({"reps": 10, "tiempo": 15}, id="tiempo en uno por reps"),
        pytest.param({"reps": 10, "distancia": 100}, id="distancia en uno por reps"),
    ],
)
def test_un_ejercicio_por_reps_no_lleva_tiempo_ni_distancia(api, campos):
    respuesta = guardar(api, {"ejercicio": de_reps(api, "press de banca"), "series": 3, "peso": 50, **campos})

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, "Este ejercicio se mide por reps.")


def test_un_cliente_viejo_que_manda_tiempo_nulo_sigue_guardando_por_reps(api):
    respuesta = guardar(
        api, {"ejercicio": de_reps(api, "press de banca"), "series": 3, "reps": 10, "tiempo": None, "peso": 50}
    )

    assert respuesta.status_code == 200, respuesta.content


def test_duplicar_copia_el_tiempo_y_la_distancia(api, sprint):
    id = nuevo_id()
    guardar(api, {"ejercicio": sprint, "series": 6, "tiempo": 15, "distancia": 100, "peso": 0}, id=id)

    respuesta = api.client.post(
        f"/api/rutinas/{id}/duplicar/", data={"id_copia": nuevo_id()}, content_type="application/json"
    )

    assert respuesta.status_code == 200, respuesta.content
    copia = respuesta.json()["rutina"]["ejercicios"][0]
    assert (copia["reps"], copia["tiempo"], copia["distancia"]) == (None, 15, 100)
