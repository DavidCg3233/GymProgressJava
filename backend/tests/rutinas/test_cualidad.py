"""La cualidad de un ejercicio (T-011-19).

Spec 011 · RF-011-10, 11 · RN-011-14 · CA-011-10a por la API.
Opcional, una por ejercicio: Fuerza, Potencia, Velocidad o Resistencia. Solo
es etiqueta y filtro, y se puede cambiar siempre (no depende de las series).
"""

import pytest

from rutinas.models import Ejercicio, GrupoMuscular

from tests.catalogo_de_base import id_para

from .conftest import nuevo_id

pytestmark = pytest.mark.django_db


def grupo(cuenta, clave):
    return str(GrupoMuscular.objects.get(usuario=cuenta, clave=clave).pk)


def poner(api, ejercicio, **campos):
    datos = {"nombre": ejercicio.nombre, "grupo": str(ejercicio.grupo_id)} | campos
    return api.put(f"/api/catalogo/ejercicios/{ejercicio.pk}/", **datos)


def test_ca_011_10a_sprint_queda_en_velocidad_y_press_sin_cualidad(api):
    # Sprint viene en el catálogo de base (RN-011-15): se le quita la cualidad y se le vuelve a poner.
    id = id_para(api.cuenta, "Sprint")
    assert api.put(f"/api/catalogo/ejercicios/{id}/", nombre="Sprint", grupo=grupo(api.cuenta, "pierna"), cualidad="").status_code == 200
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{id}/", nombre="Sprint", grupo=grupo(api.cuenta, "pierna"),
        control="tiempo", gana="menos", cualidad="velocidad",
    )
    assert respuesta.status_code == 200, respuesta.content
    assert respuesta.json()["ejercicio"]["cualidad"] == "velocidad"

    catalogo = {e["nombre"]: e["cualidad"] for e in api.get("/api/catalogo/").json()["ejercicios"]}
    assert catalogo["Sprint"] == "velocidad"
    assert catalogo["Press de banca"] == ""


def test_sin_cualidad_en_el_envio_no_cambia_y_vacia_la_quita(api):
    press = Ejercicio.objects.get(usuario=api.cuenta, clave="press de banca")
    assert poner(api, press, cualidad="fuerza").status_code == 200

    assert poner(api, press).json()["ejercicio"]["cualidad"] == "fuerza"
    assert poner(api, press, cualidad="").json()["ejercicio"]["cualidad"] == ""


def test_una_cualidad_que_no_existe_se_rechaza(api):
    press = Ejercicio.objects.get(usuario=api.cuenta, clave="press de banca")

    respuesta = poner(api, press, cualidad="flexibilidad")

    assert respuesta.status_code == 400
    assert "Fuerza, Potencia, Velocidad o Resistencia" in respuesta.json()["mensaje"]


def test_la_cualidad_cambia_aunque_el_ejercicio_tenga_rutina(api):
    press = Ejercicio.objects.get(usuario=api.cuenta, clave="press de banca")
    api.put(f"/api/rutinas/{nuevo_id()}/", nombre="Pecho", dias=[], ejercicios=[
        {"ejercicio": str(press.pk), "series": 3, "reps": 10, "peso": 50},
    ])

    assert poner(api, press, cualidad="potencia").status_code == 200
