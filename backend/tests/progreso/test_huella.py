"""La huella de los datos detecta lo agregado, lo quitado y lo cambiado (T-008-15)."""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from progreso.management.commands.huella_de_datos import comparar, huella
from sesiones.models import Serie

pytestmark = pytest.mark.django_db

HACE_UN_RATO = datetime(2026, 11, 9, 18, tzinfo=ZoneInfo("America/Bogota"))


def test_sin_cambios_no_reporta_nada(api):
    api.sesion_terminada([(30, 10)], inicio=HACE_UN_RATO)
    antes = huella()

    informe = comparar(antes, huella())

    assert all(not t["agregadas"] and not t["quitadas"] and not t["cambiadas"] for t in informe.values())


def test_detecta_una_serie_cambiada_quitada_y_una_sesion_nueva(api):
    api.sesion_terminada([(30, 10), (32.5, 8)], inicio=HACE_UN_RATO)
    antes = huella()
    primera, segunda = Serie.objects.order_by("numero")
    id_segunda = str(segunda.pk)  # después de delete() Django le borra el pk
    primera.reps = 9
    primera.save()
    segunda.delete()
    api.sesion_terminada([(40, 5)], inicio=HACE_UN_RATO.replace(day=10))

    informe = comparar(antes, huella())

    assert informe["series"]["cambiadas"] == [str(primera.pk)]
    assert informe["series"]["quitadas"] == [id_segunda]
    assert len(informe["sesiones"]["agregadas"]) == 1


# --- Spec 011 (T-011-21) -----------------------------------------------------


def test_011_una_fila_de_antes_da_la_misma_huella_que_en_la_008(api):
    """Los campos nuevos solo entran cuando no tienen su valor de siempre: las huellas viejas siguen sirviendo."""
    import hashlib
    import json

    api.sesion_terminada([(30, 10)], inicio=HACE_UN_RATO)
    serie = Serie.objects.get()
    como_en_la_008 = json.dumps(
        [str(v) for v in (serie.ejercicio_id, serie.numero, serie.peso, serie.reps, serie.confirmada)], ensure_ascii=False
    )

    assert huella()["series"][str(serie.pk)] == hashlib.sha256(como_en_la_008.encode()).hexdigest()[:16]


def test_011_detecta_un_tiempo_cambiado_y_un_ejercicio_que_paso_a_tiempo(api):
    from rutinas.models import Ejercicio

    api.sesion_terminada([(0, 45)], inicio=HACE_UN_RATO)
    antes = huella()
    serie = Serie.objects.get()
    serie.reps, serie.tiempo = None, 450
    serie.save()
    crunch = Ejercicio.objects.get(usuario=api.cuenta, clave="crunch")
    crunch.control, crunch.gana = "tiempo", "mas"
    crunch.save()

    informe = comparar(antes, huella())

    assert informe["series"]["cambiadas"] == [str(serie.pk)]
    assert informe["ejercicios"]["cambiadas"] == [str(crunch.pk)]
    assert informe["ejercicios"]["antes"] == informe["ejercicios"]["despues"] == 42
