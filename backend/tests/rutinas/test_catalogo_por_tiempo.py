"""El catálogo con tipo de control y "Gana", por la API (T-011-06).

Spec 011 · RF-011-01 a 03 · RN-011-01 a 03 · CA-011-01a, 01b, 03a.
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from rutinas.models import Ejercicio, GrupoMuscular
from sesiones.models import Serie, Sesion, SesionEjercicio

from .conftest import nuevo_id
from .test_api_catalogo import rutina_con

pytestmark = pytest.mark.django_db


def grupo(api, clave):
    return str(GrupoMuscular.objects.get(usuario=api.cuenta, clave=clave).pk)


def guardar(api, id, **datos):
    return api.put(f"/api/catalogo/ejercicios/{id}/", **datos)


def plancha(api):
    return Ejercicio.objects.get(usuario=api.cuenta, clave="plancha")


def crunch(api):
    return Ejercicio.objects.get(usuario=api.cuenta, clave="crunch")


def test_ca_011_01a_crear_un_ejercicio_por_tiempo(api):
    id = nuevo_id()

    respuesta = guardar(api, id, nombre="Plancha lateral", grupo=grupo(api, "abdomen"), control="tiempo", gana="mas")

    assert respuesta.status_code == 200, respuesta.content
    assert respuesta.json()["ejercicio"] | {"id": None, "grupo": None} == {
        "id": None,
        "nombre": "Plancha lateral",
        "grupo": None,
        "control": "tiempo",
        "gana": "mas",
        "cualidad": "",
    }
    banca = Ejercicio.objects.get(usuario=api.cuenta, clave="press de banca")
    assert (banca.control, banca.gana) == ("reps", "")


def test_ca_011_01b_por_tiempo_sin_gana_no_se_guarda(api):
    id = nuevo_id()

    respuesta = guardar(api, id, nombre="Sprint corto", grupo=grupo(api, "pierna"), control="tiempo")

    assert respuesta.status_code == 400
    assert respuesta.json()["mensaje"] == "Elige si gana más tiempo o menos tiempo."
    assert not Ejercicio.objects.filter(pk=id).exists()


@pytest.mark.parametrize(
    ("datos", "mensaje"),
    [
        pytest.param({"control": "peso"}, "Elige cómo se mide: reps o tiempo.", id="control desconocido"),
        pytest.param({"control": "tiempo", "gana": "igual"}, "Elige si gana más tiempo o menos tiempo.", id="gana desconocido"),
    ],
)
def test_un_control_que_no_existe_se_rechaza(api, datos, mensaje):
    respuesta = guardar(api, nuevo_id(), nombre="Raro", grupo=grupo(api, "pierna"), **datos)

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, mensaje)


def test_por_reps_no_lleva_gana(api):
    id = nuevo_id()

    respuesta = guardar(api, id, nombre="Burpees", grupo=grupo(api, "pierna"), control="reps", gana="mas")

    assert respuesta.status_code == 200
    assert (respuesta.json()["ejercicio"]["control"], respuesta.json()["ejercicio"]["gana"]) == ("reps", "")


def test_sin_control_un_cliente_viejo_no_cambia_el_tipo(api):
    id = nuevo_id()
    guardar(api, id, nombre="Colgarse", grupo=grupo(api, "espalda"), control="tiempo", gana="mas")

    # Una pantalla de antes de la 011 solo manda nombre y grupo.
    respuesta = guardar(api, id, nombre="Colgarse de la barra", grupo=grupo(api, "espalda"))

    assert respuesta.status_code == 200
    assert (respuesta.json()["ejercicio"]["control"], respuesta.json()["ejercicio"]["gana"]) == ("tiempo", "mas")
    nuevo = guardar(api, nuevo_id(), nombre="Dips", grupo=grupo(api, "pecho")).json()["ejercicio"]
    assert (nuevo["control"], nuevo["gana"]) == ("reps", "")


def test_ca_011_03a_con_series_registradas_el_tipo_no_cambia_y_el_nombre_si(api):
    # Desde la migración 3 la Plancha de base ya es por tiempo: se prueba con el Crunch.
    api.sesion_terminada([(0, 20)], timezone.now() - timedelta(days=1), ejercicio="Crunch", grupo="Abdomen")
    id = str(crunch(api).pk)

    cambio = guardar(api, id, nombre="Crunch", grupo=grupo(api, "abdomen"), control="tiempo", gana="mas")
    nombre = guardar(api, id, nombre="Crunch inverso", grupo=grupo(api, "abdomen"), control="reps")

    assert (cambio.status_code, cambio.json()["mensaje"]) == (400, "Ya tiene series registradas: crea otro ejercicio.")
    assert nombre.status_code == 200
    assert (inverso := Ejercicio.objects.get(pk=id)).nombre == "Crunch inverso"
    assert inverso.control == "reps"


def test_en_una_rutina_el_tipo_tampoco_cambia(api):
    rutina_con(api, "crunch", nombre="Core")

    respuesta = guardar(api, str(crunch(api).pk), nombre="Crunch", grupo=grupo(api, "abdomen"), control="tiempo", gana="mas")

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, "Ya está en una rutina: crea otro ejercicio.")
    assert crunch(api).control == "reps"


def test_gana_tampoco_cambia_con_series_registradas(api):
    id = nuevo_id()
    guardar(api, id, nombre="Sprint corto", grupo=grupo(api, "pierna"), control="tiempo", gana="menos")
    # Se escribe directo en la base: las series por tiempo por la API llegan en T-011-08.
    ayer = timezone.now() - timedelta(days=1)
    sesion = Sesion.objects.create(id=nuevo_id(), usuario=api.cuenta, nombre="Pista", inicio=ayer, fin=ayer)
    hecho = SesionEjercicio.objects.create(
        id=nuevo_id(), sesion=sesion, nombre="Sprint corto", clave="sprint corto", grupo="Pierna",
        ejercicio_id=id, orden=1, control="tiempo", gana="menos",
    )
    Serie.objects.create(id=nuevo_id(), ejercicio=hecho, numero=1, peso=0, tiempo=142, confirmada=True)

    respuesta = guardar(api, id, nombre="Sprint corto", grupo=grupo(api, "pierna"), control="tiempo", gana="mas")

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, "Ya tiene series registradas: crea otro ejercicio.")
