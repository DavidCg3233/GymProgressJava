"""Progreso: solo lee sesiones y catálogo; las cuentas están en `reglas.progreso` (plan 004)."""

from collections import defaultdict
from dataclasses import dataclass
from datetime import date

from django.db.models import Exists, F, OuterRef
from django.db.models.functions import Coalesce
from django.utils import timezone

from cuerpo import servicios as cuerpo
from reglas import progreso as reglas
from reglas import series as reglas_de_series
from reglas import tablero as reglas_del_tablero
from reglas.ejercicios import clave_de_ejercicio
from reglas.progreso import SerieHecha, validar_meta
from rutinas.models import GrupoMuscular
from sesiones.models import Serie, Sesion
from sesiones.servicios import NoEncontrado


def fijar_meta(usuario, valor) -> int | None:
    """RF-004-11: fija, cambia o quita (con None) la meta semanal."""
    usuario.meta_semanal = validar_meta(valor)
    usuario.save(update_fields=["meta_semanal"])
    return usuario.meta_semanal


# --- Qué cuenta (plan 004, 4.1 y 4.2) ---------------------------------------


@dataclass(frozen=True)
class Fila:
    """Una serie que cuenta, con lo necesario para agruparla."""

    clave: str  # identidad del ejercicio: la del catálogo hoy o, si ya no está, la copiada
    nombre: str
    grupo: str
    sesion: object
    fecha: date  # día local en que empezó la sesión (RN-004-02)
    serie: SerieHecha
    gana: str = ""  # spec 011: vacío por reps; "mas" o "menos" por tiempo


def _filas(usuario) -> list[Fila]:
    """RN-004-01: series confirmadas de sesiones terminadas, de la más antigua a la más nueva.

    Quien llama debe haber puesto al día las sesiones (cierre a las 2 horas).
    """
    consulta = (
        Serie.objects.filter(confirmada=True, ejercicio__sesion__usuario=usuario, ejercicio__sesion__fin__isnull=False)
        # RN-004-10: si el ejercicio sigue en el catálogo manda lo de hoy; si no, lo que se copió.
        .annotate(
            identidad=Coalesce("ejercicio__ejercicio__clave", "ejercicio__clave"),
            nombre_actual=Coalesce("ejercicio__ejercicio__nombre", "ejercicio__nombre"),
            grupo_actual=Coalesce("ejercicio__ejercicio__grupo__nombre", "ejercicio__grupo"),
            gana_actual=Coalesce("ejercicio__ejercicio__gana", "ejercicio__gana"),
            id_sesion=F("ejercicio__sesion_id"),
            inicio=F("ejercicio__sesion__inicio"),
            orden=F("ejercicio__orden"),
        )
        .order_by("inicio", "orden", "numero")
        .values(
            "peso", "reps", "tiempo", "distancia", "numero", "identidad", "nombre_actual", "grupo_actual",
            "gana_actual", "id_sesion", "inicio", "orden",
        )
    )
    return [
        Fila(
            clave=fila["identidad"],
            nombre=fila["nombre_actual"],
            grupo=fila["grupo_actual"],
            sesion=fila["id_sesion"],
            fecha=timezone.localtime(fila["inicio"]).date(),
            serie=SerieHecha(
                fila["peso"], fila["reps"], (fila["inicio"], fila["orden"], fila["numero"]), fila["tiempo"], fila["distancia"]
            ),
            gana=fila["gana_actual"],
        )
        for fila in consulta
    ]


def _por_ejercicio(filas: list[Fila]) -> dict[str, list[Fila]]:
    grupos = defaultdict(list)
    for fila in filas:
        grupos[fila.clave].append(fila)
    return grupos


# --- GET /api/progreso/ -----------------------------------------------------


def resumen(usuario, ahora) -> dict:
    filas = _filas(usuario)
    if not filas:
        # RF-004-12: sin sesiones no hay gráficas ni ceros.
        return {"vacio": True, "meta": usuario.meta_semanal, "semanas": [], "grupos": [], "records": []}

    hoy = timezone.localtime(ahora).date()
    return {
        "vacio": False,
        "meta": usuario.meta_semanal,
        "semanas": _semanas(filas, hoy, usuario.meta_semanal),
        "grupos": _grupos(usuario, filas, hoy),
        "records": _records(filas),
    }


def _semanas(filas: list[Fila], hoy: date, meta: int | None) -> list[dict]:
    """RF-004-05 y 11. Solo suman sesiones con series confirmadas (plan 004, regla nueva 3)."""
    dia_de_cada_sesion = {fila.sesion: fila.fecha for fila in filas}
    return [
        {"inicio": inicio.isoformat(), "sesiones": cantidad, "cumple": reglas.cumple(cantidad, meta)}
        for inicio, cantidad in reglas.sesiones_por_semana(dia_de_cada_sesion.values(), hoy)
    ]


def _grupos(usuario, filas: list[Fila], hoy: date) -> list[dict]:
    """RF-004-06: series de esta semana por grupo, con todos los grupos del catálogo."""
    # Se agrupa por clave para que "pecho" copiado y "Pecho" del catálogo sean uno.
    nombres = {grupo.clave: grupo.nombre for grupo in GrupoMuscular.objects.filter(usuario=usuario)}
    conteos = dict.fromkeys(nombres, 0)
    lunes = reglas.inicio_de_semana(hoy)
    for fila in filas:
        if fila.fecha >= lunes:
            clave = clave_de_ejercicio(fila.grupo)
            nombres.setdefault(clave, fila.grupo)
            conteos[clave] = conteos.get(clave, 0) + 1
    ordenados = reglas.ordenar_grupos({nombres[clave]: cantidad for clave, cantidad in conteos.items()})
    return [{"nombre": nombre, "series": cantidad} for nombre, cantidad in ordenados]


def _records(filas: list[Fila]) -> list[dict]:
    """RF-004-04: un récord por ejercicio, ordenados por nombre.

    Spec 011: por tiempo trae `tiempo` (segundos) y `distancia`; si gana menos
    tiempo, uno por distancia, de la más corta a la más larga (RN-011-09).
    """
    records = []
    for clave, suyas in _por_ejercicio(filas).items():
        series = [fila.serie for fila in suyas]
        gana = suyas[-1].gana or None
        mejores = reglas.records_de(series, gana)
        if gana != "menos":
            mejores = {"": mejores}
        for mejor in sorted(mejores.values(), key=lambda serie: serie.distancia or 0):
            fecha = next(fila.fecha for fila in suyas if fila.serie is mejor)
            records.append(
                {
                    "clave": clave,
                    "nombre": suyas[-1].nombre,
                    "peso": float(mejor.peso),
                    "reps": mejor.reps,
                    "tiempo": reglas_de_series.segundos(mejor.tiempo),
                    "distancia": mejor.distancia,
                    "fecha": fecha.isoformat(),
                    "peso_corporal": reglas.es_de_peso_corporal(series),
                }
            )
    return sorted(records, key=lambda record: clave_de_ejercicio(record["nombre"]))


# --- GET /api/progreso/evolucion/ -------------------------------------------


def evolucion(usuario, clave) -> dict:
    """RF-004-09: un punto por sesión en la que se hizo el ejercicio, en orden de fecha."""
    suyas = _por_ejercicio(_filas(usuario)).get(clave) if isinstance(clave, str) else None
    if not suyas:
        raise NoEncontrado()
    gana = suyas[-1].gana or None
    if gana is not None:
        return _evolucion_por_tiempo(suyas, gana)

    peso_corporal = reglas.es_de_peso_corporal([fila.serie for fila in suyas])
    por_sesion: dict[object, list[Fila]] = defaultdict(list)
    for fila in suyas:
        por_sesion[fila.sesion].append(fila)

    puntos = []
    for filas_de_la_sesion in por_sesion.values():
        series = [fila.serie for fila in filas_de_la_sesion]
        pesada = reglas.mejor_serie(series)
        total = reglas.volumen(series, peso_corporal)
        puntos.append(
            {
                "fecha": filas_de_la_sesion[0].fecha.isoformat(),
                "pesada": float(pesada.peso),
                "reps_de_la_pesada": pesada.reps,
                # En peso corporal el volumen son repeticiones: se queda entero.
                "volumen": total if peso_corporal else float(total),
            }
        )
    return {"nombre": suyas[-1].nombre, "peso_corporal": peso_corporal, "puntos": puntos}


def _evolucion_por_tiempo(suyas: list[Fila], gana: str) -> dict:
    """RF-011-07 y RN-011-11: el mejor tiempo de cada sesión, en segundos.

    Si gana más tiempo, el mayor tiempo de la sesión. Si gana menos, una línea
    por distancia con el menor tiempo; primero la de más series (si empatan,
    la más corta), que es con la que abre la gráfica.
    """
    lineas: dict[int | None, dict[object, Fila]] = {}
    cuantas: dict[int | None, int] = defaultdict(int)
    for fila in suyas:
        if fila.serie.tiempo is None:
            continue  # series anotadas por reps antes de pasar a tiempo no se grafican
        distancia = fila.serie.distancia if gana == "menos" else None
        cuantas[distancia] += 1
        por_sesion = lineas.setdefault(distancia, {})
        actual = por_sesion.get(fila.sesion)
        mejor = actual is None or (
            fila.serie.tiempo < actual.serie.tiempo if gana == "menos" else fila.serie.tiempo > actual.serie.tiempo
        )
        if mejor:
            por_sesion[fila.sesion] = fila
    orden = sorted(lineas, key=lambda distancia: (-cuantas[distancia], distancia or 0))
    return {
        "nombre": suyas[-1].nombre,
        "peso_corporal": False,
        "control": "tiempo",
        "gana": gana,
        "lineas": [
            {
                "distancia": distancia,
                "puntos": [
                    {"fecha": fila.fecha.isoformat(), "tiempo": reglas_de_series.segundos(fila.serie.tiempo), "peso": float(fila.serie.peso)}
                    for fila in lineas[distancia].values()
                ],
            }
            for distancia in orden
        ],
    }


# --- Inicio sin señal: recientes y rutinas hechas hoy (plan 004, 4.5) -------

SESIONES_RECIENTES = 3  # RF-004-07


def _terminadas_con_series(usuario):
    return Sesion.objects.filter(usuario=usuario, fin__isnull=False).filter(
        Exists(Serie.objects.filter(ejercicio__sesion=OuterRef("pk"), confirmada=True))
    )


def recientes(usuario) -> list[dict]:
    """RF-004-07: las 3 sesiones terminadas más recientes, con algo registrado."""
    return [
        {
            "id": str(sesion.pk),
            "nombre": sesion.nombre,
            "inicio": timezone.localtime(sesion.inicio).isoformat(),
            "rutina": str(sesion.rutina_id) if sesion.rutina_id else None,
        }
        for sesion in _terminadas_con_series(usuario).order_by("-inicio")[:SESIONES_RECIENTES]
    ]


def hechas_hoy(usuario, ahora) -> dict:
    """RF-004-10: rutinas con una sesión terminada que empezó hoy, en hora de Colombia."""
    hoy = timezone.localtime(ahora).date()
    ids = (
        _terminadas_con_series(usuario)
        .filter(inicio__date=hoy, rutina__isnull=False)
        .order_by("inicio")
        .values_list("rutina_id", flat=True)
    )
    return {"fecha": hoy.isoformat(), "rutinas": list(dict.fromkeys(str(id) for id in ids))}


# --- Récords para el celular (spec 008 · plan 008, sección 4.2) ---------------


def records_por_clave(usuario) -> dict[str, dict]:
    """RF-008-05: el récord de cada ejercicio (RN-008-01), por su clave.

    El celular lo guarda para precargar sesiones y mostrar la referencia de las
    rutinas sin señal (RNF-008-02). Quien llama ya puso al día las sesiones.

    Spec 011 (RF-011-06): por reps, {peso, reps} como siempre; por tiempo,
    {peso, tiempo (segundos), distancia}; si gana menos tiempo, uno por
    distancia con la distancia como clave ("" sin distancia), RN-011-09.
    """
    resultado = {}
    for clave, suyas in _por_ejercicio(_filas(usuario)).items():
        gana = suyas[-1].gana or None
        records = reglas.records_de([fila.serie for fila in suyas], gana)
        if gana == "menos":
            resultado[clave] = {distancia: _record_json(serie, gana) for distancia, serie in records.items()}
        elif records is not None:
            resultado[clave] = _record_json(records, gana)
    return resultado


def _record_json(serie: SerieHecha, gana: str | None) -> dict:
    if gana is None:
        return {"peso": float(serie.peso), "reps": serie.reps}
    return {"peso": float(serie.peso), "tiempo": reglas_de_series.segundos(serie.tiempo), "distancia": serie.distancia}


# --- GET /api/progreso/tablero/ (spec 009 · plan 009, 4.3) -------------------


def tablero(usuario, ahora, clave_de_fuerza=None) -> dict:
    """RF-009-02 a 13: todo el tablero del inicio en una respuesta.

    Quien llama ya puso al día las sesiones. `clave_de_fuerza` es lo que
    llegó en la dirección: solo se compara con los ejercicios de esta
    cuenta, y si no sirve se usa el de por defecto (regla nueva 2).
    """
    hoy = timezone.localtime(ahora).date()
    peso = _peso(usuario, hoy)
    filas = _filas(usuario)
    if not filas:
        # RF-009-13: sin sesiones, ni gráficas ni ceros; el peso no depende de entrenar.
        return {"vacio": True, "peso": peso}

    t = reglas_del_tablero
    dia_de_cada_sesion = {fila.sesion: fila.fecha for fila in filas}
    lunes = reglas.inicio_de_semana(hoy)
    volumenes = t.volumen_de_semanas(filas, hoy)
    recientes, ultimo = t.records_del_inicio(t.records_superados(filas), hoy)
    return {
        "vacio": False,
        "hoy": hoy.isoformat(),
        "racha": t.racha(dia_de_cada_sesion.values(), usuario.meta_semanal, hoy),
        "semana": {
            "sesiones": sum(1 for fecha in dia_de_cada_sesion.values() if lunes <= fecha <= hoy),
            "meta": usuario.meta_semanal,
            "volumen": volumenes[-1][1],
            "cambio_volumen": t.comparacion_a_esta_altura(filas, hoy),
            "series": t.series_de_la_semana(filas, hoy),
        },
        "constancia": {
            "desde": t.inicio_del_mapa(hoy).isoformat(),
            "dias_entrenados": [dia.isoformat() for dia in t.dias_entrenados(dia_de_cada_sesion.values(), hoy)],
        },
        "volumen_por_semana": [{"inicio": inicio.isoformat(), "volumen": kilos} for inicio, kilos in volumenes],
        "grupos": _grupos(usuario, filas, hoy),
        "records": {
            "recientes": [_record_superado(evento) for evento in recientes],
            "ultimo": _record_superado(ultimo) if ultimo else None,
        },
        "fuerza": _fuerza(filas, hoy, clave_de_fuerza),
        "peso": peso,
    }


def _record_superado(evento) -> dict:
    tipo, valor = evento.mejora
    return {
        "clave": evento.clave,
        "nombre": evento.nombre,
        "peso": float(evento.serie.peso),
        "reps": evento.serie.reps,
        "tiempo": reglas_de_series.segundos(evento.serie.tiempo),
        "distancia": evento.serie.distancia,
        "fecha": evento.fecha.isoformat(),
        "mejora": {"tipo": tipo, "valor": float(valor) if tipo == "kg" else valor},
    }


def _fuerza(filas: list[Fila], hoy: date, pedido) -> dict | None:
    """RF-009-09: null si ningún ejercicio se puede graficar (CA-009-09d)."""
    t = reglas_del_tablero
    clave = t.ejercicio_de_fuerza(filas, hoy, pedido if isinstance(pedido, str) else None)
    if clave is None:
        return None
    opciones = t.opciones_de_fuerza(filas, hoy)
    return {
        "clave": clave,
        "nombre": dict(opciones)[clave],
        "opciones": [{"clave": opcion, "nombre": nombre} for opcion, nombre in opciones],
        "puntos": [{"fecha": fecha.isoformat(), "valor": float(valor)} for fecha, valor in t.fuerza_estimada(filas, clave, hoy)],
    }


def _peso(usuario, hoy: date) -> dict | None:
    """RF-009-10 a 12: lo mismo que Peso corporal, sin el objetivo."""
    resumen = cuerpo.resumen(usuario, cuerpo.historial(usuario), hoy)
    if resumen is None:
        return None
    return {
        "actual": resumen["actual"],
        "cambio": resumen["cambio"],
        "estatura": bool(usuario.estatura_cm),
        "imc": resumen["imc"],
        "imc_anterior": resumen["imc_anterior"],
    }
