"""Una rutina escrita como texto (spec 010, plan 010, sección 4.1).

"Press de banca 4x12 @2 50 kg" = 4 series de 12 repeticiones con 50 kg.
La línea se lee por partes: primero se quita el "@", después se busca
"series x reps", y lo que queda a la izquierda es el nombre y a la derecha el
peso. Así un nombre puede llevar números ("Press 45 grados 4x10").

El espejo en JavaScript es frontend/src/reglas/rutinaEnTexto.js, con la misma
tabla de pruebas. Los límites no se copian: se usan las reglas de la 002 y la 006.
"""

import re
from dataclasses import dataclass
from decimal import Decimal

from .ejercicios import clave_de_ejercicio, validar_nombre_de_ejercicio
from .errores import ErrorDeValidacion
from .rutinas import SERIES_PREVISTAS_MAXIMAS, SERIES_PREVISTAS_MINIMAS, validar_series_previstas
from .series import REPETICIONES_MAXIMAS, REPETICIONES_MINIMAS, validar_peso, validar_repeticiones

# RN-010-04: "@2" (RIR) o "@8" (RPE), en cualquier lugar de la línea.
_ARROBA = re.compile(r"@\s*\d+(?:[.,]\d+)?")

# RN-010-02, 03 y 09: "4x12", "4 X 12", "4×12", "4*12", y un rango "8-12", "8–12" u "8 a 12".
_SERIES_X_REPS = re.compile(r"(?<![\d.,])(\d+)\s*[xX×*]\s*(\d+)(?:\s*[-–]\s*(\d+)|\s+a\s+(\d+))?(?!\d)")

# RN-010-05: "50", "52,5", "12.5", con "kg" opcional, pegado o no.
_PESO = re.compile(r"^(\d+(?:[.,]\d+)?)\s*(?:kg)?$", re.IGNORECASE)
_PESO_CON_OTRA_UNIDAD = re.compile(r"^\d+(?:[.,]\d+)?\s*[^\d\s]+$")

# Lo que suele separar el nombre de las series: "Press militar - 4x10", "Press militar: 4x10".
_SEPARADORES_AL_FINAL = " -–:·,"

PESO_CORPORAL = "PC"


@dataclass(frozen=True)
class Linea:
    """Una línea de ejercicio leída. Si `error` no es None, lo demás puede estar incompleto."""

    nombre: str = ""
    clave: str = ""
    series: int | None = None
    reps: int | None = None
    peso: Decimal | None = None
    error: str | None = None
    # Flujo 3c: (series, reps) al revés, cuando así sí caben.
    propuesta: tuple[int, int] | None = None


def leer_linea(texto: str) -> Linea:
    linea = _ARROBA.sub(" ", texto)
    encontradas = list(_SERIES_X_REPS.finditer(linea))
    if not encontradas:
        return Linea(error="Falta series x reps, como 4x12.")
    partes = encontradas[-1]

    nombre = " ".join(linea[: partes.start()].strip().rstrip(_SEPARADORES_AL_FINAL).split())
    try:
        nombre = validar_nombre_de_ejercicio(nombre)
    except ErrorDeValidacion as error:
        return Linea(nombre=nombre, error=error.mensaje)
    clave = clave_de_ejercicio(nombre)

    series = int(partes.group(1))
    tope = partes.group(3) or partes.group(4)
    reps = int(partes.group(2)) if tope is None else min(int(partes.group(2)), int(tope))
    try:
        validar_series_previstas(series)
    except ErrorDeValidacion as error:
        propuesta = (reps, series) if tope is None and _caben(reps, series) else None
        return Linea(nombre=nombre, clave=clave, error=error.mensaje, propuesta=propuesta)
    try:
        validar_repeticiones(reps)
    except ErrorDeValidacion as error:
        return Linea(nombre=nombre, clave=clave, error=error.mensaje)

    try:
        peso = _leer_peso(linea[partes.end() :].strip())
    except ErrorDeValidacion as error:
        return Linea(nombre=nombre, clave=clave, series=series, reps=reps, error=error.mensaje)
    return Linea(nombre=nombre, clave=clave, series=series, reps=reps, peso=peso)


def _leer_peso(texto: str) -> Decimal:
    """RN-010-05: sin peso, o "PC", es 0 (peso corporal)."""
    if not texto or texto.casefold() == PESO_CORPORAL.casefold():
        return Decimal("0")
    numero = _PESO.match(texto)
    if numero:
        return validar_peso(numero.group(1))
    if _PESO_CON_OTRA_UNIDAD.match(texto):
        raise ErrorDeValidacion("peso", "Solo se admite kg.")
    raise ErrorDeValidacion("peso", f"No entendí el peso «{texto}».")


def _caben(series: int, reps: int) -> bool:
    series_caben = SERIES_PREVISTAS_MINIMAS <= series <= SERIES_PREVISTAS_MAXIMAS
    return series_caben and REPETICIONES_MINIMAS <= reps <= REPETICIONES_MAXIMAS
