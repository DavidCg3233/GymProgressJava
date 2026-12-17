"""Ejercicios por tiempo en el texto de la spec 010 (T-011-17).

Spec 011 · RF-011-09 · RN-011-13 · CA-011-09a (la lectura).
"<nombre> <series>x<tiempo> [<distancia>] [<peso> kg]". El tiempo lleva
unidad ("45s", "2min") o va con dos puntos ("1:30"); sin unidad es reps.
La misma tabla vive en frontend/src/reglas/textoPorTiempo.test.js.
`tiempo` va en décimas de segundo, como lo guardan las reglas de series.
"""

from decimal import Decimal

import pytest

from reglas.rutina_en_texto import leer_linea, leer_rutina

# (línea, (nombre, series, tiempo en décimas, distancia, peso))
LINEAS_POR_TIEMPO = [
    # RN-011-13: los ejemplos de la spec.
    ("Plancha 3x45s", ("Plancha", 3, 450, None, "0")),
    ("Sprint 6x15s 100m", ("Sprint", 6, 150, 100, "0")),
    ("Plancha 3x60s 10 kg", ("Plancha", 3, 600, None, "10")),
    # CA-011-09a.
    ("Plancha 3x1:00 10 kg", ("Plancha", 3, 600, None, "10")),
    # Formas del tiempo: con espacio, décima, minutos, "seg".
    ("Plancha 3x45 s", ("Plancha", 3, 450, None, "0")),
    ("Sprint 6x13,8s 100 m", ("Sprint", 6, 138, 100, "0")),
    ("Remo ergómetro 1x2min", ("Remo ergómetro", 1, 1200, None, "0")),
    ("Remo ergómetro 1x1:30,5", ("Remo ergómetro", 1, 905, None, "0")),
    ("Plancha 3 x 30 seg", ("Plancha", 3, 300, None, "0")),
    # Distancia en km, y el "@" se ignora como siempre.
    ("Remo ergómetro 1x5:30 1,5km @8", ("Remo ergómetro", 1, 3300, 1500, "0")),
    ("Trineo 4x20s 20m 40 kg", ("Trineo", 4, 200, 20, "40")),
]

# (línea, fragmento del error)
LINEAS_POR_TIEMPO_CON_ERROR = [
    ("Plancha 3x0s", "entre 1 s y 60 min"),
    ("Plancha 3x61min", "entre 1 s y 60 min"),
    ("Sprint 6x13,85s", "una sola décima"),
    ("Sprint 6x15s 0m", "entre 1 m y 50 km"),
    ("Sprint 6x15s 1,5m", "metros enteros"),
    ("Plancha 12x45s", "series"),
    ("Sprint 6x15s 100m 20 lb", "Solo se admite kg"),
]


@pytest.mark.parametrize("linea,esperado", LINEAS_POR_TIEMPO)
def test_lee_una_linea_por_tiempo(linea, esperado):
    nombre, series, tiempo, distancia, peso = esperado
    leida = leer_linea(linea)
    assert leida.error is None, leida.error
    assert (leida.nombre, leida.series, leida.reps, leida.tiempo, leida.distancia, leida.peso) == (
        nombre, series, None, tiempo, distancia, Decimal(peso)
    )


@pytest.mark.parametrize("linea,fragmento", LINEAS_POR_TIEMPO_CON_ERROR)
def test_una_linea_por_tiempo_que_no_sirve_dice_por_que(linea, fragmento):
    leida = leer_linea(linea)
    assert leida.error is not None
    assert fragmento.lower() in leida.error.lower()


def test_sin_unidad_sigue_siendo_reps():
    leida = leer_linea("Plancha 3x45")
    assert (leida.reps, leida.tiempo) == (45, None)


def test_una_rutina_mezcla_reps_y_tiempo():
    rutina = leer_rutina("Core\nPlancha 3x1:30\nCrunch 3x20\nSprint 6x15s 100m")
    assert rutina.errores == []
    assert [(f.nombre, f.reps, f.tiempo, f.distancia) for f in rutina.filas] == [
        ("Plancha", None, 900, None),
        ("Crunch", 20, None, None),
        ("Sprint", None, 150, 100),
    ]
