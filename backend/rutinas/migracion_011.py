"""Migración 3 de la spec 011: el catálogo de base por tiempo (T-011-20).

RN-011-15 y RNF-011-01: a cada cuenta que ya existe se le agregan Sprint y
Remo ergómetro si le faltan, y su Plancha pasa a tiempo solo si no tiene
series ni está en una rutina (hasta hoy, los segundos de la plancha se
anotaban como reps: esas series no se tocan). Nada más cambia.

Deshacer quita lo que esta migración puso tal como lo puso: Sprint y Remo
ergómetro por tiempo, sin series ni rutinas, y la Plancha por tiempo sin
series ni rutinas vuelve a reps. Los grupos que haya creado se quedan.
"""

from . import catalogo_inicial

NUEVOS = [(nombre, grupo) for grupo, nombres in catalogo_inicial.NUEVOS_POR_TIEMPO.items() for nombre in nombres]


def _libre(apps, ejercicio) -> bool:
    """Sin series, sin sesiones y fuera de las rutinas."""
    SesionEjercicio = apps.get_model("sesiones", "SesionEjercicio")
    RutinaEjercicio = apps.get_model("rutinas", "RutinaEjercicio")
    return (
        not SesionEjercicio.objects.filter(ejercicio=ejercicio).exists()
        and not RutinaEjercicio.objects.filter(ejercicio=ejercicio).exists()
    )


def aplicar(apps, schema_editor):
    Usuario = apps.get_model("cuentas", "Usuario")
    GrupoMuscular = apps.get_model("rutinas", "GrupoMuscular")
    Ejercicio = apps.get_model("rutinas", "Ejercicio")
    gana, cualidad = catalogo_inicial.POR_TIEMPO["Plancha"]
    for usuario in Usuario.objects.all():
        for nombre, grupo in NUEVOS:
            catalogo_inicial.asegurar_ejercicio(usuario, nombre, grupo, GrupoMuscular, Ejercicio, de_base=True)
        plancha = Ejercicio.objects.filter(usuario=usuario, clave="plancha", control="reps").first()
        if plancha is not None and _libre(apps, plancha):
            plancha.control, plancha.gana, plancha.cualidad = "tiempo", gana, cualidad
            plancha.save()


def deshacer(apps, schema_editor):
    Ejercicio = apps.get_model("rutinas", "Ejercicio")
    for nombre, _ in NUEVOS:
        gana, cualidad = catalogo_inicial.POR_TIEMPO[nombre]
        clave = catalogo_inicial.clave_de_ejercicio(nombre)
        for ejercicio in Ejercicio.objects.filter(clave=clave, control="tiempo", gana=gana, cualidad=cualidad):
            if _libre(apps, ejercicio):
                ejercicio.delete()
    gana, cualidad = catalogo_inicial.POR_TIEMPO["Plancha"]
    for plancha in Ejercicio.objects.filter(clave="plancha", control="tiempo", gana=gana, cualidad=cualidad):
        if _libre(apps, plancha):
            plancha.control, plancha.gana, plancha.cualidad = "reps", "", ""
            plancha.save()
