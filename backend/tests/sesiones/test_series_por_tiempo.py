"""Series por tiempo en las sesiones, por la API (T-011-08).

Spec 011 · RF-011-05 · RN-011-07 · RNF-011-02 · CA-011-05a.
La API lleva el tiempo en segundos; la base, en décimas.
"""

import pytest
from django.utils import timezone

from rutinas.models import Ejercicio, GrupoMuscular
from sesiones.models import Serie, SesionEjercicio

from .conftest import nuevo_id
from tests.catalogo_de_base import id_para

pytestmark = pytest.mark.django_db


def por_tiempo(api, nombre, gana, clave_grupo="abdomen"):
    grupo = GrupoMuscular.objects.get(usuario=api.cuenta, clave=clave_grupo)
    respuesta = api.put(
        f"/api/catalogo/ejercicios/{id_para(api.cuenta, nombre)}/", nombre=nombre, grupo=str(grupo.pk), control="tiempo", gana=gana
    )
    assert respuesta.status_code == 200, respuesta.content


def guardar_serie(api, ejercicio, id=None, **campos):
    datos = {"ejercicio": ejercicio, "numero": 1, "peso": 0, "confirmada": True, "momento": timezone.now().isoformat()}
    return api.put(f"/api/series/{id or nuevo_id()}/", **(datos | campos))


@pytest.fixture
def plancha(api):
    por_tiempo(api, "Plancha isométrica", "mas")
    return api.ejercicio(api.sesion(), nombre="Plancha isométrica", grupo="Abdomen")


@pytest.fixture
def sprint(api):
    por_tiempo(api, "Sprint", "menos", "pierna")
    return api.ejercicio(api.sesion(), nombre="Sprint", grupo="Pierna")


def test_el_ejercicio_de_la_sesion_copia_el_control_del_catalogo(api, plancha):
    hecho = SesionEjercicio.objects.get(pk=plancha)

    assert (hecho.control, hecho.gana) == ("tiempo", "mas")
    sesion = api.get(f"/api/sesiones/{hecho.sesion_id}/").json()["sesion"]
    assert (sesion["ejercicios"][0]["control"], sesion["ejercicios"][0]["gana"]) == ("tiempo", "mas")


def test_un_ejercicio_nuevo_escrito_en_la_sesion_es_por_reps(api):
    """RN-011-16: lo que no está en el catálogo nace por reps, como hoy."""
    id = api.ejercicio(api.sesion(), nombre="Saltos al cajón", grupo="Pierna")

    assert (SesionEjercicio.objects.get(pk=id).control, Ejercicio.objects.get(clave="saltos al cajon").control) == (
        "reps",
        "reps",
    )


def test_ca_011_05a_una_serie_por_tiempo_queda_confirmada(api, plancha):
    id = nuevo_id()

    respuesta = guardar_serie(api, plancha, id=id, tiempo=55)

    assert respuesta.status_code == 200, respuesta.content
    serie = respuesta.json()["serie"]
    assert (serie["reps"], serie["tiempo"], serie["distancia"], serie["confirmada"]) == (None, 55, None, True)
    assert Serie.objects.get(pk=id).tiempo == 550


def test_ca_011_05b_un_sprint_con_distancia_repetido_queda_una_vez(api, sprint):
    id = nuevo_id()

    primera = guardar_serie(api, sprint, id=id, tiempo=14.2, distancia=100)
    repetida = guardar_serie(api, sprint, id=id, tiempo=14.2, distancia=100)

    assert (primera.status_code, repetida.status_code) == (200, 200)
    assert list(Serie.objects.values_list("tiempo", "distancia")) == [(142, 100)]
    assert repetida.json()["serie"]["tiempo"] == 14.2


@pytest.mark.parametrize(
    ("campos", "mensaje"),
    [
        pytest.param({}, "Escribe el tiempo.", id="sin tiempo"),
        pytest.param({"reps": 10}, "Este ejercicio se mide por tiempo.", id="con reps"),
        pytest.param({"tiempo": 0.5}, "El tiempo debe estar entre 1 s y 60 min.", id="medio segundo"),
        pytest.param({"tiempo": 12.34}, "El tiempo admite una sola décima.", id="dos decimas"),
        pytest.param({"tiempo": 15, "distancia": 0}, "La distancia debe estar entre 1 m y 50 km.", id="0 m"),
    ],
)
def test_una_serie_por_tiempo_fuera_de_regla_se_rechaza(api, sprint, campos, mensaje):
    respuesta = guardar_serie(api, sprint, **campos)

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, mensaje)
    assert not Serie.objects.exists()


@pytest.mark.parametrize(
    "campos",
    [pytest.param({"reps": 10, "tiempo": 45}, id="con tiempo"), pytest.param({"reps": 10, "distancia": 100}, id="con distancia")],
)
def test_una_serie_de_reps_con_tiempo_se_rechaza(api, campos):
    ejercicio = api.ejercicio(api.sesion())

    respuesta = guardar_serie(api, ejercicio, **campos)

    assert (respuesta.status_code, respuesta.json()["mensaje"]) == (400, "Este ejercicio se mide por reps.")


def test_un_envio_con_la_forma_de_antes_se_guarda_igual_que_hoy(api):
    """RNF-011-02: una serie que quedó en la cola de un celular sin actualizar."""
    ejercicio = api.ejercicio(api.sesion())
    id = nuevo_id()

    respuesta = api.put(
        f"/api/series/{id}/",
        ejercicio=ejercicio, numero=1, peso=30, reps=10, confirmada=True, momento=timezone.now().isoformat(),
    )

    assert respuesta.status_code == 200, respuesta.content
    serie = Serie.objects.get(pk=id)
    assert (serie.peso, serie.reps, serie.tiempo, serie.distancia) == (30, 10, None, None)
    assert respuesta.json()["serie"] | {"id": None} == {
        "id": None, "numero": 1, "peso": 30.0, "reps": 10, "tiempo": None, "distancia": None, "confirmada": True,
    }


def test_el_control_no_cambia_si_el_ejercicio_ya_tiene_series(api, plancha):
    guardar_serie(api, plancha, tiempo=45)
    hecho = SesionEjercicio.objects.get(pk=plancha)
    # Aunque el catálogo dijera otra cosa (por ejemplo, un dato viejo), la sesión conserva su copia.
    Ejercicio.objects.filter(pk=hecho.ejercicio_id).update(control="reps", gana="")

    respuesta = api.put(
        f"/api/sesiones/{hecho.sesion_id}/ejercicios/{plancha}/",
        nombre="Plancha isométrica", grupo="Abdomen", orden=1, nota="firme", momento=timezone.now().isoformat(),
    )

    assert respuesta.status_code == 200, respuesta.content
    hecho.refresh_from_db()
    assert (hecho.control, hecho.gana, hecho.nota) == ("tiempo", "mas", "firme")
