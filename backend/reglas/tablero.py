"""Reglas del tablero del inicio (spec 009, plan 009).

Funciones puras, como las de `reglas.progreso`: reciben datos ya filtrados
(solo series confirmadas de sesiones terminadas, RN-009-01) y no saben nada
de la base de datos.
"""

from collections.abc import Iterable
from datetime import date, timedelta

from .progreso import inicio_de_semana


def racha(fechas: Iterable[date], meta: int | None, hoy: date) -> int:
    """RN-009-04: semanas seguidas que cumplieron, contadas desde la semana pasada.

    `fechas` es el día en que empezó cada sesión. Con meta, una semana cumple
    con `meta` sesiones o más; sin meta, con una. La semana actual suma
    cuando ya cumple y, mientras no cumpla, no rompe la racha.
    """
    necesarias = meta if meta is not None else 1
    por_semana: dict[date, int] = {}
    for fecha in fechas:
        lunes = inicio_de_semana(fecha)
        por_semana[lunes] = por_semana.get(lunes, 0) + 1

    actual = inicio_de_semana(hoy)
    semanas = 0
    lunes = actual - timedelta(weeks=1)
    while por_semana.get(lunes, 0) >= necesarias:
        semanas += 1
        lunes -= timedelta(weeks=1)
    if por_semana.get(actual, 0) >= necesarias:
        semanas += 1
    return semanas
