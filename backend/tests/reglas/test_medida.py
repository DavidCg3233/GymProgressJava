"""La medida de una serie y "supera" con ejercicios por tiempo (T-011-02).

Spec 011 · RN-011-08, 10 · CA-011-06a y la mitad "plancha" de CA-011-06c.
El ejercicio se describe por su "gana": vacío es por reps (lo de siempre),
"mas" o "menos" es por tiempo. El tiempo va en décimas de segundo.
Espejo de frontend/src/reglas/medida.test.js.
"""

from decimal import Decimal

import pytest

from reglas.progreso import SerieHecha, medida, mejor_serie, supera


def serie(peso, tiempo, cuando=0, distancia=None):
    return SerieHecha(Decimal(peso), None, cuando, tiempo=tiempo, distancia=distancia)


@pytest.mark.parametrize(
    ("gana", "nueva", "anterior", "esperado"),
    [
        pytest.param("mas", serie(10, 400), serie(0, 750), True, id="mas: mas peso gana aunque dure menos"),
        pytest.param("mas", serie(0, 760), serie(0, 750), True, id="mas: mismo peso, mas tiempo"),
        pytest.param("mas", serie(0, 750), serie(0, 750), False, id="mas: empatar no es superar"),
        pytest.param("mas", serie(0, 900), serie(5, 300), False, id="mas: menos peso no supera"),
        pytest.param("menos", serie(0, 138), serie(0, 142), True, id="menos: menos tiempo gana"),
        pytest.param("menos", serie(0, 142), serie(0, 142), False, id="menos: empatar no es superar"),
        pytest.param("menos", serie(0, 150), serie(0, 142), False, id="menos: mas tiempo no supera"),
        pytest.param("menos", serie(20, 142), serie(0, 142), False, id="menos: el peso no cuenta"),
    ],
)
def test_supera_por_tiempo(gana, nueva, anterior, esperado):
    assert supera(nueva, anterior, gana) is esperado


def test_sin_gana_es_por_reps_como_siempre():
    assert supera(SerieHecha(Decimal(50), 12), SerieHecha(Decimal(50), 10)) is True
    assert supera(SerieHecha(Decimal(50), 12), SerieHecha(Decimal(50), 10), "") is True
    assert medida(SerieHecha(Decimal(50), 12)) == (Decimal(50), 12)


def test_ca_011_06a_en_la_plancha_mas_peso_gana():
    series = [serie(0, 600, 1), serie(0, 750, 2), serie(10, 400, 3)]

    assert mejor_serie(series, "mas") == serie(10, 400, 3)
    assert mejor_serie(series[:2], "mas") == serie(0, 750, 2)


def test_en_un_empate_por_tiempo_gana_la_mas_antigua():
    series = [serie(0, 142, 1), serie(0, 138, 3), serie(0, 138, 2)]

    assert mejor_serie(series, "menos") == serie(0, 138, 2)


def test_lo_previsto_de_una_rutina_tambien_se_compara():
    # Un previsto no es una SerieHecha: basta con que tenga peso y tiempo.
    class Previsto:
        peso = Decimal(0)
        tiempo = 450

    assert supera(serie(0, 750), Previsto(), "mas") is True
