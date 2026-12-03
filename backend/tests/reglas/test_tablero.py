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
    ejercicio_de_fuerza,
    ejercicio_por_defecto,
    fuerza_estimada,
    inicio_del_mapa,
    opciones_de_fuerza,
    racha,
    records_del_inicio,
    records_superados,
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


# --- Récords superados (RN-009-06 y regla nueva 1 del plan) -------------------


def resumen_de(eventos) -> list[tuple]:
    return [(e.nombre, e.serie.peso, e.serie.reps, e.fecha, e.mejora) for e in eventos]


def ca_009_08a() -> list[Hecha]:
    filas = [
        hecha(date(2026, 10, 1), 100, 5, "Sentadilla"),
        hecha(date(2026, 10, 20), 105, 3, "Sentadilla"),
        hecha(date(2026, 11, 10), 15, 10, "Curl de bíceps"),
        hecha(date(2026, 11, 16), 35, 6, "Press inclinado"),
        hecha(date(2026, 11, 30), "37.5", 5, "Press inclinado"),
        hecha(date(2026, 12, 1), 15, 12, "Curl de bíceps"),
        hecha(date(2026, 12, 2), 50, 10, "Remo con barra"),
    ]
    return filas


def test_ca_009_08a_los_recientes_del_mas_nuevo_al_mas_viejo():
    recientes, ultimo = records_del_inicio(records_superados(ca_009_08a()), HOY)

    assert resumen_de(recientes) == [
        ("Curl de bíceps", Decimal(15), 12, date(2026, 12, 1), ("reps", 2)),
        ("Press inclinado", Decimal("37.5"), 5, date(2026, 11, 30), ("kg", Decimal("2.5"))),
    ]
    assert ultimo is None


def test_ca_009_08b_empatar_no_es_superar():
    filas = [hecha(date(2026, 11, 30), "37.5", 5, "Press inclinado"), hecha(HOY, "37.5", 5, "Press inclinado")]

    assert records_superados(filas) == []


def test_ca_009_08c_sin_recientes_se_muestra_el_ultimo():
    filas = [fila for fila in ca_009_08a() if fila.fecha < date(2026, 11, 1)]

    recientes, ultimo = records_del_inicio(records_superados(filas), HOY)

    assert recientes == []
    assert resumen_de([ultimo]) == [("Sentadilla", Decimal(105), 3, date(2026, 10, 20), ("kg", Decimal(5)))]


def test_sin_ningun_record_superado_no_hay_ultimo():
    assert records_del_inicio([], HOY) == ([], None)


def test_regla_nueva_1_un_record_por_ejercicio_y_por_sesion():
    # Llegas con 35 × 6 y en la sesión subes a 37,5 y luego a 40: un solo logro, "+5 kg".
    filas = [
        hecha(date(2026, 11, 23), 35, 6, "Press inclinado"),
        hecha(HOY, "37.5", 5, "Press inclinado"),
        hecha(HOY, 40, 3, "Press inclinado"),
    ]

    assert resumen_de(records_superados(filas)) == [("Press inclinado", Decimal(40), 3, HOY, ("kg", Decimal(5)))]


def test_la_primera_sesion_de_un_ejercicio_nunca_es_record_superado():
    filas = [hecha(HOY, 35, 6, "Press inclinado"), hecha(HOY, 40, 6, "Press inclinado")]

    assert records_superados(filas) == []


def test_menos_peso_con_mas_reps_no_supera():
    # RN-008-02: manda el peso.
    filas = [hecha(date(2026, 11, 23), 40, 3), hecha(HOY, 35, 12)]

    assert records_superados(filas) == []


def test_en_peso_corporal_la_mejora_son_reps():
    filas = [hecha(date(2026, 11, 23), 0, 10, "Dominadas"), hecha(HOY, 0, 12, "Dominadas")]

    assert resumen_de(records_superados(filas))[0][-1] == ("reps", 2)


def test_el_record_se_compara_con_el_mejor_hasta_entonces_no_con_el_anterior():
    filas = [
        hecha(date(2026, 11, 9), 50, 5),
        hecha(date(2026, 11, 16), 45, 5),  # sesión floja: no cambia el récord
        hecha(date(2026, 11, 23), 50, 6),  # +1 rep frente a 50 × 5
    ]

    assert resumen_de(records_superados(filas)) == [("Press de banca", Decimal(50), 6, date(2026, 11, 23), ("reps", 1))]


def test_como_maximo_3_recientes_y_dentro_de_30_dias():
    filas = []
    for numero, ejercicio in enumerate(["A", "B", "C", "D"]):
        filas += [hecha(date(2026, 11, 1), 10, 5, ejercicio), hecha(date(2026, 11, 20) + timedelta(days=numero), 12, 5, ejercicio)]
    filas.append(hecha(date(2026, 11, 2), 10, 5, "E"))
    filas.append(hecha(date(2026, 11, 2), 12, 5, "E"))  # la misma sesión: no cuenta
    filas += [hecha(date(2026, 10, 1), 10, 5, "F"), hecha(date(2026, 11, 1), 11, 5, "F")]  # hace 31 días

    recientes, _ = records_del_inicio(records_superados(filas), HOY)

    assert [evento.nombre for evento in recientes] == ["D", "C", "B"]


def test_hace_30_dias_justos_todavia_cuenta():
    filas = [hecha(date(2026, 10, 1), 10, 5), hecha(date(2026, 11, 2), 11, 5)]

    recientes, _ = records_del_inicio(records_superados(filas), HOY)

    assert len(recientes) == 1


# --- Fuerza estimada (RN-009-07 y reglas nuevas 2 y 3 del plan) ---------------


def test_ca_009_09a_el_punto_es_la_mayor_fuerza_de_la_sesion():
    filas = [hecha(HOY, 100, 5, "Sentadilla"), hecha(HOY, 110, 3, "Sentadilla"), hecha(HOY, 90, 15, "Sentadilla")]

    assert fuerza_estimada(filas, "sentadilla", HOY) == [(HOY, Decimal("121.0"))]


def test_ca_009_09a_100_por_5_es_116_7():
    assert fuerza_estimada([hecha(HOY, 100, 5)], "press de banca", HOY) == [(HOY, Decimal("116.7"))]


def test_ca_009_09b_con_una_repeticion_es_el_peso():
    assert fuerza_estimada([hecha(HOY, 125, 1)], "press de banca", HOY) == [(HOY, Decimal("125.0"))]


def test_un_punto_por_sesion_en_orden_y_solo_12_semanas():
    filas = [
        hecha(date(2026, 9, 13), 80, 5),  # un día antes del mapa
        hecha(date(2026, 9, 14), 80, 5),
        hecha(date(2026, 10, 5), 90, 3),
        hecha(date(2026, 10, 5), 85, 5, sesion="otra sesión del mismo día"),
    ]

    assert fuerza_estimada(filas, "press de banca", HOY) == [
        (date(2026, 9, 14), Decimal("93.3")),
        (date(2026, 10, 5), Decimal("99.0")),
        (date(2026, 10, 5), Decimal("99.2")),
    ]


def test_sesion_con_solo_series_que_no_cuentan_no_da_punto():
    filas = [hecha(HOY, 60, 13), hecha(HOY, 0, 8)]

    assert fuerza_estimada(filas, "press de banca", HOY) == []


def seis_y_seis() -> list[Hecha]:
    filas = []
    for numero in range(6):
        dia = date(2026, 10, 5) + timedelta(weeks=numero)
        filas += [hecha(dia, 100, 5, "Sentadilla"), hecha(dia + timedelta(days=1), 80, 5, "Press de banca")]
    return filas


def test_ca_009_09c_por_defecto_mas_sesiones_y_si_empatan_el_mas_reciente():
    assert ejercicio_por_defecto(seis_y_seis(), HOY) == "press de banca"


def test_por_defecto_gana_el_de_mas_sesiones():
    filas = seis_y_seis() + [hecha(HOY, 100, 5, "Sentadilla")]

    assert ejercicio_por_defecto(filas, HOY) == "sentadilla"


def test_por_defecto_solo_cuentan_ejercicios_que_se_pueden_graficar():
    filas = [hecha(semana(atras), 0, 10, "Dominadas") for atras in range(5)] + [hecha(semana(0), 20, 10, "Curl")]

    assert ejercicio_por_defecto(filas, HOY) == "curl"


def test_ca_009_09d_solo_peso_corporal_no_hay_fuerza():
    filas = [hecha(HOY, 0, 10, "Dominadas")]

    assert opciones_de_fuerza(filas, HOY) == []
    assert ejercicio_por_defecto(filas, HOY) is None
    assert ejercicio_de_fuerza(filas, HOY, None) is None


def test_regla_nueva_3_opciones_con_puntos_ordenadas_por_nombre():
    filas = [
        hecha(HOY, 100, 5, "Sentadilla"),
        hecha(HOY, 20, 10, "Elevación lateral"),
        hecha(HOY, 0, 10, "Dominadas"),
        hecha(date(2026, 8, 3), 60, 5, "Remo"),  # fuera de las 12 semanas
        hecha(HOY, 30, 15, "Curl"),  # más de 12 reps
    ]

    assert opciones_de_fuerza(filas, HOY) == [("elevación lateral", "Elevación lateral"), ("sentadilla", "Sentadilla")]


def test_el_ejercicio_elegido_se_respeta():
    assert ejercicio_de_fuerza(seis_y_seis(), HOY, "sentadilla") == "sentadilla"


@pytest.mark.parametrize(
    "pedido",
    [
        pytest.param("remo", id="regla nueva 2: sin puntos en 12 semanas"),
        pytest.param("de otra cuenta", id="no está entre tus ejercicios"),
        pytest.param(None, id="no eligió ninguno"),
        pytest.param("", id="vacío"),
    ],
)
def test_si_el_elegido_no_se_puede_graficar_va_el_de_por_defecto(pedido):
    filas = seis_y_seis() + [hecha(date(2026, 8, 3), 60, 5, "Remo")]

    assert ejercicio_de_fuerza(filas, HOY, pedido) == "press de banca"
