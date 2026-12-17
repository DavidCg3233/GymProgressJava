"""Una sesión con ejercicios por tiempo se vuelve rutina (T-011-26).

Spec 008 (RN-008-05 a 07) con la medida de la spec 011 (plan 2.3, RN-011-08 a 10).
El tiempo va en décimas de segundo, como en la base.
"""

from decimal import Decimal as D

from reglas.progreso import SerieHecha
from reglas.sesion_a_rutina import Cambio, Previsto, actualizar_rutina, ejercicios_de_sesion, rutina_nueva


def por_tiempo(nombre, gana, *series):
    """Series confirmadas: (peso, tiempo en décimas, distancia)."""
    return {
        "clave": nombre.lower(),
        "nombre": nombre,
        "grupo": "Pierna",
        "gana": gana,
        "series": [
            SerieHecha(D(str(peso)), None, numero, tiempo, distancia)
            for numero, (peso, tiempo, distancia) in enumerate(series, start=1)
        ],
    }


def previsto(nombre, gana, series, peso, tiempo, distancia=None):
    return Previsto(nombre.lower(), nombre, "Pierna", series, D(str(peso)), None, tiempo, distancia, gana)


def test_mas_tiempo_toma_la_serie_con_mas_peso_y_despues_mas_tiempo():
    plancha = por_tiempo("Plancha", "mas", (0, 600, None), (0, 750, None), (10, 400, None))

    assert ejercicios_de_sesion([plancha]) == [previsto("Plancha", "mas", 3, 10, 400)]


def test_menos_tiempo_toma_la_distancia_con_mas_series_y_su_mejor_tiempo():
    sprint = por_tiempo("Sprint", "menos", (0, 290, 200), (0, 142, 100), (0, 138, 100), (0, 150, 100))

    assert ejercicios_de_sesion([sprint]) == [previsto("Sprint", "menos", 3, 0, 138, 100)]


def test_menos_tiempo_con_distancias_empatadas_toma_la_primera():
    sprint = por_tiempo("Sprint", "menos", (0, 290, 200), (0, 142, 100))

    assert ejercicios_de_sesion([sprint]) == [previsto("Sprint", "menos", 1, 0, 290, 200)]


def test_rutina_nueva_con_plancha_y_sprint():
    sesion = [por_tiempo("Plancha", "mas", (0, 450, None)), por_tiempo("Sprint", "menos", (0, 142, 100))]

    assert rutina_nueva(ejercicios_de_sesion(sesion)) == [
        previsto("Plancha", "mas", 1, 0, 450),
        previsto("Sprint", "menos", 1, 0, 142, 100),
    ]


def test_actualizar_mejora_la_plancha_y_el_sprint_a_la_misma_distancia():
    rutina = [previsto("Plancha", "mas", 3, 0, 450), previsto("Sprint", "menos", 6, 0, 150, 100)]
    sesion = ejercicios_de_sesion([por_tiempo("Plancha", "mas", (0, 550, None)), por_tiempo("Sprint", "menos", (0, 142, 100))])

    nuevos, cambios = actualizar_rutina(rutina, sesion)

    assert nuevos == [previsto("Plancha", "mas", 3, 0, 550), previsto("Sprint", "menos", 6, 0, 142, 100)]
    assert cambios == [
        Cambio("mejora", "Plancha", antes=(D("0"), None, 450, None), despues=(D("0"), None, 550, None)),
        Cambio("mejora", "Sprint", antes=(D("0"), None, 150, 100), despues=(D("0"), None, 142, 100)),
    ]


def test_un_sprint_a_otra_distancia_no_mejora_la_rutina():
    rutina = [previsto("Sprint", "menos", 6, 0, 150, 100)]
    sesion = ejercicios_de_sesion([por_tiempo("Sprint", "menos", (0, 290, 200))])

    nuevos, cambios = actualizar_rutina(rutina, sesion)

    assert nuevos == rutina
    assert [c.tipo for c in cambios] == ["igual"]


def test_un_tiempo_peor_no_mejora():
    rutina = [previsto("Sprint", "menos", 6, 0, 138, 100), previsto("Plancha", "mas", 3, 10, 450)]
    sesion = ejercicios_de_sesion(
        [por_tiempo("Sprint", "menos", (0, 142, 100)), por_tiempo("Plancha", "mas", (0, 900, None))]
    )

    nuevos, cambios = actualizar_rutina(rutina, sesion)

    assert nuevos == rutina
    assert [c.tipo for c in cambios] == ["igual", "igual"]


def test_un_ejercicio_de_otro_tipo_con_la_misma_clave_no_se_compara():
    """Un dato raro (la rutina por reps, la sesión por tiempo) deja lo previsto como está."""
    rutina = [Previsto("plancha", "Plancha", "Abdomen", 3, D("0"), 30)]
    sesion = ejercicios_de_sesion([por_tiempo("Plancha", "mas", (0, 900, None))])

    nuevos, cambios = actualizar_rutina(rutina, sesion)

    assert (nuevos, [c.tipo for c in cambios]) == (rutina, ["igual"])
