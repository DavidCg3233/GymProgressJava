"""Catálogo predefinido (RF-002-14) y alta de ejercicios en el catálogo (RF-002-09).

Las funciones reciben las clases de los modelos como parámetro: así las usa
igual el código de la app y la migración de datos, que trabaja con versiones
"históricas" de los modelos (sin sus métodos `save`). Por eso aquí la clave
se calcula siempre a mano.
"""

import uuid

from reglas.ejercicios import clave_de_ejercicio

# Spec 002, sección 5. Aprobado por David el 2026-11-10.
# La plancha se registra con peso 0 y los segundos en el campo de repeticiones.
CATALOGO: dict[str, list[str]] = {
    "Pecho": [
        "Press de banca",
        "Press inclinado",
        "Press declinado",
        "Press con mancuernas",
        "Aperturas con mancuernas",
        "Cruce de poleas",
        "Fondos",
    ],
    "Espalda": ["Dominadas", "Jalón al pecho", "Remo con barra", "Remo con mancuerna", "Remo en polea baja", "Peso muerto"],
    "Hombro": ["Press militar", "Press Arnold", "Elevaciones laterales", "Elevaciones frontales", "Pájaros", "Face pull"],
    "Bíceps": ["Curl con barra", "Curl con mancuernas", "Curl martillo", "Curl predicador"],
    "Tríceps": ["Extensión en polea", "Press francés", "Fondos en banco", "Patada de tríceps"],
    "Pierna": [
        "Sentadilla",
        "Prensa",
        "Zancadas",
        "Extensión de cuádriceps",
        "Curl femoral",
        "Peso muerto rumano",
        "Hip thrust",
    ],
    "Pantorrilla": ["Elevación de talones de pie", "Elevación de talones sentado"],
    "Abdomen": ["Crunch", "Plancha", "Elevación de piernas", "Rueda abdominal"],
}

# Spec 011 (RN-011-15, decisión 10): lo que llega con los ejercicios por tiempo.
# Va aparte porque la migración de la 002 usa CATALOGO con modelos que aún no
# saben de tiempo; esos dos se agregan en la migración 0005.
NUEVOS_POR_TIEMPO: dict[str, list[str]] = {"Pierna": ["Sprint"], "Espalda": ["Remo ergómetro"]}
# (gana, cualidad) de los ejercicios de base que se miden por tiempo.
POR_TIEMPO: dict[str, tuple[str, str]] = {
    "Plancha": ("mas", "resistencia"),
    "Sprint": ("menos", "velocidad"),
    "Remo ergómetro": ("menos", "resistencia"),
}


def sabe_de_tiempo(Ejercicio) -> bool:
    """Los modelos de antes de la 011 (en las migraciones viejas) no tienen `control`."""
    return any(campo.name == "control" for campo in Ejercicio._meta.get_fields())


def cargar(usuario, GrupoMuscular, Ejercicio) -> None:
    """Agrega al catálogo de la persona lo predefinido que le falte. No pisa nada."""
    catalogo = {grupo: list(nombres) for grupo, nombres in CATALOGO.items()}
    if sabe_de_tiempo(Ejercicio):
        for grupo, nombres in NUEVOS_POR_TIEMPO.items():
            catalogo[grupo] += nombres
    for nombre_de_grupo, ejercicios in catalogo.items():
        for nombre in ejercicios:
            asegurar_ejercicio(usuario, nombre, nombre_de_grupo, GrupoMuscular, Ejercicio, de_base=True)


def asegurar_ejercicio(usuario, nombre: str, nombre_de_grupo: str, GrupoMuscular, Ejercicio, de_base: bool = False):
    """Devuelve el ejercicio de la persona con ese nombre; si no existe, lo crea con ese grupo.

    Si ya existía, se devuelve tal cual: no se le cambia el nombre ni el grupo.
    `de_base`: es del catálogo de base, así que Plancha, Sprint y Remo ergómetro
    nacen por tiempo (RN-011-15). Fuera de eso, todo nace por reps.
    """
    clave = clave_de_ejercicio(nombre)
    existente = Ejercicio.objects.filter(usuario=usuario, clave=clave).first()
    if existente is not None:
        return existente

    clave_de_grupo = clave_de_ejercicio(nombre_de_grupo)
    grupo = GrupoMuscular.objects.filter(usuario=usuario, clave=clave_de_grupo).first()
    if grupo is None:
        grupo = GrupoMuscular.objects.create(
            id=uuid.uuid4(), usuario=usuario, nombre=nombre_de_grupo.strip(), clave=clave_de_grupo
        )
    extra = {}
    if de_base and nombre in POR_TIEMPO and sabe_de_tiempo(Ejercicio):
        gana, cualidad = POR_TIEMPO[nombre]
        extra = {"control": "tiempo", "gana": gana, "cualidad": cualidad}
    return Ejercicio.objects.create(
        id=uuid.uuid4(), usuario=usuario, nombre=nombre.strip(), clave=clave, grupo=grupo, **extra
    )
