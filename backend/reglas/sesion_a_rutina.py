"""Una sesión se vuelve rutina (spec 008 · RN-008-05, 06, 07 · plan 008, sección 4.1).

Funciones puras: reciben los ejercicios de la sesión con sus series
confirmadas y lo previsto en la rutina, y no saben nada de la base de datos.
"""

from collections.abc import Iterable
from dataclasses import dataclass, replace
from decimal import Decimal

from .errores import ErrorDeValidacion
from .progreso import clave_de_distancia, mejor_serie, supera
from .rutinas import MAXIMO_DE_EJERCICIOS, SERIES_PREVISTAS_MAXIMAS


@dataclass(frozen=True)
class Previsto:
    """Un ejercicio dentro de una rutina: cuántas series y con qué peso y reps.

    Spec 011: o con qué tiempo (décimas) y distancia, y qué gana ("mas", "menos";
    vacío o None es por reps).
    """

    clave: str
    nombre: str
    grupo: str
    series: int
    peso: Decimal
    reps: int | None
    tiempo: int | None = None
    distancia: int | None = None
    gana: str | None = None


@dataclass(frozen=True)
class Cambio:
    """Una línea de la vista previa al actualizar una rutina (RF-008-07)."""

    tipo: str  # "agrega", "mejora" o "igual"
    nombre: str
    antes: tuple | None  # (peso, reps, tiempo, distancia), ver `valores`
    despues: tuple


def valores(previsto: Previsto) -> tuple:
    """Lo que muestra la vista previa de un previsto: (peso, reps, tiempo, distancia)."""
    return (previsto.peso, previsto.reps, previsto.tiempo, previsto.distancia)


def ejercicios_de_sesion(ejercicios: Iterable[dict]) -> list[Previsto]:
    """RN-008-05: un ejercicio por clave, en el orden en que apareció por primera vez.

    Cada uno con sus series confirmadas sumadas (máximo 10) y su mejor serie.
    `ejercicios`: dicts con clave, nombre, grupo, `gana` (spec 011, opcional) y
    `series` (solo las confirmadas). En los de menos tiempo cuenta solo la
    distancia con más series (si empatan, la primera): una rutina prevé una sola.
    """
    por_clave: dict[str, dict] = {}
    for ejercicio in ejercicios:
        if not ejercicio["series"]:
            continue
        acumulado = por_clave.setdefault(ejercicio["clave"], {**ejercicio, "series": []})
        acumulado["series"].extend(ejercicio["series"])

    previstos = []
    for ejercicio in por_clave.values():
        gana = ejercicio.get("gana") or None
        series = ejercicio["series"]
        if gana == "menos":
            series = _de_la_distancia_principal(series)
        mejor = mejor_serie(series, gana)
        previstos.append(
            Previsto(
                clave=ejercicio["clave"],
                nombre=ejercicio["nombre"],
                grupo=ejercicio["grupo"],
                series=min(len(series), SERIES_PREVISTAS_MAXIMAS),
                peso=mejor.peso,
                reps=mejor.reps,
                tiempo=mejor.tiempo,
                distancia=mejor.distancia,
                gana=gana,
            )
        )
    return previstos


def rutina_nueva(de_la_sesion: list[Previsto]) -> list[Previsto]:
    """RN-008-06: los ejercicios de la sesión, con las reglas de una rutina."""
    if not de_la_sesion:
        raise ErrorDeValidacion("ejercicios", "Esta sesión no tiene series confirmadas: no hay nada que guardar como rutina.")
    _exigir_maximo(len(de_la_sesion), "esta tiene")
    return list(de_la_sesion)


def actualizar_rutina(previstos: list[Previsto], de_la_sesion: list[Previsto]) -> tuple[list[Previsto], list[Cambio]]:
    """RN-008-07: suma lo nuevo al final y mejora lo que la sesión superó. No quita nada.

    Devuelve los previstos que quedarían y la lista de cambios para la vista previa.
    Las series previstas de un ejercicio que ya estaba no cambian.
    """
    hecho = {ejercicio.clave: ejercicio for ejercicio in de_la_sesion}
    nuevos: list[Previsto] = []
    cambios: list[Cambio] = []

    for actual in previstos:
        sesion = hecho.get(actual.clave)
        if sesion is not None and _comparables(sesion, actual) and supera(sesion, actual, actual.gana):
            mejorado = replace(actual, peso=sesion.peso, reps=sesion.reps, tiempo=sesion.tiempo, distancia=sesion.distancia)
            nuevos.append(mejorado)
            cambios.append(Cambio("mejora", actual.nombre, valores(actual), valores(mejorado)))
        else:
            nuevos.append(actual)
            cambios.append(Cambio("igual", actual.nombre, valores(actual), valores(actual)))

    ya_estaban = {actual.clave for actual in previstos}
    for ejercicio in de_la_sesion:
        if ejercicio.clave not in ya_estaban:
            nuevos.append(ejercicio)
            cambios.append(Cambio("agrega", ejercicio.nombre, None, valores(ejercicio)))

    _exigir_maximo(len(nuevos), "quedaría con")
    return nuevos, cambios


def _de_la_distancia_principal(series: list) -> list:
    """Las series de la distancia con más series; si empatan, la que apareció primero."""
    por_distancia: dict[str, list] = {}
    for serie in series:
        por_distancia.setdefault(clave_de_distancia(serie.distancia), []).append(serie)
    return max(por_distancia.values(), key=len)


def _comparables(sesion: Previsto, actual: Previsto) -> bool:
    """Spec 011: el mismo tipo de medida y, en los de menos tiempo, la misma distancia (RN-011-09)."""
    if (sesion.tiempo is None) != (actual.tiempo is None):
        return False
    return actual.gana != "menos" or sesion.distancia == actual.distancia


def _exigir_maximo(cantidad: int, como: str) -> None:
    if cantidad > MAXIMO_DE_EJERCICIOS:
        sobran = cantidad - MAXIMO_DE_EJERCICIOS
        verbo = "sobra" if sobran == 1 else "sobran"
        raise ErrorDeValidacion(
            "ejercicios",
            f"Una rutina admite máximo {MAXIMO_DE_EJERCICIOS} ejercicios: {como} {cantidad}, {verbo} {sobran}.",
        )
