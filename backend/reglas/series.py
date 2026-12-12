"""Reglas de una serie: peso y repeticiones (spec 006, RF-006-24); tiempo y distancia (spec 011)."""

import re
from decimal import Decimal, InvalidOperation

from .errores import ErrorDeValidacion

# RN-006-02 y RN-006-03: de 0 a 500 kg en múltiplos de 0,5; 0 es peso corporal.
PESO_MINIMO = Decimal("0")
PESO_MAXIMO = Decimal("500")
PASO_DE_PESO = Decimal("0.5")

# RN-006-04: entero de 1 a 100.
REPETICIONES_MINIMAS = 1
REPETICIONES_MAXIMAS = 100

_CAMPO_PESO = "peso"
_CAMPO_REPS = "reps"


def validar_peso(valor: object) -> Decimal:
    """Devuelve el peso como decimal exacto, o explica por qué no es válido."""
    if _esta_vacio(valor):
        raise ErrorDeValidacion(_CAMPO_PESO, "Escribe el peso.")

    peso = _a_decimal(valor)
    if peso is None:
        raise ErrorDeValidacion(_CAMPO_PESO, "El peso debe ser un número.")
    if not PESO_MINIMO <= peso <= PESO_MAXIMO:
        raise ErrorDeValidacion(_CAMPO_PESO, "El peso debe estar entre 0 y 500 kg.")
    if peso % PASO_DE_PESO != 0:
        raise ErrorDeValidacion(_CAMPO_PESO, "El peso va de a 0,5 kg.")
    return peso


def validar_repeticiones(valor: object) -> int:
    """Devuelve las repeticiones como entero, o explica por qué no son válidas."""
    if _esta_vacio(valor):
        raise ErrorDeValidacion(_CAMPO_REPS, "Escribe las repeticiones.")

    cantidad = _a_decimal(valor)
    if cantidad is None or cantidad != cantidad.to_integral_value():
        raise ErrorDeValidacion(_CAMPO_REPS, "Las repeticiones deben ser un número entero.")
    if not REPETICIONES_MINIMAS <= cantidad <= REPETICIONES_MAXIMAS:
        raise ErrorDeValidacion(_CAMPO_REPS, "Las repeticiones deben estar entre 1 y 100.")
    return int(cantidad)


def _esta_vacio(valor: object) -> bool:
    return valor is None or (isinstance(valor, str) and not valor.strip())


def _a_decimal(valor: object) -> Decimal | None:
    """Convierte a decimal exacto. Devuelve None si no es un número finito.

    Se pasa por texto para no heredar la imprecisión de la coma flotante:
    Decimal(30.3) no es 30,3, pero Decimal("30.3") sí.
    """
    if isinstance(valor, bool):
        return None
    texto = str(valor).strip().replace(",", ".")
    try:
        numero = Decimal(texto)
    except InvalidOperation:
        return None
    return numero if numero.is_finite() else None


# --- Tiempo y distancia (spec 011 · RN-011-04, 05) ------------------------------
# El tiempo se guarda en décimas de segundo, como entero: 13,8 s = 138. Así se
# compara exacto, sin errores de redondeo, igual en Python y en JavaScript.

# RN-011-04: de 1 s a 60 min, con una décima.
TIEMPO_MINIMO = 10
TIEMPO_MAXIMO = 36000

# RN-011-05: de 1 m a 50 km, en metros enteros.
DISTANCIA_MINIMA = 1
DISTANCIA_MAXIMA = 50000

_CAMPO_TIEMPO = "tiempo"
_CAMPO_DISTANCIA = "distancia"
_RANGO_DE_TIEMPO = "El tiempo debe estar entre 1 s y 60 min."
_FORMATO_DE_TIEMPO = "Escribe el tiempo como 45, 13,8 o 1:30."
# "1:30" o "1:30,5": minutos, y segundos de dos cifras (00 a 59).
_MINUTOS_Y_SEGUNDOS = re.compile(r"^(\d+):([0-5]\d(?:[.,]\d+)?)$")


def validar_tiempo(valor: object) -> int:
    """Recibe segundos ("13,8", 45) y los devuelve en décimas, o explica por qué no sirven."""
    if _esta_vacio(valor):
        raise ErrorDeValidacion(_CAMPO_TIEMPO, "Escribe el tiempo.")

    segundos = _a_decimal(valor)
    if segundos is None:
        raise ErrorDeValidacion(_CAMPO_TIEMPO, "El tiempo debe ser un número.")
    decimas = segundos * 10
    if not TIEMPO_MINIMO <= decimas <= TIEMPO_MAXIMO:
        raise ErrorDeValidacion(_CAMPO_TIEMPO, _RANGO_DE_TIEMPO)
    if decimas != decimas.to_integral_value():
        raise ErrorDeValidacion(_CAMPO_TIEMPO, "El tiempo admite una sola décima.")
    return int(decimas)


def leer_tiempo(texto: str) -> int:
    """Lee el tiempo como se escribe en la sesión: "45", "13,8", "1:30" o "1:30,5"."""
    limpio = texto.strip()
    if ":" not in limpio:
        return validar_tiempo(limpio)
    partes = _MINUTOS_Y_SEGUNDOS.match(limpio)
    if partes is None:
        raise ErrorDeValidacion(_CAMPO_TIEMPO, _FORMATO_DE_TIEMPO)
    segundos = int(partes[1]) * 60 + _a_decimal(partes[2])
    return validar_tiempo(segundos)


def validar_medida(control: str, reps: object, tiempo: object, distancia: object) -> dict:
    """Spec 011: reps, o tiempo y distancia opcional, según cómo se mide el ejercicio.

    Devuelve {"reps", "tiempo" (décimas), "distancia"}. Lo del otro tipo es un
    error; un `null` explícito de una pantalla vieja cuenta como que no lo trae.
    """
    from .ejercicios import CONTROL_TIEMPO

    if control == CONTROL_TIEMPO:
        if reps is not None:
            raise ErrorDeValidacion(_CAMPO_REPS, "Este ejercicio se mide por tiempo.")
        return {"reps": None, "tiempo": validar_tiempo(tiempo), "distancia": validar_distancia(distancia)}
    if tiempo is not None or distancia is not None:
        raise ErrorDeValidacion("tiempo", "Este ejercicio se mide por reps.")
    return {"reps": validar_repeticiones(reps), "tiempo": None, "distancia": None}


def segundos(decimas: int | None) -> int | float | None:
    """Décimas de la base a los segundos de la API: 150 → 15, 138 → 13.8."""
    if decimas is None:
        return None
    return decimas // 10 if decimas % 10 == 0 else decimas / 10


def texto_de_tiempo(decimas: int) -> str:
    """RN-011-04: "45 s" y "13,8 s" bajo el minuto; "1:30" y "1:30,5" desde el minuto."""
    if decimas < 600:
        return f"{_con_decima(decimas)} s"
    minutos, resto = divmod(decimas, 600)
    segundos = _con_decima(resto)
    return f"{minutos}:{'0' if resto < 100 else ''}{segundos}"


def validar_distancia(valor: object) -> int | None:
    """Devuelve los metros, o None si no hay distancia (es opcional)."""
    if _esta_vacio(valor):
        return None
    metros = _a_decimal(valor)
    if metros is None or metros != metros.to_integral_value():
        raise ErrorDeValidacion(_CAMPO_DISTANCIA, "La distancia va en metros enteros.")
    if not DISTANCIA_MINIMA <= metros <= DISTANCIA_MAXIMA:
        raise ErrorDeValidacion(_CAMPO_DISTANCIA, "La distancia debe estar entre 1 m y 50 km.")
    return int(metros)


def texto_de_distancia(metros: int) -> str:
    """RN-011-05: "100 m" bajo el kilómetro; "1 km" y "1,5 km" desde el kilómetro."""
    if metros < 1000:
        return f"{metros} m"
    kilometros = f"{metros // 1000},{metros % 1000:03d}".rstrip("0").rstrip(",")
    return f"{kilometros} km"


def _con_decima(decimas: int) -> str:
    """138 → "13,8"; 450 → "45": la décima solo si la hay."""
    enteros, decima = divmod(decimas, 10)
    return f"{enteros},{decima}" if decima else str(enteros)
