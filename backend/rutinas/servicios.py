"""Operaciones sobre el catálogo y las rutinas (spec 002, plan 002 sección 4.4).

Todas reciben la cuenta que hace la petición y solo tocan datos suyos: lo
ajeno se trata como si no existiera (RNF-ACC-06).
"""

import uuid

from django.db import transaction
from django.utils import timezone

from reglas import ejercicios as reglas_de_ejercicios
from reglas import rutinas as reglas_de_rutinas
from reglas.rutina_en_texto import leer_rutina
from reglas import series as reglas_de_series
from reglas import sesion_a_rutina as reglas_de_sesion_a_rutina
from reglas.progreso import SerieHecha
from reglas.errores import ErrorDeValidacion
from sesiones.models import Serie
from sesiones.servicios import Conflicto, NoEncontrado

from . import catalogo_inicial
from .models import Ejercicio, GrupoMuscular, Rutina, RutinaEjercicio

MENSAJE_FUERA_DEL_CATALOGO = "Ese ejercicio no está en tu catálogo."


# --- Catálogo ---------------------------------------------------------------


def catalogo(usuario) -> tuple[list[GrupoMuscular], list[Ejercicio]]:
    return list(GrupoMuscular.objects.filter(usuario=usuario)), list(Ejercicio.objects.filter(usuario=usuario))


@transaction.atomic
def guardar_grupo(usuario, id, nombre) -> GrupoMuscular:
    """Crea o renombra un grupo muscular (RF-002-19)."""
    grupo = _propio_o_nuevo(GrupoMuscular, usuario, id)
    try:
        nombre = reglas_de_ejercicios.validar_grupo_muscular(nombre)
    except ErrorDeValidacion as error:
        raise ErrorDeValidacion("nombre", error.mensaje) from None
    _exigir_nombre_libre(GrupoMuscular, usuario, nombre, grupo, "Ya tienes un grupo con ese nombre.")

    grupo.nombre = nombre
    grupo.save()
    return grupo


def eliminar_grupo(usuario, id) -> None:
    grupo = _propio(GrupoMuscular, usuario, id)
    if grupo.ejercicios.exists():
        raise Conflicto("Mueve o elimina primero los ejercicios de este grupo.")
    grupo.delete()


@transaction.atomic
def guardar_ejercicio(usuario, id, nombre, id_grupo, control=None, gana=None, cualidad=None) -> Ejercicio:
    """Crea, renombra o cambia de grupo un ejercicio del catálogo (RF-002-09, 15).

    Spec 011: también cómo se mide y qué gana (RF-011-01, 02). Eso solo cambia
    mientras el ejercicio no tenga series ni esté en una rutina (RN-011-03).
    """
    ejercicio = _propio_o_nuevo(Ejercicio, usuario, id)
    actual = (ejercicio.control, ejercicio.gana)
    control, gana = reglas_de_ejercicios.validar_control(control, gana, actual)
    if (control, gana) != actual:
        _exigir_tipo_libre(ejercicio)
    # RN-011-14: la cualidad es solo etiqueta: cambia siempre.
    cualidad = reglas_de_ejercicios.validar_cualidad(cualidad, ejercicio.cualidad)
    nombre = reglas_de_ejercicios.validar_nombre_de_ejercicio(nombre)
    grupo = GrupoMuscular.objects.filter(usuario=usuario, pk=_uuid(id_grupo)).first() if _uuid(id_grupo) else None
    if grupo is None:
        raise ErrorDeValidacion("grupo", "Elige el grupo muscular.")
    _exigir_nombre_libre(Ejercicio, usuario, nombre, ejercicio, "Ya tienes un ejercicio con ese nombre.")

    ejercicio.nombre = nombre
    ejercicio.grupo = grupo
    ejercicio.control, ejercicio.gana = control, gana
    ejercicio.cualidad = cualidad
    ejercicio.save()
    return ejercicio


def _exigir_tipo_libre(ejercicio: Ejercicio) -> None:
    """RN-011-03: con series o en una rutina, cambiar el tipo dejaría lo guardado sin sentido (plan 011, 5)."""
    if Serie.objects.filter(ejercicio__ejercicio=ejercicio).exists():
        raise ErrorDeValidacion("control", "Ya tiene series registradas: crea otro ejercicio.")
    if RutinaEjercicio.objects.filter(ejercicio=ejercicio).exists():
        raise ErrorDeValidacion("control", "Ya está en una rutina: crea otro ejercicio.")


def uso_de_ejercicio(usuario, id) -> list[tuple[Rutina, bool]]:
    """RF-002-17 y 18: en qué rutinas está, y si alguna quedaría vacía sin él."""
    ejercicio = _propio(Ejercicio, usuario, id)
    rutinas = Rutina.objects.filter(ejercicios__ejercicio=ejercicio).order_by("nombre")
    return [(rutina, rutina.ejercicios.count() == 1) for rutina in rutinas]


@transaction.atomic
def eliminar_ejercicio(usuario, id) -> list[Rutina]:
    """RF-002-16 y 18: lo quita del catálogo y de las rutinas; las que quedan vacías se eliminan.

    La pantalla ya pidió confirmación mostrando `uso_de_ejercicio`. Las sesiones
    que lo usaron conservan su copia del nombre y el grupo.
    """
    rutinas_vacias = [rutina for rutina, quedaria_vacia in uso_de_ejercicio(usuario, id) if quedaria_vacia]
    eliminadas = [Rutina(id=rutina.pk, nombre=rutina.nombre) for rutina in rutinas_vacias]
    for rutina in rutinas_vacias:
        rutina.delete()
    _propio(Ejercicio, usuario, id).delete()
    return eliminadas


# --- Rutinas ----------------------------------------------------------------


def listar_rutinas(usuario) -> list[Rutina]:
    return list(Rutina.objects.filter(usuario=usuario).prefetch_related("ejercicios__ejercicio__grupo"))


@transaction.atomic
def guardar_rutina(usuario, id, nombre, dias, ejercicios) -> Rutina:
    """Crea o reemplaza una rutina completa: todo o nada (RF-002-01, 03, 04, 05, 20)."""
    rutina = _propio_o_nuevo(Rutina, usuario, id)
    nombre = reglas_de_rutinas.validar_nombre_de_rutina(nombre)
    dias = reglas_de_rutinas.validar_dias(dias)
    previstos = _validar_previstos(usuario, ejercicios)
    _exigir_nombre_libre(Rutina, usuario, nombre, rutina, "Ya tienes una rutina con ese nombre.")

    rutina.nombre = nombre
    rutina.dias = reglas_de_rutinas.dias_a_bits(dias)
    rutina.save()
    rutina.ejercicios.all().delete()
    RutinaEjercicio.objects.bulk_create(
        RutinaEjercicio(rutina=rutina, orden=orden, **previsto) for orden, previsto in enumerate(previstos, start=1)
    )
    return rutina


def eliminar_rutina(usuario, id) -> None:
    """RF-002-06. Las sesiones de esta rutina se conservan (su enlace queda vacío)."""
    _propio(Rutina, usuario, id).delete()


@transaction.atomic
def duplicar_rutina(usuario, id, id_copia) -> Rutina:
    """RF-002-21: misma lista de ejercicios, sin días, con un nombre que no se repite."""
    original = _propio(Rutina, usuario, id)
    id_copia = _uuid(id_copia)
    if id_copia is None:
        raise ErrorDeValidacion("id_copia", "No pudimos entender la petición.")
    existente = Rutina.objects.filter(pk=id_copia).first()
    if existente is not None:
        # Repetir el mismo pedido devuelve la misma copia.
        if existente.usuario_id != usuario.pk:
            raise NoEncontrado()
        return existente

    nombres = Rutina.objects.filter(usuario=usuario).values_list("nombre", flat=True)
    copia = Rutina.objects.create(
        id=id_copia, usuario=usuario, nombre=reglas_de_rutinas.nombre_de_copia(original.nombre, list(nombres)), dias=0
    )
    RutinaEjercicio.objects.bulk_create(
        RutinaEjercicio(
            rutina=copia, ejercicio=previsto.ejercicio, orden=previsto.orden,
            series=previsto.series, reps=previsto.reps, tiempo=previsto.tiempo, distancia=previsto.distancia,
            peso=previsto.peso,
        )
        for previsto in original.ejercicios.all()
    )
    return copia


@transaction.atomic
def importar_rutina(usuario, id_rutina, texto, grupos, ganas=None) -> tuple[Rutina, list[Ejercicio]]:
    """Spec 010: crea los ejercicios nuevos y la rutina del texto, todo o nada (RF-010-04, 05).

    El servidor vuelve a leer el texto con la misma regla que la vista previa
    (RNF-010-03). Repetir el pedido con el mismo `id_rutina` devuelve la misma
    rutina, como `duplicar`, así un reintento sin señal no crea otra.
    """
    id_rutina = _uuid(id_rutina)
    if id_rutina is None:
        raise ErrorDeValidacion("id_rutina", "No pudimos entender la petición.")
    existente = Rutina.objects.filter(pk=id_rutina).first()
    if existente is not None:
        if existente.usuario_id != usuario.pk:
            raise NoEncontrado()
        return existente, []
    if not isinstance(texto, str):
        raise ErrorDeValidacion("texto", "Pega el texto de la rutina.")
    if grupos is None:
        grupos = {}
    if ganas is None:
        ganas = {}
    if not isinstance(grupos, dict) or not isinstance(ganas, dict):
        raise ErrorDeValidacion("grupos", "No pudimos entender la petición.")

    leida = leer_rutina(texto)
    for error in leida.errores:
        raise ErrorDeValidacion("texto", error.mensaje, linea=error.numero)
    for fila in leida.filas:
        if fila.error:
            raise ErrorDeValidacion("texto", fila.error, linea=fila.numero)

    del_catalogo = {ejercicio.clave: ejercicio for ejercicio in Ejercicio.objects.filter(usuario=usuario)}
    nuevos = []
    previstos = []
    for fila in leida.filas:
        ejercicio = del_catalogo.get(fila.clave)
        if ejercicio is None:
            ejercicio = _ejercicio_nuevo(usuario, fila, grupos.get(fila.clave), ganas.get(fila.clave))
            del_catalogo[fila.clave] = ejercicio
            nuevos.append(ejercicio)
        _exigir_el_mismo_tipo(ejercicio, fila)
        previsto = {"ejercicio": str(ejercicio.pk), "series": fila.series, "peso": str(fila.peso)}
        if fila.tiempo is None:
            previsto["reps"] = fila.reps
        else:
            previsto |= {"tiempo": reglas_de_series.segundos(fila.tiempo), "distancia": fila.distancia}
        previstos.append(previsto)

    rutina = guardar_rutina(usuario, id_rutina, leida.nombre, leida.dias, previstos)
    return rutina, nuevos


def _ejercicio_nuevo(usuario, fila, id_grupo, gana=None) -> Ejercicio:
    """RF-010-04: el grupo lo elige el usuario en la vista previa, entre los suyos.

    Spec 011 (RN-011-13): si la línea trae tiempo, se crea por tiempo con el
    "Gana" elegido en la vista previa.
    """
    if id_grupo in (None, ""):
        raise ErrorDeValidacion("grupos", f"Elige el grupo muscular de {fila.nombre}.", linea=fila.numero)
    if not GrupoMuscular.objects.filter(usuario=usuario, pk=_uuid(id_grupo)).exists():
        raise ErrorDeValidacion("grupos", "Ese grupo no existe.", linea=fila.numero)
    if fila.tiempo is None:
        return guardar_ejercicio(usuario, uuid.uuid4(), fila.nombre, id_grupo)
    try:
        control, gana = reglas_de_ejercicios.validar_control(reglas_de_ejercicios.CONTROL_TIEMPO, gana)
    except ErrorDeValidacion as error:
        raise ErrorDeValidacion("ganas", error.mensaje, linea=fila.numero) from None
    return guardar_ejercicio(usuario, uuid.uuid4(), fila.nombre, id_grupo, control, gana)


def _exigir_el_mismo_tipo(ejercicio, fila) -> None:
    """RN-011-13: un ejercicio por reps que llega con tiempo, o al revés, es error de su línea."""
    del_catalogo_por_tiempo = ejercicio.control == reglas_de_ejercicios.CONTROL_TIEMPO
    if (fila.tiempo is not None) != del_catalogo_por_tiempo:
        tipo = "tiempo" if del_catalogo_por_tiempo else "reps"
        raise ErrorDeValidacion("texto", f"{ejercicio.nombre} se mide en {tipo}.", linea=fila.numero)


def _validar_previstos(usuario, ejercicios) -> list[dict]:
    if not isinstance(ejercicios, list):
        raise ErrorDeValidacion("ejercicios", "La lista de ejercicios no es válida.")
    if not ejercicios:
        reglas_de_rutinas.validar_ejercicios_de_rutina([])

    del_catalogo = {ejercicio.pk: ejercicio for ejercicio in Ejercicio.objects.filter(usuario=usuario)}
    previstos = []
    for dato in ejercicios:
        if not isinstance(dato, dict) or _uuid(dato.get("ejercicio")) not in del_catalogo:
            raise ErrorDeValidacion("ejercicios", MENSAJE_FUERA_DEL_CATALOGO)
        ejercicio = del_catalogo[_uuid(dato["ejercicio"])]
        previstos.append(
            {
                "ejercicio": ejercicio,
                "series": reglas_de_rutinas.validar_series_previstas(dato.get("series")),
                **reglas_de_series.validar_medida(
                    ejercicio.control, dato.get("reps"), dato.get("tiempo"), dato.get("distancia")
                ),
                "peso": reglas_de_series.validar_peso(dato.get("peso")),
            }
        )
    reglas_de_rutinas.validar_ejercicios_de_rutina([previsto["ejercicio"].clave for previsto in previstos])
    return previstos


# --- Ayudantes --------------------------------------------------------------


def _uuid(valor) -> uuid.UUID | None:
    if isinstance(valor, uuid.UUID):
        return valor
    if not isinstance(valor, str):
        return None
    try:
        return uuid.UUID(valor)
    except ValueError:
        return None


def _propio(Modelo, usuario, id):
    objeto = Modelo.objects.filter(pk=_uuid(id), usuario=usuario).first() if _uuid(id) else None
    if objeto is None:
        raise NoEncontrado()
    return objeto


def _propio_o_nuevo(Modelo, usuario, id):
    """El objeto de la persona con ese id, o uno nuevo sin guardar. Si es de otra persona, no existe."""
    objeto = Modelo.objects.filter(pk=id).first()
    if objeto is None:
        return Modelo(id=id, usuario=usuario)
    if objeto.usuario_id != usuario.pk:
        raise NoEncontrado()
    return objeto


def _exigir_nombre_libre(Modelo, usuario, nombre, propio, mensaje) -> None:
    clave = reglas_de_ejercicios.clave_de_ejercicio(nombre)
    if Modelo.objects.filter(usuario=usuario, clave=clave).exclude(pk=propio.pk).exists():
        raise ErrorDeValidacion("nombre", mensaje)


# --- Sesión → rutina (spec 008 · plan 008, sección 4.5) -----------------------


@transaction.atomic
def sesion_a_rutina(usuario, id_sesion, datos: dict) -> tuple[list, Rutina | None]:
    """RF-008-06, 07: arma una rutina con una sesión terminada, nueva o actualizando otra.

    Con `confirmar` falso solo calcula la lista de cambios (vista previa) y no guarda.
    Al confirmar, guarda con `guardar_rutina`: la misma validación y la misma
    transacción que el editor. Devuelve (cambios con sus previstos, rutina o None).
    """
    from sesiones.models import Sesion
    from sesiones.servicios import poner_al_dia

    # Una sesión olvidada de más de 2 horas cuenta como terminada (RN-006-11).
    poner_al_dia(usuario, timezone.now())
    sesion = Sesion.objects.filter(pk=_uuid(id_sesion), usuario=usuario).first() if _uuid(id_sesion) else None
    if sesion is None:
        raise NoEncontrado()
    if sesion.fin is None:
        raise Conflicto("Termina la sesión antes de guardarla como rutina.")

    modo = datos.get("modo")
    confirmar = datos.get("confirmar", False)
    if not isinstance(confirmar, bool):
        raise ErrorDeValidacion("confirmar", "No pudimos entender la petición.")
    de_la_sesion = reglas_de_sesion_a_rutina.ejercicios_de_sesion(_ejercicios_de(sesion))

    if modo == "nueva":
        previstos = reglas_de_sesion_a_rutina.rutina_nueva(de_la_sesion)
        cambios = [
            reglas_de_sesion_a_rutina.Cambio("agrega", p.nombre, None, reglas_de_sesion_a_rutina.valores(p))
            for p in previstos
        ]
        destino = None
    elif modo == "actualizar":
        destino = _propio(Rutina, usuario, datos.get("rutina"))
        previstos, cambios = reglas_de_sesion_a_rutina.actualizar_rutina(_previstos_de(destino), de_la_sesion)
    else:
        raise ErrorDeValidacion("modo", "Elige si es una rutina nueva o si actualizas una.")

    con_series = list(zip(cambios, previstos))
    if not confirmar:
        return con_series, None

    ejercicios = [
        {
            "ejercicio": str(catalogo_inicial.asegurar_ejercicio(usuario, p.nombre, p.grupo, GrupoMuscular, Ejercicio).pk),
            "series": p.series,
            "reps": p.reps,
            # Spec 011: guardar_rutina recibe segundos, como la API.
            "tiempo": reglas_de_series.segundos(p.tiempo),
            "distancia": p.distancia,
            "peso": p.peso,
        }
        for p in previstos
    ]
    if destino is None:
        rutina = guardar_rutina(usuario, _uuid(datos.get("id_rutina")), datos.get("nombre"), datos.get("dias"), ejercicios)
    else:
        dias = reglas_de_rutinas.bits_a_dias(destino.dias)
        rutina = guardar_rutina(usuario, destino.pk, destino.nombre, dias, ejercicios)
    return con_series, rutina


def _ejercicios_de(sesion) -> list[dict]:
    """Los ejercicios de la sesión, en orden, con sus series confirmadas (RN-006-09).

    Si el ejercicio sigue en el catálogo, manda su nombre y su grupo de hoy.
    """
    ejercicios = []
    for ejercicio in sesion.ejercicios.select_related("ejercicio__grupo").order_by("orden"):
        del_catalogo = ejercicio.ejercicio
        series = [
            SerieHecha(serie.peso, serie.reps, serie.numero, serie.tiempo, serie.distancia)
            for serie in ejercicio.series.filter(confirmada=True).order_by("numero")
        ]
        ejercicios.append(
            {
                "clave": del_catalogo.clave if del_catalogo else ejercicio.clave,
                "nombre": del_catalogo.nombre if del_catalogo else ejercicio.nombre,
                "grupo": del_catalogo.grupo.nombre if del_catalogo else ejercicio.grupo,
                # Spec 011: la copia de la sesión, la misma con que se guardaron sus series.
                "gana": ejercicio.gana,
                "series": series,
            }
        )
    return ejercicios


def _previstos_de(rutina) -> list:
    return [
        reglas_de_sesion_a_rutina.Previsto(
            clave=p.ejercicio.clave,
            nombre=p.ejercicio.nombre,
            grupo=p.ejercicio.grupo.nombre,
            series=p.series,
            peso=p.peso,
            reps=p.reps,
            tiempo=p.tiempo,
            distancia=p.distancia,
            gana=p.ejercicio.gana,
        )
        for p in rutina.ejercicios.select_related("ejercicio__grupo").order_by("orden")
    ]
