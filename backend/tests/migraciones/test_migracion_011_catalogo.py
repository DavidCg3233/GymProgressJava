"""Migración 3 de la spec 011: el catálogo de base (T-011-20).

Spec 011 · RF-011-12 · RN-011-15 · CA-011-12a · plan 011, sección 6.
Una cuenta nueva recibe Plancha por tiempo, Sprint y Remo ergómetro. A una
cuenta que ya existe se le agregan Sprint y Remo ergómetro si faltan, y su
Plancha pasa a tiempo solo si no tiene series ni está en una rutina.
La migración se puede deshacer.
"""

import uuid
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from rutinas.models import Ejercicio

from .test_migracion_011 import migrar

ANTES = [("rutinas", "0004_restricciones_por_tiempo"), ("sesiones", "0004_restricciones_por_tiempo")]
DESPUES = [("rutinas", "0005_catalogo_por_tiempo"), ("sesiones", "0004_restricciones_por_tiempo")]


@pytest.fixture
def antes(transactional_db):
    apps = migrar(ANTES)
    yield apps
    from django.db import connection
    from django.db.migrations.executor import MigrationExecutor

    ejecutor = MigrationExecutor(connection)
    ejecutor.migrate(ejecutor.loader.graph.leaf_nodes())


def cuenta_con_plancha(apps, usuario, *, series=0, en_rutina=False):
    """Una cuenta de antes con Abdomen y Plancha por reps; opcionalmente con series o en una rutina."""
    cuenta = apps.get_model("cuentas", "Usuario").objects.create(
        usuario=usuario, correo=f"{usuario}@example.test", nombre=usuario, password="!"
    )
    abdomen = apps.get_model("rutinas", "GrupoMuscular").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Abdomen", clave="abdomen"
    )
    plancha = apps.get_model("rutinas", "Ejercicio").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Plancha", clave="plancha", grupo=abdomen
    )
    if series:
        sesion = apps.get_model("sesiones", "Sesion").objects.create(
            id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Core", inicio=timezone.now(), fin=timezone.now()
        )
        hecho = apps.get_model("sesiones", "SesionEjercicio").objects.create(
            id=uuid.uuid4(), sesion=sesion, nombre="Plancha", clave="plancha", grupo="Abdomen", ejercicio=plancha, orden=1
        )
        for numero in range(1, series + 1):
            apps.get_model("sesiones", "Serie").objects.create(
                id=uuid.uuid4(), ejercicio=hecho, numero=numero, peso=Decimal("0"), reps=45, confirmada=True
            )
    if en_rutina:
        rutina = apps.get_model("rutinas", "Rutina").objects.create(
            id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Core", clave="core", dias=0
        )
        apps.get_model("rutinas", "RutinaEjercicio").objects.create(
            rutina=rutina, ejercicio=plancha, orden=1, series=3, reps=45, peso=Decimal("0")
        )
    return cuenta


def catalogo(apps, usuario):
    Ejercicio = apps.get_model("rutinas", "Ejercicio")
    return {
        e.nombre: (e.grupo.nombre, e.control, e.gana, e.cualidad)
        for e in Ejercicio.objects.filter(usuario__usuario=usuario).select_related("grupo")
    }


@pytest.mark.django_db
def test_ca_011_12a_una_cuenta_nueva_recibe_el_catalogo_por_tiempo():
    cuenta = get_user_model().objects.create_user(usuario="nueva", correo="nueva@example.test", nombre="Nueva", password="x" * 12)

    deseados = {
        e.nombre: (e.grupo.nombre, e.control, e.gana, e.cualidad)
        for e in Ejercicio.objects.filter(usuario=cuenta, clave__in=["plancha", "sprint", "remo ergometro", "crunch"])
    }

    assert deseados == {
        "Plancha": ("Abdomen", "tiempo", "mas", "resistencia"),
        "Sprint": ("Pierna", "tiempo", "menos", "velocidad"),
        "Remo ergómetro": ("Espalda", "tiempo", "menos", "resistencia"),
        "Crunch": ("Abdomen", "reps", "", ""),
    }


def test_ca_011_12a_la_plancha_con_series_sigue_por_reps_y_llegan_los_nuevos(antes):
    cuenta_con_plancha(antes, "conseries", series=3)
    cuenta_con_plancha(antes, "libre")
    cuenta_con_plancha(antes, "enrutina", en_rutina=True)

    despues = migrar(DESPUES)

    con_series = catalogo(despues, "conseries")
    assert con_series["Plancha"] == ("Abdomen", "reps", "", "")
    assert con_series["Sprint"] == ("Pierna", "tiempo", "menos", "velocidad")
    assert con_series["Remo ergómetro"] == ("Espalda", "tiempo", "menos", "resistencia")
    assert list(despues.get_model("sesiones", "Serie").objects.values_list("numero", "reps", "tiempo")) == [
        (1, 45, None), (2, 45, None), (3, 45, None)
    ]
    assert catalogo(despues, "libre")["Plancha"] == ("Abdomen", "tiempo", "mas", "resistencia")
    assert catalogo(despues, "enrutina")["Plancha"] == ("Abdomen", "reps", "", "")


def test_no_pisa_un_sprint_que_ya_existe(antes):
    cuenta = cuenta_con_plancha(antes, "corredor")
    pierna = antes.get_model("rutinas", "GrupoMuscular").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="Cardio", clave="cardio"
    )
    antes.get_model("rutinas", "Ejercicio").objects.create(
        id=uuid.uuid4(), usuario_id=cuenta.pk, nombre="sprint", clave="sprint", grupo=pierna
    )

    despues = migrar(DESPUES)

    assert catalogo(despues, "corredor")["sprint"] == ("Cardio", "reps", "", "")
    assert "Sprint" not in catalogo(despues, "corredor")


def test_se_puede_deshacer(antes):
    cuenta_con_plancha(antes, "conseries", series=3)
    cuenta_con_plancha(antes, "libre")
    inicial = {usuario: catalogo(antes, usuario) for usuario in ("conseries", "libre")}
    migrar(DESPUES)

    otra_vez = migrar(ANTES)

    assert {usuario: catalogo(otra_vez, usuario) for usuario in ("conseries", "libre")} == inicial


def test_rnf_011_01_la_huella_solo_cambia_en_los_ejercicios_de_rn_011_15(antes):
    """T-011-21 · CA-011-11a: series, sesiones y rutinas de antes quedan idénticas tras las tres migraciones."""
    from progreso.management.commands.huella_de_datos import comparar, huella

    cuenta_con_plancha(antes, "conseries", series=3)
    cuenta_con_plancha(antes, "libre")
    cuenta_con_plancha(antes, "enrutina", en_rutina=True)
    inicial = huella()  # con la base sin las columnas de la 011

    despues = migrar(DESPUES)
    informe = comparar(inicial, huella())

    for tabla in ("sesiones", "ejercicios_de_sesion", "series", "rutinas", "ejercicios_de_rutina"):
        assert (informe[tabla]["agregadas"], informe[tabla]["quitadas"], informe[tabla]["cambiadas"]) == ([], [], []), tabla
    Ejercicio = despues.get_model("rutinas", "Ejercicio")
    assert informe["ejercicios"]["quitadas"] == []
    assert informe["ejercicios"]["cambiadas"] == [str(Ejercicio.objects.get(usuario__usuario="libre", clave="plancha").pk)]
    agregados = Ejercicio.objects.filter(pk__in=informe["ejercicios"]["agregadas"])
    assert sorted(agregados.values_list("nombre", flat=True)) == ["Remo ergómetro"] * 3 + ["Sprint"] * 3
