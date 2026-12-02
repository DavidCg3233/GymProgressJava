"""Reglas del tablero del inicio (spec 009 · plan 009, secciones 4 y 6).

Cada prueba lleva el CA de la spec con sus mismos datos. Hoy es el
miércoles 2 de diciembre de 2026, como en la spec.
"""

from datetime import date, timedelta

import pytest

from reglas.tablero import racha

HOY = date(2026, 12, 2)  # miércoles
LUNES = date(2026, 11, 30)  # lunes de la semana actual


def semana(atras: int, dia: int = 0) -> date:
    """Un día de hace `atras` semanas (0 = la actual); `dia` 0 es lunes."""
    return LUNES - timedelta(weeks=atras) + timedelta(days=dia)


def sesiones(*por_semana: tuple[int, int]) -> list[date]:
    """(semanas atrás, cantidad) → una fecha por sesión, repartidas de lunes en adelante."""
    return [semana(atras, dia % 3) for atras, cantidad in por_semana for dia in range(cantidad)]


# --- Racha (RN-009-04) --------------------------------------------------------


def test_ca_009_03a_la_semana_en_curso_no_rompe_la_racha():
    fechas = sesiones((4, 2), (3, 4), (2, 5), (1, 4), (0, 1))

    assert racha(fechas, 4, HOY) == 3


def test_ca_009_03a_la_semana_en_curso_suma_al_cumplir():
    fechas = sesiones((4, 2), (3, 4), (2, 5), (1, 4), (0, 4))

    assert racha(fechas, 4, HOY) == 4


def test_ca_009_03b_sin_cumplir_la_pasada_la_racha_es_0():
    assert racha(sesiones((1, 3)), 4, HOY) == 0


def test_ca_009_03c_sin_meta_basta_una_sesion_por_semana():
    fechas = sesiones((4, 2), (2, 1), (1, 1))  # la semana 3 queda vacía

    assert racha(fechas, None, HOY) == 2


def test_sin_meta_la_semana_actual_suma_con_una_sesion():
    assert racha(sesiones((1, 1), (0, 1)), None, HOY) == 2


def test_la_racha_no_se_corta_a_las_12_semanas():
    fechas = sesiones(*[(atras, 1) for atras in range(1, 21)])

    assert racha(fechas, None, HOY) == 20


def test_el_domingo_sigue_siendo_de_esa_semana():
    # RN-004-02: la semana va de lunes a domingo.
    domingo_pasado = LUNES - timedelta(days=1)

    assert racha([domingo_pasado], 1, HOY) == 1


@pytest.mark.parametrize("fechas", [[], [semana(0)]])
def test_sin_semanas_pasadas_cumplidas(fechas):
    assert racha(fechas, 2, HOY) == 0
