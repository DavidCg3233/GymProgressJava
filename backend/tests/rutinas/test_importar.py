"""Importar una rutina escrita como texto, por la API (T-010-04 y 05).

Spec 010 · RF-010-04, 05 · RN-010-08 · CA-010-02a, 04a, 04b, 05a · RNF-ACC-06 ·
RNF-010-02, 03 · plan 010, sección 4.2.
"""

import pytest

from rutinas.models import Ejercicio, GrupoMuscular, Rutina

from .conftest import nuevo_id

pytestmark = pytest.mark.django_db

IMPORTAR = "/api/rutinas/importar/"


def importar(api, texto, grupos=None, id_rutina=None):
    datos = {"id_rutina": id_rutina or nuevo_id(), "texto": texto, "grupos": grupos or {}}
    return api.client.post(IMPORTAR, data=datos, content_type="application/json")


def grupo(cuenta, nombre):
    return str(GrupoMuscular.objects.get(usuario=cuenta, nombre=nombre).pk)


def previstos(rutina):
    return [(p.ejercicio.nombre, p.series, p.reps, float(p.peso)) for p in rutina.ejercicios.select_related("ejercicio")]


# --- T-010-04: importar -------------------------------------------------------------


def test_ca_010_02a_guardar_crea_la_rutina_del_texto(api):
    id_rutina = nuevo_id()

    respuesta = importar(api, "Pecho y tríceps\nDías: lunes, jueves\nPress de banca 4x12 @2 50 kg", id_rutina=id_rutina)

    assert respuesta.status_code == 200, respuesta.content
    rutina = Rutina.objects.get(pk=id_rutina, usuario=api.cuenta)
    assert rutina.nombre == "Pecho y tríceps"
    assert respuesta.json()["rutina"]["dias"] == [1, 4]
    assert previstos(rutina) == [("Press de banca", 4, 12, 50.0)]
    assert respuesta.json()["ejercicios_nuevos"] == []


def test_ca_010_04a_un_ejercicio_nuevo_se_crea_con_el_grupo_elegido(api):
    antes = Ejercicio.objects.filter(usuario=api.cuenta).count()

    respuesta = importar(api, "Espalda B\nRemo Meadows 4x10 80 kg", grupos={"remo meadows": grupo(api.cuenta, "Espalda")})

    assert respuesta.status_code == 200, respuesta.content
    nuevo = Ejercicio.objects.get(usuario=api.cuenta, clave="remo meadows")
    assert (nuevo.nombre, nuevo.grupo.nombre) == ("Remo Meadows", "Espalda")
    assert Ejercicio.objects.filter(usuario=api.cuenta).count() == antes + 1
    assert [e["nombre"] for e in respuesta.json()["ejercicios_nuevos"]] == ["Remo Meadows"]
    assert previstos(Rutina.objects.get(usuario=api.cuenta, nombre="Espalda B")) == [("Remo Meadows", 4, 10, 80.0)]


def test_ca_010_04b_el_ejercicio_se_reconoce_sin_mayusculas_ni_tildes(api):
    antes = Ejercicio.objects.filter(usuario=api.cuenta).count()

    respuesta = importar(api, "Pecho C\npress de BANCA 4x12")

    assert respuesta.status_code == 200, respuesta.content
    assert Ejercicio.objects.filter(usuario=api.cuenta).count() == antes
    assert previstos(Rutina.objects.get(usuario=api.cuenta, nombre="Pecho C")) == [("Press de banca", 4, 12, 0.0)]


def test_ca_010_05a_un_nombre_de_rutina_repetido_no_se_guarda(api):
    assert importar(api, "Pierna\nSentadilla 4x8").status_code == 200

    respuesta = importar(api, "Pierna\nPrensa 4x10")

    assert respuesta.status_code == 400
    assert respuesta.json()["mensaje"] == "Ya tienes una rutina con ese nombre."
    assert Rutina.objects.filter(usuario=api.cuenta, nombre="Pierna").count() == 1


def test_una_linea_con_error_responde_su_numero_y_no_guarda_nada(api):
    respuesta = importar(api, "Pecho\nPress de banca 4x12\nFondos 12x4")

    assert respuesta.status_code == 400
    assert respuesta.json()["linea"] == 3
    assert "series" in respuesta.json()["mensaje"]
    assert not Rutina.objects.filter(usuario=api.cuenta, nombre="Pecho").exists()


def test_un_ejercicio_nuevo_sin_grupo_no_se_guarda(api):
    respuesta = importar(api, "Espalda B\nRemo Meadows 4x10")

    assert respuesta.status_code == 400
    assert respuesta.json()["linea"] == 2
    assert "Remo Meadows" in respuesta.json()["mensaje"]
    assert not Ejercicio.objects.filter(usuario=api.cuenta, clave="remo meadows").exists()
