"""Récords por distancia (T-011-03).

Spec 011 · RN-011-09 · CA-011-06b y la mitad "sprint" de CA-011-06c.
Si gana menos tiempo hay un récord por distancia, con la distancia como
texto ("100"; "" sin distancia), porque así viaja en el JSON del arranque.
Espejo de frontend/src/reglas/recordsPorDistancia.test.js.
"""

from decimal import Decimal

from reglas.progreso import SerieHecha, clave_de_distancia, records_de


def sprint(tiempo, distancia, cuando):
    return SerieHecha(Decimal(0), None, cuando, tiempo=tiempo, distancia=distancia)


def test_ca_011_06b_uno_por_distancia():
    series = [sprint(142, 100, 1), sprint(138, 100, 2), sprint(290, 200, 3)]

    assert records_de(series, "menos") == {"100": sprint(138, 100, 2), "200": sprint(290, 200, 3)}


def test_las_series_sin_distancia_forman_su_grupo():
    series = [sprint(600, None, 1), sprint(580, None, 2), sprint(142, 100, 3)]

    assert records_de(series, "menos") == {"": sprint(580, None, 2), "100": sprint(142, 100, 3)}


def test_si_gana_mas_tiempo_o_es_por_reps_hay_un_solo_record():
    plancha = [SerieHecha(Decimal(0), None, 1, tiempo=600, distancia=None), SerieHecha(Decimal(0), None, 2, tiempo=750)]
    banca = [SerieHecha(Decimal(50), 10, 1), SerieHecha(Decimal(55), 8, 2)]

    assert records_de(plancha, "mas") == plancha[1]
    assert records_de(banca, None) == banca[1]
    assert records_de([], "menos") == {}
    assert records_de([], None) is None


def test_clave_de_distancia():
    assert (clave_de_distancia(100), clave_de_distancia(None)) == ("100", "")
