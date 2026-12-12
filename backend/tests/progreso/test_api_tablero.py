"""El tablero del inicio por la API (T-009-08).

Spec 009 · RF-009-02 a 13 · CA-009-04a, 04c, 07a, 09c, 13a · plan 009, sección 4.3.
Las cuentas finas están en `tests/reglas/test_tablero.py`; aquí se prueba
que el servicio las junta bien con datos reales.

"Hoy" es el miércoles 2 de diciembre de 2026 a las 6 p. m., hora de Colombia.
"""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from .conftest import BACKEND

pytestmark = pytest.mark.django_db

URL = "/api/progreso/tablero/"
BOGOTA = ZoneInfo("America/Bogota")


def hora(dia, mes=12, h=7):
    return datetime(2026, mes, dia, h, tzinfo=BOGOTA)


@pytest.fixture
def miercoles(reloj, api):
    reloj._ahora = hora(2, h=18)
    # Se vuelve a entrar: adelantar el reloj vencería el acceso de 7 días.
    api.client.force_login(api.cuenta, backend=BACKEND)
    return reloj


def tablero(api, fuerza=None):
    respuesta = api.get(URL + (f"?fuerza={fuerza}" if fuerza is not None else ""))
    assert respuesta.status_code == 200, respuesta.content
    return respuesta.json()


def ca_009_04a(api):
    """Esta semana: press el lunes, sentadilla el martes y dominadas hoy; la pasada, 2.150 kg a esta altura."""
    api.sesion_terminada([(100, 10)], inicio=hora(23, mes=11), ejercicio="Press de banca")
    api.sesion_terminada([(115, 10)], inicio=hora(25, mes=11), ejercicio="Press de banca")
    api.sesion_terminada([(185, 10)], inicio=hora(27, mes=11), ejercicio="Press de banca")
    api.sesion_terminada([(60, 10), (60, 8)], inicio=hora(30, mes=11), ejercicio="Press de banca")
    api.sesion_terminada([(100, 5)] * 3, inicio=hora(1), ejercicio="Sentadilla", grupo="Pierna")
    api.sesion_terminada([(0, 10)], inicio=hora(2), ejercicio="Dominadas", grupo="Espalda")


# --- Sin sesiones (RF-009-13) -------------------------------------------------


def test_ca_009_13a_cuenta_nueva_solo_trae_el_peso(api, miercoles):
    assert tablero(api) == {"vacio": True, "peso": None}


def test_sin_sesiones_el_peso_se_manda_igual(api, miercoles):
    api.put("/api/peso/estatura/", estatura=175)
    api.put("/api/peso/2026-12-01/", peso=77.5)

    assert tablero(api) == {
        "vacio": True,
        "peso": {
            "actual": 77.5,
            "cambio": None,
            "estatura": True,
            "imc": {"valor": 25.3, "categoria": "Sobrepeso"},
            "imc_anterior": None,
        },
    }


def test_sin_estatura_el_peso_va_sin_imc(api, miercoles):
    api.put("/api/peso/2026-11-20/", peso=78)
    api.put("/api/peso/2026-12-01/", peso=77.5)

    assert tablero(api)["peso"] == {
        "actual": 77.5,
        "cambio": {"kg": 0.5, "direccion": "bajo"},
        "estatura": False,
        "imc": None,
        "imc_anterior": None,
    }


# --- La respuesta completa (plan 009, 4.3) ------------------------------------


def test_ca_009_04a_la_semana_y_la_forma_de_la_respuesta(api, miercoles):
    api.put("/api/progreso/meta/", meta=4)
    ca_009_04a(api)

    datos = tablero(api)

    assert set(datos) == {
        "vacio", "hoy", "racha", "semana", "constancia", "volumen_por_semana", "grupos", "records", "fuerza", "peso"
    }
    assert datos["vacio"] is False
    assert datos["hoy"] == "2026-12-02"
    assert datos["semana"] == {"sesiones": 3, "meta": 4, "volumen": 2580, "cambio_volumen": 20, "series": 6}
    assert datos["racha"] == 0
    assert datos["constancia"] == {
        "desde": "2026-09-14",
        "dias_entrenados": ["2026-11-23", "2026-11-25", "2026-11-27", "2026-11-30", "2026-12-01", "2026-12-02"],
    }
    assert len(datos["volumen_por_semana"]) == 8
    assert datos["volumen_por_semana"][-2:] == [
        {"inicio": "2026-11-23", "volumen": 4000},
        {"inicio": "2026-11-30", "volumen": 2580},
    ]
    assert datos["peso"] is None


def test_ca_009_04c_sesiones_de_la_semana_frente_a_la_meta(api, miercoles):
    api.put("/api/progreso/meta/", meta=4)
    api.sesion_terminada([(50, 5)], inicio=hora(30, mes=11))
    api.sesion_terminada([(50, 5)], inicio=hora(1))

    assert tablero(api)["semana"]["sesiones"] == 2
    assert tablero(api)["semana"]["meta"] == 4


def test_sin_volumen_a_esta_altura_el_cambio_es_null(api, miercoles):
    api.sesion_terminada([(50, 5)], inicio=hora(1))

    assert tablero(api)["semana"]["cambio_volumen"] is None


def test_la_racha_cuenta_las_semanas_cumplidas(api, miercoles):
    for dia, mes in [(9, 11), (16, 11), (23, 11)]:
        api.sesion_terminada([(50, 5)], inicio=hora(dia, mes=mes))

    assert tablero(api)["racha"] == 3


def test_ca_009_07a_series_por_grupo_de_esta_semana(api, miercoles):
    api.sesion_terminada([(40, 10)] * 9, inicio=hora(30, mes=11), ejercicio="Press de banca", grupo="Pecho")
    api.sesion_terminada([(15, 10)] * 4, inicio=hora(1), ejercicio="Curl de bíceps", grupo="Bíceps")
    api.sesion_terminada([(100, 5)], inicio=hora(23, mes=11), ejercicio="Sentadilla", grupo="Pierna")

    grupos = tablero(api)["grupos"]

    assert grupos[:2] == [{"nombre": "Pecho", "series": 9}, {"nombre": "Bíceps", "series": 4}]
    assert {"nombre": "Pierna", "series": 0} in grupos


# --- Récords (RF-009-08) ------------------------------------------------------


def test_records_recientes_con_su_mejora(api, miercoles):
    api.sesion_terminada([(35, 6)], inicio=hora(16, mes=11))
    api.sesion_terminada([(37.5, 5)], inicio=hora(30, mes=11))
    api.sesion_terminada([(15, 10)], inicio=hora(10, mes=11), ejercicio="Curl de bíceps", grupo="Bíceps")
    api.sesion_terminada([(15, 12)], inicio=hora(1), ejercicio="Curl de bíceps", grupo="Bíceps")

    assert tablero(api)["records"] == {
        "recientes": [
            {"clave": "curl de biceps", "nombre": "Curl de bíceps", "peso": 15.0, "reps": 12, "tiempo": None, "distancia": None,
             "fecha": "2026-12-01",
             "mejora": {"tipo": "reps", "valor": 2}},
            {"clave": "press inclinado", "nombre": "Press inclinado", "peso": 37.5, "reps": 5, "tiempo": None, "distancia": None,
             "fecha": "2026-11-30",
             "mejora": {"tipo": "kg", "valor": 2.5}},
        ],
        "ultimo": None,
    }


def test_ca_009_08c_sin_recientes_viene_el_ultimo(api, miercoles):
    api.sesion_terminada([(100, 5)], inicio=hora(1, mes=10), ejercicio="Sentadilla", grupo="Pierna")
    api.sesion_terminada([(105, 3)], inicio=hora(20, mes=10), ejercicio="Sentadilla", grupo="Pierna")

    records = tablero(api)["records"]

    assert records["recientes"] == []
    assert records["ultimo"]["fecha"] == "2026-10-20"
    assert records["ultimo"]["mejora"] == {"tipo": "kg", "valor": 5.0}


def test_sin_records_superados_no_hay_ultimo(api, miercoles):
    api.sesion_terminada([(50, 5)], inicio=hora(1))

    assert tablero(api)["records"] == {"recientes": [], "ultimo": None}


# --- Fuerza estimada (RF-009-09) ----------------------------------------------


def seis_y_seis(api):
    for semana in range(6):
        dia = 19 + semana * 7  # lunes 19 oct, 26 oct, …, 23 nov
        mes = 10 if dia <= 31 else 11
        dia = dia if dia <= 31 else dia - 31
        api.sesion_terminada([(100, 5)], inicio=hora(dia, mes=mes), ejercicio="Sentadilla", grupo="Pierna")
        api.sesion_terminada([(80, 5)], inicio=hora(dia, mes=mes, h=19), ejercicio="Press de banca")


def test_ca_009_09c_por_defecto_el_mas_reciente_si_empatan(api, miercoles):
    seis_y_seis(api)

    fuerza = tablero(api)["fuerza"]

    assert fuerza["clave"] == "press de banca"
    assert fuerza["nombre"] == "Press de banca"
    assert fuerza["opciones"] == [
        {"clave": "press de banca", "nombre": "Press de banca"},
        {"clave": "sentadilla", "nombre": "Sentadilla"},
    ]
    assert len(fuerza["puntos"]) == 6
    assert fuerza["puntos"][0] == {"fecha": "2026-10-19", "valor": 93.3}


def test_ca_009_09c_el_elegido_llega_en_la_direccion(api, miercoles):
    seis_y_seis(api)

    fuerza = tablero(api, fuerza="sentadilla")["fuerza"]

    assert fuerza["clave"] == "sentadilla"
    assert fuerza["puntos"][-1] == {"fecha": "2026-11-23", "valor": 116.7}


@pytest.mark.parametrize("fuerza", ["remo", "", "%00", "x" * 300])
def test_una_clave_que_no_se_puede_graficar_da_el_de_por_defecto_nunca_404(api, miercoles, fuerza):
    seis_y_seis(api)

    assert tablero(api, fuerza=fuerza)["fuerza"]["clave"] == "press de banca"


def test_ca_009_09d_solo_peso_corporal_no_hay_fuerza(api, miercoles):
    api.sesion_terminada([(0, 10)], inicio=hora(1), ejercicio="Dominadas", grupo="Espalda")

    assert tablero(api)["fuerza"] is None
