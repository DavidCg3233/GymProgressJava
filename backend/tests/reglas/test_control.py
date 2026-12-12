"""Cómo se mide un ejercicio (T-011-06 y T-011-12).

Spec 011 · RN-011-01, 02. Espejo de frontend/src/reglas/control.test.js: mismos casos.
"""

import pytest

from reglas.ejercicios import validar_control
from reglas.errores import ErrorDeValidacion

MEDIDA = "Elige cómo se mide: reps o tiempo."
GANA = "Elige si gana más tiempo o menos tiempo."


@pytest.mark.parametrize(
    ("control", "gana", "esperado"),
    [
        ("reps", None, ("reps", "")),
        ("reps", "mas", ("reps", "")),
        ("tiempo", "mas", ("tiempo", "mas")),
        ("tiempo", "menos", ("tiempo", "menos")),
    ],
)
def test_validos(control, gana, esperado):
    assert validar_control(control, gana) == esperado


@pytest.mark.parametrize(
    ("control", "gana", "mensaje"),
    [
        ("tiempo", None, GANA),
        ("tiempo", "", GANA),
        ("tiempo", "igual", GANA),
        ("peso", None, MEDIDA),
        ("", None, MEDIDA),
    ],
)
def test_invalidos(control, gana, mensaje):
    with pytest.raises(ErrorDeValidacion) as error:
        validar_control(control, gana)
    assert error.value.mensaje == mensaje
