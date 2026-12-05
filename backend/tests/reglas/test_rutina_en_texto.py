"""Leer una rutina escrita como texto (T-010-01 y 02).

Spec 010 · RN-010-01 a 06 y 09 · CA-010-01a, 01b, 01c, 03a a 03d · plan 010, sección 4.1.
La misma tabla vive en frontend/src/reglas/rutinaEnTexto.test.js: si una fila
cambia aquí, tiene que cambiar allá.
"""

from decimal import Decimal

import pytest

from reglas.rutina_en_texto import leer_linea

D = Decimal

# (línea, (nombre, series, reps, peso))
LINEAS_BUENAS = [
    # CA-010-01a: el "@2" se ignora (RN-010-04).
    ("Press de banca 4x12 @2 50 kg", ("Press de banca", 4, 12, "50")),
    # CA-010-01b: separadores, espacios, coma o punto, "kg" pegado u omitido, sin peso.
    ("Remo 4 X 10 52,5kg", ("Remo", 4, 10, "52.5")),
    ("Curl 3×15 12.5", ("Curl", 3, 15, "12.5")),
    ("Dominadas 3x8", ("Dominadas", 3, 8, "0")),
    ("Fondos 3*12 PC", ("Fondos", 3, 12, "0")),
    ("Fondos 3x12 pc", ("Fondos", 3, 12, "0")),
    ("Press de banca 4 x 12", ("Press de banca", 4, 12, "0")),
    # El "@" puede ir en cualquier lugar, y también es RPE (@8).
    ("Sentadilla 5x5 100 kg @8", ("Sentadilla", 5, 5, "100")),
    ("Sentadilla @1,5 5x5 100 kg", ("Sentadilla", 5, 5, "100")),
    # Un nombre con números.
    ("Press 45 grados 4x10 30 kg", ("Press 45 grados", 4, 10, "30")),
    # Espacios de más y un separador antes de las series.
    ("  Press   militar  -  4x10  ", ("Press militar", 4, 10, "0")),
    ("Press militar: 4x10", ("Press militar", 4, 10, "0")),
    # CA-010-01c: un rango toma el mínimo (RN-010-09).
    ("Remo 4x8-12 60 kg", ("Remo", 4, 8, "60")),
    ("Curl 3x10 a 15 12 kg", ("Curl", 3, 10, "12")),
    ("Curl 3x10–15", ("Curl", 3, 10, "0")),
    ("Curl 3x15-10", ("Curl", 3, 10, "0")),
    # Bordes de los rangos que ya existen.
    ("Prensa 1x1 500 kg", ("Prensa", 1, 1, "500")),
    ("Prensa 10x100 0,5 kg", ("Prensa", 10, 100, "0.5")),
]

# (línea, fragmento del error, propuesta o None)
LINEAS_CON_ERROR = [
    # CA-010-03c.
    ("Press de banca 50 kg", "Falta series x reps", None),
    ("Press de banca", "Falta series x reps", None),
    # CA-010-03a y flujo 3c: 12 series no existen, al revés sí.
    ("Press de banca 12x4 50 kg", "series", (4, 12)),
    # Sin propuesta si al revés tampoco cabe.
    ("Press de banca 12x11", "series", None),
    ("Press de banca 0x10", "series", None),
    ("Press de banca 4x0", "repeticiones", None),
    ("Press de banca 4x101", "repeticiones", None),
    ("Prensa 4x0-10", "repeticiones", None),
    # CA-010-03b.
    ("Sentadilla 5x5 600 kg", "entre 0 y 500", None),
    ("Prensa 4x10 100,3 kg", "0,5", None),
    ("Curl 3x12 30 lb", "Solo se admite kg", None),
    ("Curl 3x12 mucho", "No entendí el peso", None),
    # Sin nombre, o más largo de 50 (RN-002-07).
    ("4x12 50 kg", "nombre", None),
    ("A" * 51 + " 4x12", "50", None),
]


@pytest.mark.parametrize("linea,esperado", LINEAS_BUENAS)
def test_lee_una_linea_de_ejercicio(linea, esperado):
    nombre, series, reps, peso = esperado
    leida = leer_linea(linea)
    assert leida.error is None
    assert (leida.nombre, leida.series, leida.reps, leida.peso) == (nombre, series, reps, D(peso))


def test_la_clave_reconoce_el_ejercicio_sin_mayusculas_ni_tildes():
    # CA-010-04b: "press de BANCA" es "Press de banca".
    assert leer_linea("press de BANCA 4x12").clave == leer_linea("Press de banca 4x12").clave


@pytest.mark.parametrize("linea,fragmento,propuesta", LINEAS_CON_ERROR)
def test_una_linea_que_no_se_puede_leer_dice_por_que(linea, fragmento, propuesta):
    leida = leer_linea(linea)
    assert leida.error is not None
    assert fragmento.lower() in leida.error.lower()
    assert leida.propuesta == propuesta
