"""Ayuda para las pruebas de la spec 011.

Desde la migración 3 (RN-011-15), una cuenta nueva ya trae Plancha, Sprint y
Remo ergómetro por tiempo. Las pruebas que "crean" uno de esos usan el que
ya está (mientras no tenga series ni rutinas, su tipo se puede cambiar).
"""

import uuid

from reglas.ejercicios import clave_de_ejercicio
from rutinas.models import Ejercicio


def id_para(cuenta, nombre: str) -> str:
    existente = Ejercicio.objects.filter(usuario=cuenta, clave=clave_de_ejercicio(nombre)).first()
    return str(existente.pk) if existente else str(uuid.uuid4())
