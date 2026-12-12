"""Migración 3 de la spec 011: Plancha por tiempo, Sprint y Remo ergómetro (T-011-20).

La lógica vive en `rutinas/migracion_011.py`; sus pruebas, en
`tests/migraciones/test_migracion_011_catalogo.py`. Se puede deshacer.
"""

from django.db import migrations

from rutinas.migracion_011 import aplicar, deshacer


class Migration(migrations.Migration):
    dependencies = [
        ("rutinas", "0004_restricciones_por_tiempo"),
        ("sesiones", "0004_restricciones_por_tiempo"),
    ]

    operations = [migrations.RunPython(aplicar, deshacer)]
