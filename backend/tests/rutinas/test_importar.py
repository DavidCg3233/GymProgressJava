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


# --- T-010-05: bordes y permisos ------------------------------------------------------


def test_repetir_el_pedido_devuelve_la_misma_rutina(api):
    id_rutina = nuevo_id()
    primera = importar(api, "Pierna\nSentadilla 4x8", id_rutina=id_rutina)

    segunda = importar(api, "Pierna\nSentadilla 4x8", id_rutina=id_rutina)

    assert (primera.status_code, segunda.status_code) == (200, 200)
    assert segunda.json()["rutina"]["id"] == id_rutina
    assert Rutina.objects.filter(usuario=api.cuenta, nombre="Pierna").count() == 1


def test_el_grupo_de_otra_cuenta_no_existe_y_no_crea_nada(api, otra):
    respuesta = importar(api, "Espalda B\nRemo Meadows 4x10", grupos={"remo meadows": grupo(otra.cuenta, "Espalda")})

    assert respuesta.status_code == 400
    assert respuesta.json()["mensaje"] == "Ese grupo no existe."
    assert not Ejercicio.objects.filter(clave="remo meadows").exists()
    assert not Rutina.objects.filter(nombre="Espalda B").exists()


def test_el_id_de_una_rutina_ajena_responde_404(api, otra):
    id_ajeno = nuevo_id()
    assert importar(otra, "Pierna\nSentadilla 4x8", id_rutina=id_ajeno).status_code == 200

    respuesta = importar(api, "Pierna\nSentadilla 4x8", id_rutina=id_ajeno)

    assert respuesta.status_code == 404
    assert not Rutina.objects.filter(usuario=api.cuenta).exists()


def test_todo_o_nada_si_la_rutina_falla_no_quedan_ejercicios_sueltos(api):
    # El nombre repetido lo descubre guardar_rutina, después de crear el ejercicio nuevo.
    assert importar(api, "Pierna\nSentadilla 4x8").status_code == 200

    respuesta = importar(api, "Pierna\nRemo Meadows 4x10", grupos={"remo meadows": grupo(api.cuenta, "Espalda")})

    assert respuesta.status_code == 400
    assert not Ejercicio.objects.filter(usuario=api.cuenta, clave="remo meadows").exists()


def test_mas_de_5000_caracteres_se_rechaza(api):
    respuesta = importar(api, "Pierna\nSentadilla 4x8\n" + "x" * 5000)

    assert respuesta.status_code == 400
    assert "5.000" in respuesta.json()["mensaje"]
    assert not Rutina.objects.filter(usuario=api.cuenta).exists()


@pytest.mark.parametrize(
    "datos",
    [
        {"id_rutina": "no-es-un-id", "texto": "Pierna\nSentadilla 4x8"},
        {"texto": 123},
        {"texto": "Pierna\nSentadilla 4x8", "grupos": ["no", "es", "un", "diccionario"]},
    ],
)
def test_una_peticion_mal_formada_responde_400(api, datos):
    respuesta = api.client.post(IMPORTAR, data={"id_rutina": nuevo_id(), **datos}, content_type="application/json")

    assert respuesta.status_code == 400
    assert not Rutina.objects.filter(usuario=api.cuenta).exists()


def test_sin_acceso_responde_401(anonimo):
    respuesta = importar(anonimo, "Pierna\nSentadilla 4x8")

    assert respuesta.status_code == 401


def test_el_nombre_con_html_se_guarda_como_texto(api):
    # RNF-010-03: se guarda tal cual; la pantalla lo pinta como texto (T-010-09).
    respuesta = importar(api, "<img src=x onerror=alert(1)>\nSentadilla 4x8")

    assert respuesta.status_code == 200
    assert respuesta.json()["rutina"]["nombre"] == "<img src=x onerror=alert(1)>"
