"""Reglas del tablero del inicio (spec 009 · plan 009, secciones 4 y 6).

Cada prueba lleva el CA de la spec con sus mismos datos. Hoy es el
miércoles 2 de diciembre de 2026, como en la spec.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest

from reglas.progreso import SerieHecha
from reglas.tablero import (
    Hecha,
    comparacion_a_esta_altura,
    dias_entrenados,
    inicio_del_mapa,
    racha,
    series_de_la_semana,
    volumen_de_semanas,
)

HOY = date(2026, 12, 2)  # miércoles
LUNES = date(2026, 11, 30)  # lunes de la semana actual


def semana(atras: int, dia: int = 0) -> date:
    """Un día de hace `atras` semanas (0 = la actual); `dia` 0 es lunes."""
    return LUNES - timedelta(weeks=atras) + timedelta(days=dia)


def sesiones(*por_semana: tuple[int, int]) -> list[date]:
    """(semanas atrás, cantidad) → una fecha por sesión, repartidas de lunes en adelante."""
    return [semana(atras, dia % 3) for atras, cantidad in por_semana for dia in range(cantidad)]


_orden = iter(range(1_000_000))


def hecha(fecha: date, peso, reps: int, ejercicio: str = "Press de banca", sesion=None) -> Hecha:
    """Una serie confirmada; `cuando` crece en el orden en que se crean."""
    return Hecha(
        clave=ejercicio.lower(),
        nombre=ejercicio,
        sesion=sesion if sesion is not None else (ejercicio, fecha),
        fecha=fecha,
        serie=SerieHecha(Decimal(str(peso)), reps, next(_orden)),
    )


def volumen_de(fecha: date, kilos: int) -> list[Hecha]:
    """Una semana con un volumen dado: una sola serie de `kilos` × 1."""
    return [hecha(fecha, kilos, 1)] if kilos else []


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


# --- Volumen y comparación (RN-009-02, RN-009-03) -----------------------------


def ca_009_04a() -> list[Hecha]:
    esta = [
        hecha(semana(0, 0), 60, 10),
        hecha(semana(0, 0), 60, 8),
        *[hecha(semana(0, 1), 100, 5, "Sentadilla") for _ in range(3)],
        hecha(semana(0, 2), 0, 10, "Dominadas"),
    ]
    # La semana pasada: 2.150 kg de lunes a miércoles y 4.000 en total.
    pasada = [hecha(semana(1, 0), 1000, 1), hecha(semana(1, 2), 1150, 1), hecha(semana(1, 4), 1850, 1)]
    return pasada + esta


def test_ca_009_04a_volumen_sin_peso_corporal_y_comparacion():
    filas = ca_009_04a()

    assert volumen_de_semanas(filas, HOY)[-1] == (LUNES, 2580)
    assert comparacion_a_esta_altura(filas, HOY) == 20
    assert series_de_la_semana(filas, HOY) == 6


def test_ca_009_04b_sin_volumen_a_esta_altura_no_hay_porcentaje():
    filas = [hecha(semana(1, 3), 4000, 1), hecha(semana(0, 0), 60, 10)]

    assert comparacion_a_esta_altura(filas, HOY) is None


def test_la_comparacion_baja_con_signo():
    filas = [hecha(semana(1, 0), 2000, 1), hecha(semana(0, 0), 1900, 1)]

    assert comparacion_a_esta_altura(filas, HOY) == -5


def test_la_comparacion_redondea_a_entero():
    # 1.005 frente a 600: +67,5 % → +68 (la mitad sube, como el IMC).
    filas = [hecha(semana(1, 0), 600, 1), hecha(semana(0, 0), 1005, 1)]

    assert comparacion_a_esta_altura(filas, HOY) == 68


def test_ca_009_06a_ocho_semanas_en_orden_con_la_vacia_en_0():
    volumenes = [3100, 0, 3800, 4200, 3900, 4400, 4000, 2580]
    filas = [fila for atras, kilos in zip(range(7, -1, -1), volumenes) for fila in volumen_de(semana(atras), kilos)]

    assert volumen_de_semanas(filas, HOY) == [(semana(atras), kilos) for atras, kilos in zip(range(7, -1, -1), volumenes)]


def test_el_volumen_se_redondea_a_kilos_enteros():
    filas = [hecha(semana(0), "37.5", 5)]  # 187,5

    assert volumen_de_semanas(filas, HOY)[-1] == (LUNES, 188)


def test_las_semanas_de_antes_de_las_8_no_cuentan():
    filas = [hecha(semana(8), 5000, 1)]

    assert [kilos for _, kilos in volumen_de_semanas(filas, HOY)] == [0] * 8


# --- Días entrenados (RN-009-05) ----------------------------------------------


def test_el_mapa_empieza_el_lunes_de_hace_11_semanas():
    assert inicio_del_mapa(HOY) == date(2026, 9, 14)


def test_ca_009_05a_dos_sesiones_el_mismo_dia_son_un_dia():
    fechas = [date(2026, 11, 30), date(2026, 11, 25), date(2026, 11, 25)]

    assert dias_entrenados(fechas, HOY) == [date(2026, 11, 25), date(2026, 11, 30)]


def test_los_dias_fuera_del_mapa_no_se_marcan():
    fechas = [date(2026, 9, 13), date(2026, 9, 14), date(2026, 12, 3)]

    assert dias_entrenados(fechas, HOY) == [date(2026, 9, 14)]
