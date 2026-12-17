"""Una rutina escrita como texto (spec 010, plan 010, sección 4.1).

"Press de banca 4x12 @2 50 kg" = 4 series de 12 repeticiones con 50 kg.
La línea se lee por partes: primero se quita el "@", después se busca
"series x reps", y lo que queda a la izquierda es el nombre y a la derecha el
peso. Así un nombre puede llevar números ("Press 45 grados 4x10").

El espejo en JavaScript es frontend/src/reglas/rutinaEnTexto.js, con la misma
tabla de pruebas. Los límites no se copian: se usan las reglas de la 002 y la 006.
"""

import re
from dataclasses import dataclass, field, replace
from decimal import Decimal

from .ejercicios import clave_de_ejercicio, validar_nombre_de_ejercicio
from .errores import ErrorDeValidacion
from .rutinas import (
    MAXIMO_DE_EJERCICIOS,
    SERIES_PREVISTAS_MAXIMAS,
    SERIES_PREVISTAS_MINIMAS,
    validar_nombre_de_rutina,
    validar_series_previstas,
)
from .series import (
    REPETICIONES_MAXIMAS,
    REPETICIONES_MINIMAS,
    leer_tiempo,
    validar_distancia,
    validar_peso,
    validar_repeticiones,
    validar_tiempo,
)

# RN-010-04: "@2" (RIR) o "@8" (RPE), en cualquier lugar de la línea.
_ARROBA = re.compile(r"@\s*\d+(?:[.,]\d+)?")

# RN-010-02, 03 y 09: "4x12", "4 X 12", "4×12", "4*12", y un rango "8-12", "8–12" u "8 a 12".
_SERIES_X_REPS = re.compile(r"(?<![\d.,])(\d+)\s*[xX×*]\s*(\d+)(?:\s*[-–]\s*(\d+)|\s+a\s+(\d+))?(?!\d)")

# Spec 011 (RN-011-13): "3x45s", "3x45 s", "3x30 seg", "1x2min", "3x1:30", "1x1:30,5".
# El tiempo lleva unidad o dos puntos: "3x45" sin unidad sigue siendo reps.
_TIEMPO = r"\d+:[0-5]\d(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:seg|min|s)(?![^\W\d_])"
_SERIES_X_TIEMPO = re.compile(r"(?<![\d.,])(\d+)\s*[xX×*]\s*(" + _TIEMPO + r")", re.IGNORECASE)
_MINUTOS = re.compile(r"^(\d+(?:[.,]\d+)?)\s*min$", re.IGNORECASE)
_SEGUNDOS = re.compile(r"^(\d+(?:[.,]\d+)?)\s*(?:seg|s)$", re.IGNORECASE)
# "100m", "100 m", "1,5km": la distancia va justo después del tiempo.
_DISTANCIA = re.compile(r"^(\d+(?:[.,]\d+)?)\s*(km|m)(?![^\W\d_])\s*(.*)$", re.IGNORECASE)

# RN-010-05: "50", "52,5", "12.5", con "kg" opcional, pegado o no.
_PESO = re.compile(r"^(\d+(?:[.,]\d+)?)\s*(?:kg)?$", re.IGNORECASE)
_PESO_CON_OTRA_UNIDAD = re.compile(r"^\d+(?:[.,]\d+)?\s*[^\d\s]+$")

# Lo que suele separar el nombre de las series: "Press militar - 4x10", "Press militar: 4x10".
_SEPARADORES_AL_FINAL = " -–:·,"

PESO_CORPORAL = "PC"

# RNF-010-02.
LARGO_MAXIMO_DEL_TEXTO = 5000

# Igual que en JavaScript: solo saltos de línea, no los demás separadores de Unicode.
_SALTO_DE_LINEA = re.compile(r"\r\n|\r|\n")

# RN-010-01: "Días: lunes, jueves".
_LINEA_DE_DIAS = re.compile(r"^d[ií]as\s*:(.*)$", re.IGNORECASE)
_DIAS = {"lunes": 1, "martes": 2, "miercoles": 3, "jueves": 4, "viernes": 5, "sabado": 6, "domingo": 7}


@dataclass(frozen=True)
class Linea:
    """Una línea de ejercicio leída. Si `error` no es None, lo demás puede estar incompleto."""

    nombre: str = ""
    clave: str = ""
    series: int | None = None
    reps: int | None = None
    peso: Decimal | None = None
    # Spec 011: por tiempo, `reps` vacío, `tiempo` en décimas y `distancia` en metros.
    tiempo: int | None = None
    distancia: int | None = None
    error: str | None = None
    # Flujo 3c: (series, reps) al revés, cuando así sí caben.
    propuesta: tuple[int, int] | None = None
    # Número de la línea en el texto pegado, contando las vacías.
    numero: int = 0


@dataclass(frozen=True)
class ErrorDelTexto:
    """Un error que no es de un ejercicio: el nombre, los días o el texto entero."""

    numero: int | None
    mensaje: str


@dataclass(frozen=True)
class RutinaLeida:
    nombre: str = ""
    dias: list[int] = field(default_factory=list)
    filas: list[Linea] = field(default_factory=list)
    errores: list[ErrorDelTexto] = field(default_factory=list)

    @property
    def hay_errores(self) -> bool:
        """RF-010-03: mientras haya uno, no se guarda."""
        return bool(self.errores) or any(fila.error for fila in self.filas)


def leer_rutina(texto: str) -> RutinaLeida:
    """RN-010-01: el nombre, los días y una fila por ejercicio, en el orden del texto."""
    if len(texto) > LARGO_MAXIMO_DEL_TEXTO:
        mensaje = f"El texto admite máximo 5.000 caracteres; tiene {len(texto):,}.".replace(",", ".")
        return RutinaLeida(errores=[ErrorDelTexto(None, mensaje)])
    if not texto.strip():
        return RutinaLeida(errores=[ErrorDelTexto(None, "Pega el texto de la rutina.")])

    nombre: str | None = None
    dias: list[int] = []
    filas: list[Linea] = []
    errores: list[ErrorDelTexto] = []
    vistas: set[str] = set()
    for numero, cruda in enumerate(_SALTO_DE_LINEA.split(texto), start=1):
        linea = cruda.strip()
        if not linea:
            continue
        de_dias = _LINEA_DE_DIAS.match(linea)
        if de_dias:
            try:
                dias = leer_dias(de_dias.group(1))
            except ErrorDeValidacion as error:
                errores.append(ErrorDelTexto(numero, error.mensaje))
        elif nombre is None and not _es_de_ejercicio(linea):
            nombre = linea
            try:
                validar_nombre_de_rutina(nombre)
            except ErrorDeValidacion as error:
                errores.append(ErrorDelTexto(numero, error.mensaje))
        else:
            fila = replace(leer_linea(linea), numero=numero)
            if fila.error is None:
                if fila.clave in vistas:
                    fila = replace(fila, error=f"{fila.nombre} aparece dos veces.")
                vistas.add(fila.clave)
            filas.append(fila)

    if nombre is None:
        errores.append(ErrorDelTexto(None, "Escribe el nombre de la rutina en la primera línea."))
    if not filas:
        errores.append(ErrorDelTexto(None, "Agrega al menos un ejercicio."))
    elif len(filas) > MAXIMO_DE_EJERCICIOS:
        errores.append(ErrorDelTexto(None, f"Máximo {MAXIMO_DE_EJERCICIOS} ejercicios; hay {len(filas)}."))
    return RutinaLeida(nombre=nombre or "", dias=dias, filas=filas, errores=errores)


def leer_dias(texto: str) -> list[int]:
    """Lee "lunes, jueves" o "Miercoles y SÁBADO": sin tildes ni mayúsculas, sin repetir."""
    palabras = [palabra for palabra in re.split(r"[,\s]+", texto) if palabra and palabra.casefold() != "y"]
    dias = set()
    for palabra in palabras:
        dia = _DIAS.get(clave_de_ejercicio(palabra))
        if dia is None:
            raise ErrorDeValidacion("dias", f"No entendí el día «{palabra}».")
        dias.add(dia)
    return sorted(dias)


def _es_de_ejercicio(linea: str) -> bool:
    sin_arroba = _ARROBA.sub(" ", linea)
    return bool(_SERIES_X_TIEMPO.search(sin_arroba) or _SERIES_X_REPS.search(sin_arroba))


def leer_linea(texto: str) -> Linea:
    linea = _ARROBA.sub(" ", texto)
    por_tiempo = list(_SERIES_X_TIEMPO.finditer(linea))
    if por_tiempo:
        return _leer_linea_por_tiempo(linea, por_tiempo[-1])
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


def _nombre_de(linea: str, inicio: int) -> str:
    return " ".join(linea[:inicio].strip().rstrip(_SEPARADORES_AL_FINAL).split())


def _leer_linea_por_tiempo(linea: str, partes) -> Linea:
    """RN-011-13: "<nombre> <series>x<tiempo> [<distancia>] [<peso> kg]"."""
    nombre = _nombre_de(linea, partes.start())
    try:
        nombre = validar_nombre_de_ejercicio(nombre)
    except ErrorDeValidacion as error:
        return Linea(nombre=nombre, error=error.mensaje)
    clave = clave_de_ejercicio(nombre)
    series = int(partes.group(1))
    try:
        validar_series_previstas(series)
        tiempo = _leer_tiempo_escrito(partes.group(2))
        resto = linea[partes.end() :].strip()
        distancia = None
        con_distancia = _DISTANCIA.match(resto)
        if con_distancia:
            metros = Decimal(con_distancia.group(1).replace(",", "."))
            distancia = validar_distancia(metros * 1000 if con_distancia.group(2).lower() == "km" else metros)
            resto = con_distancia.group(3).strip()
        peso = _leer_peso(resto)
    except ErrorDeValidacion as error:
        return Linea(nombre=nombre, clave=clave, series=series, error=error.mensaje)
    return Linea(nombre=nombre, clave=clave, series=series, tiempo=tiempo, distancia=distancia, peso=peso)


def _leer_tiempo_escrito(texto: str) -> int:
    """"45s", "45 s", "30 seg" o "13,8s"; "2min"; "1:30". Devuelve décimas."""
    limpio = texto.strip()
    minutos = _MINUTOS.match(limpio)
    if minutos:
        return validar_tiempo(Decimal(minutos.group(1).replace(",", ".")) * 60)
    segundos = _SEGUNDOS.match(limpio)
    return leer_tiempo(segundos.group(1) if segundos else limpio)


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
