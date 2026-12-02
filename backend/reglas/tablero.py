"""Reglas del tablero del inicio (spec 009, plan 009).

Funciones puras, como las de `reglas.progreso`: reciben datos ya filtrados
(solo series confirmadas de sesiones terminadas, RN-009-01) y no saben nada
de la base de datos.
"""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from .progreso import SerieHecha, inicio_de_semana

# RF-009-06: la semana actual y las 7 anteriores.
SEMANAS_DE_VOLUMEN = 8

# RF-009-05 y RN-009-07: la semana actual y las 11 anteriores.
SEMANAS_DEL_MAPA = 12


@dataclass(frozen=True)
class Hecha:
    """Una serie que cuenta, con su ejercicio, su sesión y el día en que empezó la sesión.

    `progreso.servicios.Fila` tiene estos mismos campos, así que sirve igual.
    """

    clave: str
    nombre: str
    sesion: Any
    fecha: date
    serie: SerieHecha


def _entero(valor: Decimal) -> int:
    """La mitad sube, como en el IMC (plan 003, regla nueva 2)."""
    return int(Decimal(valor).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _kilos(filas: Iterable[Hecha]) -> Decimal:
    """RN-009-02: peso × reps, solo de las series con peso; el peso corporal no suma."""
    return sum((fila.serie.peso * fila.serie.reps for fila in filas if fila.serie.peso > 0), Decimal(0))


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


def volumen_de_semanas(filas: Iterable[Hecha], hoy: date) -> list[tuple[date, int]]:
    """RF-009-06, RN-009-02: kilos de la semana actual y las 7 anteriores, de la más antigua a la actual.

    Las semanas sin entrenar valen 0. Kilos redondeados a entero.
    """
    actual = inicio_de_semana(hoy)
    semanas = {actual - timedelta(weeks=atras): [] for atras in range(SEMANAS_DE_VOLUMEN - 1, -1, -1)}
    for fila in filas:
        lunes = inicio_de_semana(fila.fecha)
        if lunes in semanas:
            semanas[lunes].append(fila)
    return [(lunes, _entero(_kilos(suyas))) for lunes, suyas in semanas.items()]


def comparacion_a_esta_altura(filas: Iterable[Hecha], hoy: date) -> int | None:
    """RN-009-03: % de cambio de esta semana hasta hoy frente a la pasada hasta el mismo día.

    Redondeado a entero, con signo. Si la pasada vale 0, no hay porcentaje.
    """
    filas = list(filas)
    lunes = inicio_de_semana(hoy)
    esta = _kilos(fila for fila in filas if lunes <= fila.fecha <= hoy)
    pasada = _kilos(fila for fila in filas if lunes - timedelta(weeks=1) <= fila.fecha <= hoy - timedelta(weeks=1))
    if pasada == 0:
        return None
    return _entero((esta - pasada) / pasada * 100)


def series_de_la_semana(filas: Iterable[Hecha], hoy: date) -> int:
    """RF-009-04: series confirmadas de esta semana, de peso y de peso corporal."""
    lunes = inicio_de_semana(hoy)
    return sum(1 for fila in filas if lunes <= fila.fecha <= hoy)


def inicio_del_mapa(hoy: date) -> date:
    """RF-009-05: el lunes de hace 11 semanas; el mapa (y la fuerza) cubre 12 semanas."""
    return inicio_de_semana(hoy) - timedelta(weeks=SEMANAS_DEL_MAPA - 1)


def dias_entrenados(fechas: Iterable[date], hoy: date) -> list[date]:
    """RN-009-05: días con al menos una sesión, sin repetir, dentro del mapa y hasta hoy."""
    desde = inicio_del_mapa(hoy)
    return sorted({fecha for fecha in fechas if desde <= fecha <= hoy})
