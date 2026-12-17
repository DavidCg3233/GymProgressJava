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

from .ejercicios import clave_de_ejercicio
from .progreso import SerieHecha, clave_de_distancia, inicio_de_semana, mejor_serie, supera
from .series import segundos

# RF-009-06: la semana actual y las 7 anteriores.
SEMANAS_DE_VOLUMEN = 8

# RF-009-05 y RN-009-07: la semana actual y las 11 anteriores.
SEMANAS_DEL_MAPA = 12

# RN-009-07: Epley pierde exactitud con más de 12 repeticiones.
REPS_MAXIMAS_DE_FUERZA = 12
UN_DECIMAL = Decimal("0.1")

# RF-009-08: los 3 más recientes de los últimos 30 días.
RECORDS_RECIENTES = 3
DIAS_DE_RECORDS = 30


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
    gana: str = ""  # spec 011: vacío por reps; "mas" o "menos" por tiempo


def _por_reps(serie: SerieHecha) -> bool:
    """RN-011-12: el volumen y la fuerza estimada solo usan series por reps."""
    return serie.reps is not None


def _entero(valor: Decimal) -> int:
    """La mitad sube, como en el IMC (plan 003, regla nueva 2)."""
    return int(Decimal(valor).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _kilos(filas: Iterable[Hecha]) -> Decimal:
    """RN-009-02: peso × reps, solo de las series con peso; el peso corporal no suma."""
    return sum(
        (fila.serie.peso * fila.serie.reps for fila in filas if fila.serie.peso > 0 and _por_reps(fila.serie)), Decimal(0)
    )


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


@dataclass(frozen=True)
class RecordSuperado:
    """RN-009-06: la mejor serie de una sesión que superó el récord con el que llegaste.

    `mejora` es ("kg", Decimal) si subió el peso, o ("reps", int) si el peso
    es igual (o es de peso corporal) y subieron las repeticiones. Spec 011:
    ("s", segundos) si subió el tiempo (gana más) o bajó (gana menos, negativo).
    """

    clave: str
    nombre: str
    fecha: date
    serie: SerieHecha
    mejora: tuple[str, Decimal | int]


def records_superados(filas: Iterable[Hecha]) -> list[RecordSuperado]:
    """RN-009-06 y regla nueva 1 del plan: uno por ejercicio y por sesión, del más nuevo al más viejo.

    La primera sesión de un ejercicio no supera nada: no había récord.
    Empatar no es superar (RN-008-02). Spec 011: por tiempo se compara según
    "Gana" y, si gana menos, cada distancia tiene su récord (RN-011-09).
    """
    sesiones: dict[tuple[str, str], dict[Any, list[Hecha]]] = {}
    gana_de: dict[str, str | None] = {}
    for fila in sorted(filas, key=lambda fila: fila.serie.cuando):
        gana = getattr(fila, "gana", "") or None
        gana_de[fila.clave] = gana
        distancia = clave_de_distancia(fila.serie.distancia) if gana == "menos" else ""
        sesiones.setdefault((fila.clave, distancia), {}).setdefault(fila.sesion, []).append(fila)

    eventos = []
    for (clave, _), por_sesion in sesiones.items():
        gana = gana_de[clave]
        record = None
        for suyas in por_sesion.values():
            mejor = mejor_serie((fila.serie for fila in suyas), gana)
            if not supera(mejor, record, gana):
                continue
            if record is not None:
                fila = next(fila for fila in suyas if fila.serie is mejor)
                eventos.append(RecordSuperado(fila.clave, fila.nombre, fila.fecha, mejor, _mejora(mejor, record, gana)))
            record = mejor
    return sorted(eventos, key=lambda evento: evento.serie.cuando, reverse=True)


def _mejora(nueva: SerieHecha, anterior: SerieHecha, gana: str | None = None) -> tuple[str, Decimal | int | float]:
    if gana == "menos":
        return "s", -segundos(anterior.tiempo - nueva.tiempo)
    if nueva.peso > anterior.peso:
        return "kg", nueva.peso - anterior.peso
    if gana == "mas":
        return "s", segundos(nueva.tiempo - anterior.tiempo)
    return "reps", nueva.reps - anterior.reps


def records_del_inicio(eventos: list[RecordSuperado], hoy: date) -> tuple[list[RecordSuperado], RecordSuperado | None]:
    """RF-009-08: hasta 3 de los últimos 30 días; si no hay, el último de todos (CA-009-08c)."""
    desde = hoy - timedelta(days=DIAS_DE_RECORDS)
    recientes = [evento for evento in eventos if evento.fecha >= desde][:RECORDS_RECIENTES]
    ultimo = eventos[0] if eventos and not recientes else None
    return recientes, ultimo


# --- Fuerza estimada (RN-009-07) ----------------------------------------------


def fuerza_de_serie(serie: SerieHecha) -> Decimal | None:
    """RN-009-07: Epley, peso × (1 + reps ÷ 30); con 1 repetición, el peso tal cual.

    Solo series con peso y de 1 a 12 repeticiones; las demás no estiman nada.
    """
    if serie.peso <= 0 or not _por_reps(serie) or not 1 <= serie.reps <= REPS_MAXIMAS_DE_FUERZA:
        return None
    if serie.reps == 1:
        return Decimal(serie.peso)
    return serie.peso * (1 + Decimal(serie.reps) / 30)


def _puntos(filas: Iterable[Hecha], hoy: date) -> dict[str, list[tuple[date, Decimal]]]:
    """Por ejercicio, un punto por sesión de las 12 semanas, en orden: (fecha, fuerza sin redondear).

    Las filas se recorren en orden de tiempo, así que las sesiones quedan en
    el orden en que se hicieron (un dict conserva el orden de inserción).
    """
    desde = inicio_del_mapa(hoy)
    por_sesion: dict[tuple[str, Any], tuple[date, Decimal]] = {}
    for fila in sorted(filas, key=lambda fila: fila.serie.cuando):
        fuerza = fuerza_de_serie(fila.serie)
        if fuerza is None or not desde <= fila.fecha <= hoy:
            continue
        clave = (fila.clave, fila.sesion)
        if clave not in por_sesion or fuerza > por_sesion[clave][1]:
            por_sesion[clave] = (fila.fecha, fuerza)
    puntos: dict[str, list[tuple[date, Decimal]]] = {}
    for (clave, _), punto in por_sesion.items():
        puntos.setdefault(clave, []).append(punto)
    return puntos


def fuerza_estimada(filas: Iterable[Hecha], clave: str, hoy: date) -> list[tuple[date, Decimal]]:
    """RF-009-09: la mayor fuerza estimada de cada sesión, con 1 decimal, en orden."""
    return [
        (fecha, fuerza.quantize(UN_DECIMAL, rounding=ROUND_HALF_UP))
        for fecha, fuerza in _puntos(filas, hoy).get(clave, [])
    ]


def opciones_de_fuerza(filas: Iterable[Hecha], hoy: date) -> list[tuple[str, str]]:
    """Regla nueva 3 del plan: (clave, nombre) de los ejercicios con puntos, por nombre."""
    filas = list(filas)
    nombres = {fila.clave: fila.nombre for fila in filas}
    claves = _puntos(filas, hoy)
    return sorted(((clave, nombres[clave]) for clave in claves), key=lambda opcion: clave_de_ejercicio(opcion[1]))


def ejercicio_por_defecto(filas: Iterable[Hecha], hoy: date) -> str | None:
    """RN-009-07: entre los que se pueden graficar, el de más sesiones en 12 semanas.

    Si empatan, el hecho más recientemente.
    """
    filas = list(filas)
    candidatos = _puntos(filas, hoy)
    desde = inicio_del_mapa(hoy)
    sesiones: dict[str, set] = {}
    ultima: dict[str, Any] = {}
    for fila in filas:
        if fila.clave in candidatos and desde <= fila.fecha <= hoy:
            sesiones.setdefault(fila.clave, set()).add(fila.sesion)
            ultima[fila.clave] = max(ultima.get(fila.clave, fila.serie.cuando), fila.serie.cuando)
    if not sesiones:
        return None
    return max(sesiones, key=lambda clave: (len(sesiones[clave]), ultima[clave]))


def ejercicio_de_fuerza(filas: Iterable[Hecha], hoy: date, pedido: str | None) -> str | None:
    """CA-009-09c y regla nueva 2 del plan: el elegido si se puede graficar; si no, el de por defecto."""
    filas = list(filas)
    if pedido and pedido in _puntos(filas, hoy):
        return pedido
    return ejercicio_por_defecto(filas, hoy)
