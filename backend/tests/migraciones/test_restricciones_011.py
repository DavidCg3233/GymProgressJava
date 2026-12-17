"""Migración 2 de la spec 011: las restricciones en la base (T-011-05).

Plan 011, 4.2: ni un error del código puede guardar una serie con reps y
tiempo a la vez. Estas pruebas escriben directo en la base, sin las reglas.
"""

import uuid
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.utils import timezone

from rutinas.models import Ejercicio, Rutina, RutinaEjercicio
from sesiones.models import Serie, Sesion, SesionEjercicio

pytestmark = pytest.mark.django_db


@pytest.fixture
def cuenta():
    return get_user_model().objects.create_user(usuario="limites", correo="limites@example.test", nombre="Limites")


@pytest.fixture
def hecho(cuenta):
    sesion = Sesion.objects.create(id=uuid.uuid4(), usuario=cuenta, nombre="Core", inicio=timezone.now())
    return SesionEjercicio.objects.create(
        id=uuid.uuid4(), sesion=sesion, nombre="Plancha", clave="plancha", grupo="Abdomen", orden=1,
        control="tiempo", gana="mas",
    )


@pytest.fixture
def previsto(cuenta):
    rutina = Rutina.objects.create(id=uuid.uuid4(), usuario=cuenta, nombre="Core")
    return lambda **campos: RutinaEjercicio(
        rutina=rutina, ejercicio=Ejercicio.objects.filter(usuario=cuenta).first(), orden=1, series=3,
        peso=Decimal(0), **campos,
    )


def serie(hecho, **campos):
    return Serie(id=uuid.uuid4(), ejercicio=hecho, numero=1, peso=Decimal(0), **campos)


def rechaza(objeto):
    with pytest.raises(IntegrityError), transaction.atomic():
        objeto.save()


@pytest.mark.parametrize(
    "campos",
    [
        pytest.param({"reps": 10, "tiempo": 450}, id="reps y tiempo a la vez"),
        pytest.param({}, id="ni reps ni tiempo"),
        pytest.param({"tiempo": 0}, id="tiempo 0"),
        pytest.param({"tiempo": 9}, id="menos de 1 s"),
        pytest.param({"tiempo": 36001}, id="mas de 60 min"),
        pytest.param({"tiempo": 450, "distancia": 0}, id="distancia 0"),
        pytest.param({"tiempo": 450, "distancia": 50001}, id="mas de 50 km"),
    ],
)
def test_la_base_rechaza_una_serie_que_no_cumple(hecho, campos):
    rechaza(serie(hecho, **campos))


@pytest.mark.parametrize(
    "campos",
    [
        pytest.param({"reps": 10}, id="por reps"),
        pytest.param({"tiempo": 450}, id="por tiempo"),
        pytest.param({"tiempo": 138, "distancia": 100}, id="por tiempo con distancia"),
        pytest.param({"tiempo": 36000, "distancia": 50000}, id="los maximos"),
    ],
)
def test_la_base_acepta_una_serie_que_cumple(hecho, campos):
    serie(hecho, **campos).save()


@pytest.mark.parametrize(
    "campos",
    [
        pytest.param({"reps": 10, "tiempo": 450}, id="reps y tiempo a la vez"),
        pytest.param({}, id="ni reps ni tiempo"),
        pytest.param({"tiempo": 0}, id="tiempo 0"),
        pytest.param({"tiempo": 450, "distancia": 0}, id="distancia 0"),
    ],
)
def test_la_base_rechaza_un_previsto_que_no_cumple(previsto, campos):
    rechaza(previsto(**campos))


def test_la_base_acepta_un_previsto_por_tiempo(previsto):
    previsto(tiempo=450, distancia=100).save()


@pytest.mark.parametrize(
    ("control", "gana"),
    [
        pytest.param("reps", "mas", id="reps con gana"),
        pytest.param("tiempo", "", id="tiempo sin gana"),
        pytest.param("tiempo", "igual", id="gana que no existe"),
        pytest.param("peso", "", id="control que no existe"),
    ],
)
def test_la_base_rechaza_un_control_que_no_cumple(cuenta, hecho, control, gana):
    ejercicio = Ejercicio.objects.filter(usuario=cuenta).first()
    ejercicio.control, ejercicio.gana = control, gana
    rechaza(ejercicio)
    hecho.control, hecho.gana = control, gana
    rechaza(hecho)


def test_la_base_rechaza_una_cualidad_que_no_existe(cuenta):
    ejercicio = Ejercicio.objects.filter(usuario=cuenta).first()
    ejercicio.cualidad = "agilidad"
    rechaza(ejercicio)
