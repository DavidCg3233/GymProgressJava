"""Migración 1 de la spec 011: los campos nuevos (T-011-04).

Plan 011, secciones 4.2 y 6 · RNF-011-01: todo lo que existe queda "por reps"
sin cambiar un solo valor, y la migración se puede deshacer.

Se migra la base de verdad hacia atrás, se crean datos con la forma de antes
y se migra hacia adelante y otra vez hacia atrás, mirando que nada cambie.
"""

import uuid
from decimal import Decimal

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone

pytestmark = pytest.mark.django_db(transaction=True)

ANTES = [("rutinas", "0002_catalogo_para_cuentas_existentes"), ("sesiones", "0002_sesion_rutina_sesionejercicio_ejercicio")]
DESPUES = [("rutinas", "0003_ejercicios_por_tiempo"), ("sesiones", "0003_series_por_tiempo")]


def migrar(destino):
    """Lleva la base a `destino` y devuelve los modelos de ese momento.

    Las demás apps quedan en su última versión, y sus modelos también se piden así.
    """
    ejecutor = MigrationExecutor(connection)
    ejecutor.migrate(destino)
    apps_migradas = {app for app, _ in destino}
    resto = [nodo for nodo in ejecutor.loader.graph.leaf_nodes() if nodo[0] not in apps_migradas]
    return MigrationExecutor(connection).loader.project_state(destino + resto).apps


@pytest.fixture
def antes():
    """La base como estaba antes de la 011; al final vuelve a la última versión."""
    apps = migrar(ANTES)
    yield apps
    ejecutor = MigrationExecutor(connection)
    ejecutor.migrate(ejecutor.loader.graph.leaf_nodes())


def sembrar(apps):
    """Una cuenta con un ejercicio, una rutina y una sesión con dos series, con la forma de antes."""
    # Con los modelos de ese momento: así no corre la señal que carga el catálogo de base.
    cuenta = apps.get_model("cuentas", "Usuario").objects.create(
        usuario="migra", correo="migra@example.test", nombre="Migra", password="!"
    )
    grupo = apps.get_model("rutinas", "GrupoMuscular").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Abdomen", clave="abdomen"
    )
    plancha = apps.get_model("rutinas", "Ejercicio").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Plancha", clave="plancha", grupo=grupo
    )
    rutina = apps.get_model("rutinas", "Rutina").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Core", clave="core", dias=1
    )
    apps.get_model("rutinas", "RutinaEjercicio").objects.create(
        rutina=rutina, ejercicio=plancha, orden=1, series=3, reps=45, peso=Decimal("0")
    )
    sesion = apps.get_model("sesiones", "Sesion").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Core", inicio=timezone.now(), fin=timezone.now()
    )
    hecho = apps.get_model("sesiones", "SesionEjercicio").objects.create(
        id=uuid.uuid4(), sesion=sesion, nombre="Plancha", clave="plancha", grupo="Abdomen", ejercicio=plancha, orden=1
    )
    Serie = apps.get_model("sesiones", "Serie")
    Serie.objects.create(id=uuid.uuid4(), ejercicio=hecho, numero=1, peso=Decimal("0"), reps=45, confirmada=True)
    Serie.objects.create(id=uuid.uuid4(), ejercicio=hecho, numero=2, peso=Decimal("10"), reps=40, confirmada=True)


def huella(apps):
    """Los valores que no pueden cambiar (RNF-011-01)."""
    return {
        "previstos": list(
            apps.get_model("rutinas", "RutinaEjercicio").objects.values_list("series", "reps", "peso").order_by("orden")
        ),
        "series": list(
            apps.get_model("sesiones", "Serie").objects.values_list("numero", "peso", "reps", "confirmada").order_by("numero")
        ),
        "ejercicios": list(
            apps.get_model("rutinas", "Ejercicio").objects.values_list("nombre", "grupo__nombre").order_by("clave")
        ),
    }


def test_lo_que_existe_queda_por_reps_sin_cambiar_un_valor(antes):
    sembrar(antes)
    inicial = huella(antes)

    despues = migrar(DESPUES)

    assert huella(despues) == inicial
    assert set(despues.get_model("rutinas", "Ejercicio").objects.values_list("control", "gana", "cualidad")) == {
        ("reps", "", "")
    }
    assert list(despues.get_model("sesiones", "SesionEjercicio").objects.values_list("control", "gana")) == [("reps", "")]
    assert set(despues.get_model("sesiones", "Serie").objects.values_list("tiempo", "distancia")) == {(None, None)}
    assert list(despues.get_model("rutinas", "RutinaEjercicio").objects.values_list("tiempo", "distancia")) == [
        (None, None)
    ]


def test_la_migracion_se_puede_deshacer(antes):
    sembrar(antes)
    inicial = huella(antes)
    migrar(DESPUES)

    otra_vez_antes = migrar(ANTES)

    assert huella(otra_vez_antes) == inicial
