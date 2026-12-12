"""Tiempo y distancia de una serie (T-011-01).

Spec 011 · RN-011-04, 05 · CA-011-04b. El tiempo se guarda en décimas de
segundo, como entero (plan 011, sección 5). Espejo de
frontend/src/reglas/tiempo.test.js: mismos casos y mismos mensajes.
"""

import pytest

from reglas.errores import ErrorDeValidacion
from reglas.series import leer_tiempo, texto_de_distancia, texto_de_tiempo, validar_distancia, validar_tiempo

# --- Tiempo (RN-011-04): de 1 s a 60 min, con una décima ----------------------


@pytest.mark.parametrize(
    ("entrada", "decimas"),
    [
        pytest.param(1, 10, id="el minimo, 1 s"),
        pytest.param("45", 450, id="45 s"),
        pytest.param("13,8", 138, id="una decima con coma"),
        pytest.param("13.8", 138, id="una decima con punto"),
        pytest.param(13.8, 138, id="un numero de coma flotante"),
        pytest.param("59.9", 599, id="justo antes del minuto"),
        pytest.param(3600, 36000, id="el maximo, 60 min"),
        pytest.param("1.0", 10, id="un cero decimal no cuenta"),
    ],
)
def test_tiempo_valido_se_devuelve_en_decimas(entrada, decimas):
    assert validar_tiempo(entrada) == decimas


@pytest.mark.parametrize(
    ("entrada", "mensaje"),
    [
        pytest.param(None, "Escribe el tiempo.", id="vacio"),
        pytest.param(" ", "Escribe el tiempo.", id="solo espacios"),
        pytest.param("rapido", "El tiempo debe ser un número.", id="texto"),
        pytest.param(True, "El tiempo debe ser un número.", id="un booleano"),
        pytest.param(0, "El tiempo debe estar entre 1 s y 60 min.", id="CA-011-04b: 0 s"),
        pytest.param("0.9", "El tiempo debe estar entre 1 s y 60 min.", id="menos de 1 s"),
        pytest.param(3601, "El tiempo debe estar entre 1 s y 60 min.", id="CA-011-04b: 3.601 s"),
        pytest.param(-5, "El tiempo debe estar entre 1 s y 60 min.", id="negativo"),
        pytest.param("12,34", "El tiempo admite una sola décima.", id="CA-011-04b: 12,34 s"),
    ],
)
def test_tiempo_invalido_explica_por_que(entrada, mensaje):
    with pytest.raises(ErrorDeValidacion) as error:
        validar_tiempo(entrada)
    assert (error.value.campo, error.value.mensaje) == ("tiempo", mensaje)


# --- Leer el tiempo como se escribe en la sesión -----------------------------


@pytest.mark.parametrize(
    ("texto", "decimas"),
    [
        pytest.param("45", 450, id="segundos"),
        pytest.param("13,8", 138, id="segundos con decima"),
        pytest.param("0:45", 450, id="minutos en cero"),
        pytest.param("1:30", 900, id="minuto y medio"),
        pytest.param("1:30,5", 905, id="con decima"),
        pytest.param(" 2:05 ", 1250, id="con espacios"),
        pytest.param("60:00", 36000, id="el maximo"),
    ],
)
def test_leer_tiempo(texto, decimas):
    assert leer_tiempo(texto) == decimas


@pytest.mark.parametrize(
    ("texto", "mensaje"),
    [
        pytest.param("1:75", "Escribe el tiempo como 45, 13,8 o 1:30.", id="mas de 59 segundos"),
        pytest.param("1:5", "Escribe el tiempo como 45, 13,8 o 1:30.", id="segundos de una cifra"),
        pytest.param("1:30:00", "Escribe el tiempo como 45, 13,8 o 1:30.", id="horas"),
        pytest.param("60:01", "El tiempo debe estar entre 1 s y 60 min.", id="pasa de 60 min"),
        pytest.param("", "Escribe el tiempo.", id="vacio"),
    ],
)
def test_leer_tiempo_invalido(texto, mensaje):
    with pytest.raises(ErrorDeValidacion) as error:
        leer_tiempo(texto)
    assert error.value.mensaje == mensaje


@pytest.mark.parametrize(
    ("decimas", "texto"),
    [
        pytest.param(10, "1 s", id="1 s"),
        pytest.param(450, "45 s", id="45 s"),
        pytest.param(138, "13,8 s", id="con decima"),
        pytest.param(599, "59,9 s", id="justo antes del minuto"),
        pytest.param(600, "1:00", id="un minuto"),
        pytest.param(900, "1:30", id="minuto y medio"),
        pytest.param(905, "1:30,5", id="con decima despues del minuto"),
        pytest.param(36000, "60:00", id="el maximo"),
    ],
)
def test_texto_de_tiempo(decimas, texto):
    assert texto_de_tiempo(decimas) == texto


# --- Distancia (RN-011-05): opcional, de 1 m a 50 km en metros enteros ------


@pytest.mark.parametrize(
    ("entrada", "metros"),
    [
        pytest.param(None, None, id="vacia es sin distancia"),
        pytest.param("", None, id="texto vacio"),
        pytest.param(1, 1, id="el minimo"),
        pytest.param("100", 100, id="100 m"),
        pytest.param(50000, 50000, id="el maximo"),
        pytest.param("1500.0", 1500, id="un cero decimal no cuenta"),
    ],
)
def test_distancia_valida(entrada, metros):
    assert validar_distancia(entrada) == metros


@pytest.mark.parametrize(
    ("entrada", "mensaje"),
    [
        pytest.param(0, "La distancia debe estar entre 1 m y 50 km.", id="CA-011-04b: 0 m"),
        pytest.param(50001, "La distancia debe estar entre 1 m y 50 km.", id="CA-011-04b: 50.001 m"),
        pytest.param("100,5", "La distancia va en metros enteros.", id="con decimales"),
        pytest.param("lejos", "La distancia va en metros enteros.", id="texto"),
    ],
)
def test_distancia_invalida(entrada, mensaje):
    with pytest.raises(ErrorDeValidacion) as error:
        validar_distancia(entrada)
    assert (error.value.campo, error.value.mensaje) == ("distancia", mensaje)


@pytest.mark.parametrize(
    ("metros", "texto"),
    [
        pytest.param(1, "1 m", id="1 m"),
        pytest.param(100, "100 m", id="100 m"),
        pytest.param(999, "999 m", id="justo antes del km"),
        pytest.param(1000, "1 km", id="1 km"),
        pytest.param(1500, "1,5 km", id="1,5 km"),
        pytest.param(1234, "1,234 km", id="metros sueltos"),
        pytest.param(50000, "50 km", id="el maximo"),
    ],
)
def test_texto_de_distancia(metros, texto):
    assert texto_de_distancia(metros) == texto
