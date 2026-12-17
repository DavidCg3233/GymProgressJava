"""Huella de los datos guardados (spec 008 · T-008-15 · RNF-008-04).

Saca un resumen de cada fila de sesiones, ejercicios de sesión, series, rutinas y
sus ejercicios, para comparar antes y después de un cambio y probar que no se
perdió ni se cambió nada sin querer.

    python manage.py huella_de_datos > antes.json
    ... recorrido ...
    python manage.py huella_de_datos --comparar antes.json

No escribe nada en la base. Solo lee.

Spec 011 (T-011-21): también el catálogo de ejercicios, y los campos de tiempo
(tiempo, distancia, control, gana, cualidad). Un campo nuevo entra en la huella
solo cuando no tiene su valor de siempre, así que una fila de antes da la misma
huella que en la 008. Sirve también con la base sin migrar: lo que aún no
existe en la tabla se toma con su valor de siempre ("lo viejo es reps").
"""

import hashlib
import json

from django.core.management.base import BaseCommand
from django.db import connection

from rutinas.models import Ejercicio, Rutina, RutinaEjercicio
from sesiones.models import Serie, Sesion, SesionEjercicio

TABLAS = {
    "sesiones": (Sesion, ["usuario_id", "rutina_id", "nombre", "inicio", "fin", "nota"]),
    "ejercicios_de_sesion": (SesionEjercicio, ["sesion_id", "nombre", "clave", "grupo", "orden", "nota"]),
    "series": (Serie, ["ejercicio_id", "numero", "peso", "reps", "confirmada"]),
    "rutinas": (Rutina, ["usuario_id", "nombre", "dias"]),
    "ejercicios_de_rutina": (RutinaEjercicio, ["rutina_id", "ejercicio_id", "orden", "series", "reps", "peso"]),
    "ejercicios": (Ejercicio, ["usuario_id", "nombre", "clave", "grupo_id"]),
}

# Spec 011: campo nuevo → su valor de siempre.
NUEVOS = {
    "ejercicios_de_sesion": {"control": "reps", "gana": ""},
    "series": {"tiempo": None, "distancia": None},
    "ejercicios_de_rutina": {"tiempo": None, "distancia": None},
    "ejercicios": {"control": "reps", "gana": "", "cualidad": ""},
}


def _columnas(Modelo) -> set[str]:
    with connection.cursor() as cursor:
        return {c.name for c in connection.introspection.get_table_description(cursor, Modelo._meta.db_table)}


def huella() -> dict:
    resultado = {}
    for tabla, (Modelo, campos) in TABLAS.items():
        columnas = _columnas(Modelo)
        nuevos = {campo: siempre for campo, siempre in NUEVOS.get(tabla, {}).items() if campo in columnas}
        filas = {}
        for fila in Modelo.objects.values("pk", *campos, *nuevos):
            valores = [str(fila[campo]) for campo in campos]
            valores += [f"{campo}={fila[campo]}" for campo, siempre in nuevos.items() if fila[campo] != siempre]
            contenido = json.dumps(valores, ensure_ascii=False)
            filas[str(fila["pk"])] = hashlib.sha256(contenido.encode()).hexdigest()[:16]
        resultado[tabla] = filas
    return resultado


def comparar(antes: dict, despues: dict) -> dict:
    informe = {}
    for tabla in TABLAS:
        viejas, nuevas = antes.get(tabla, {}), despues.get(tabla, {})
        informe[tabla] = {
            "antes": len(viejas),
            "despues": len(nuevas),
            "agregadas": sorted(set(nuevas) - set(viejas)),
            "quitadas": sorted(set(viejas) - set(nuevas)),
            "cambiadas": sorted(pk for pk in set(viejas) & set(nuevas) if viejas[pk] != nuevas[pk]),
        }
    return informe


class Command(BaseCommand):
    help = "Huella de sesiones, series, rutinas y catálogo, o la comparación con una anterior."

    def add_arguments(self, parser):
        parser.add_argument("--comparar", help="Archivo JSON con una huella anterior")

    def handle(self, *args, comparar_con=None, **opciones):
        actual = huella()
        if opciones.get("comparar"):
            with open(opciones["comparar"], encoding="utf-8") as archivo:
                antes = json.load(archivo)
            self.stdout.write(json.dumps(comparar(antes, actual), indent=2, ensure_ascii=False))
        else:
            self.stdout.write(json.dumps(actual, indent=2))
