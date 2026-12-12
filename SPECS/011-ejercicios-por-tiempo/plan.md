# Plan 011 — Ejercicios por tiempo y cualidades

| | |
|---|---|
| **Estado** | **Aprobado** por David el 2026-12-12, con el hueco de la sección 10 (RN-011-16) |
| **Spec** | [spec.md](spec.md) (Aprobada el 2026-12-05) |
| **Stack** | El de siempre. Sin librerías nuevas. **Con migraciones**: es la primera spec desde la 006 que cambia la forma de una serie |
| **Creado** | 2026-12-05 |
| **Depende de** | Que la 010 esté construida: la fase C extiende su lectura de texto |

## 1. Resumen técnico

1. **Una serie mide una de dos cosas.** Las series y lo previsto en una rutina guardan `reps` **o** `tiempo`, nunca los dos, más `distancia` opcional. El tiempo se guarda en **décimas de segundo, como número entero** (13,8 s = 138), igual que el peso evita errores de redondeo con su decimal fijo.
2. **El ejercicio dice cómo se mide.** El catálogo guarda `control` (reps o tiempo), `gana` (más o menos, solo en tiempo) y `cualidad` (opcional). El ejercicio de una sesión **copia** `control` y `gana`, como ya copia nombre y grupo, así el historial no cambia aunque el catálogo cambie.
3. **Una sola regla de "mejor".** `supera`, `mejor_serie` y `referencia` dejan de mirar solo `(peso, reps)` y piden la **medida** de la serie según su ejercicio: `(peso, reps)`, `(peso, tiempo)` o, si gana menos tiempo, el tiempo más bajo **a la misma distancia**. Todo lo que hoy usa el récord (spec 008, Progreso, tablero) pasa por ahí, en Python y JavaScript con la misma tabla.
4. **Lo viejo es reps.** Lo que falta se lee como reps: filas viejas de la base, sesiones guardadas en el celular y envíos en cola de antes de actualizar (RNF-011-01, 02). Ningún dato se reescribe.

## 2. Chequeo contra la constitución

| Principio | ¿Cumple? | Cómo |
|---|---|---|
| P1. La spec va primero | Sí | Cada tarea nombra sus `RF-011-xx`. |
| P2. Nada que nadie pidió | Sí | Ni cronómetro ni estadística por cualidad (decisiones 4 y 7). |
| P3. RNF de seguridad | Sí | Los campos nuevos se validan en el servidor; nada cambia en permisos. |
| P4. Cada requerimiento tiene su prueba | Sí | Sección 7. |
| P5. Reglas de negocio solas | Sí | Medida, supera, récord por distancia, formato y lectura del tiempo son funciones puras. |
| P6. David entiende lo que se entrega | Depende de ti | Bitácora de `tasks.md`. |

## 3. Qué hay hoy y qué cambia

| Pieza | Hoy | Después |
|---|---|---|
| Ejercicio del catálogo | Nombre y grupo | También `control`, `gana` y `cualidad` |
| Previsto en una rutina | Series, reps, peso | Series, reps **o** tiempo, distancia opcional, peso |
| Serie de una sesión | Número, peso, reps | Número, peso, reps **o** tiempo, distancia opcional |
| Ejercicio de una sesión | Copia nombre y grupo | También copia `control` y `gana` |
| Récord | Uno por ejercicio: `(peso, reps)` | Igual en reps; `(peso, tiempo)` si gana más; uno por distancia si gana menos |
| Volumen y fuerza estimada | Todas las series | Solo ejercicios por reps |
| Plancha de base | Segundos anotados como reps | Por tiempo en cuentas nuevas y donde no se ha usado (RN-011-15) |
| Base de datos | — | 2 migraciones de estructura y 1 de datos (sección 6) |

## 4. Diseño

### 4.1 Reglas puras

En `backend/reglas/` y su espejo en `frontend/src/reglas/`, con las mismas tablas de casos:

| Función | Regla | Dónde |
|---|---|---|
| `validar_tiempo(valor)` | RN-011-04: 1 s a 3.600 s, una décima; devuelve décimas | `series.py` / `series.js` |
| `validar_distancia(valor)` | RN-011-05: entero de 1 a 50.000 m, o vacío | `series.py` / `series.js` |
| `texto_de_tiempo(decimas)` | "45 s", "13,8 s", "1:30" | `series.py` / `series.js` |
| `texto_de_distancia(metros)` | "100 m", "1,5 km" | `series.py` / `series.js` |
| `medida(serie, ejercicio)` | La tupla que se compara: `(peso, reps)`, `(peso, tiempo)` o `(−tiempo)` | `progreso.py` / `progreso.js` |
| `supera`, `mejor_serie`, `referencia` | RN-011-08 a 10, con `medida` | `progreso.py` / `progreso.js` |
| `records_de(series, ejercicio)` | Uno, o uno por distancia si gana menos (RN-011-09) | `progreso.py` / `progreso.js` |
| `leer_linea`, `escribir_rutina` | RN-011-13: "45s", "1:30", "2min", "13,8s", "100m", "1,5km" | `rutina_en_texto.py` / `rutinaEnTexto.js` (de la 010) |

### 4.2 Datos

| Modelo | Campos nuevos | Restricción |
|---|---|---|
| `Ejercicio` | `control` (`reps` por defecto), `gana` (`mas`, `menos` o vacío), `cualidad` (vacía por defecto) | `gana` vacío si y solo si `control` es `reps` |
| `RutinaEjercicio` | `reps` pasa a admitir vacío; `tiempo` (décimas, vacío), `distancia` (metros, vacía) | Exactamente uno de `reps` o `tiempo` |
| `SesionEjercicio` | `control` (`reps` por defecto), `gana` | Igual que `Ejercicio` |
| `Serie` | `reps` pasa a admitir vacío; `tiempo`, `distancia` | Exactamente uno de `reps` o `tiempo`; rangos de RN-011-04 y 05 |

Las restricciones van también en la base, como las de peso y reps que ya existen: ni un error del código puede guardar una serie con reps y tiempo a la vez.

### 4.3 Servidor

- **Catálogo:** guardar ejercicio acepta `control`, `gana`, `cualidad`. Cambiar `control` o `gana` con series registradas, o con el ejercicio en una rutina, responde 400 con el mensaje de CA-011-03a (RN-011-03).
- **Rutinas:** cada previsto lleva `reps` o `tiempo` según el `control` del ejercicio; lo contrario es 400.
- **Sesiones:** al guardar un ejercicio de sesión, el servidor copia `control` y `gana` del catálogo. Una serie que llega sin `tiempo` es de reps (envíos viejos en cola). Una serie por tiempo sin `tiempo`, o una de reps con `tiempo`, es 400.
- **Arranque:** el catálogo trae los campos nuevos; `records` trae, por ejercicio, el récord o `{distancia: récord}` si gana menos.
- **Progreso:** la evolución de un ejercicio por tiempo devuelve segundos y, si gana menos, una serie de puntos por distancia (RN-011-11). Volumen y fuerza estimada filtran `control = reps` (RN-011-12). Récords recientes usan `records_de`.

### 4.4 Celular

- **Lo que falta es reps:** al leer del almacén una sesión o un ejercicio sin `control`, se toma `reps`. El almacén es de clave y valor, así que no cambia de versión.
- **Precarga** (spec 008): la referencia y la pista usan la medida; en los de menos tiempo, el récord de la distancia prevista.
- **Récord sin señal:** al confirmar una serie, `supera` con la medida; si gana menos, actualiza el récord de esa distancia.

### 4.5 Pantallas

| Pieza | Cambio |
|---|---|
| `Catalogo.vue` | "Se mide en: Reps / Tiempo", "Gana: Más tiempo / Menos tiempo", cualidad, y un filtro por cualidad arriba de la lista |
| `EditorDeRutina.vue` | Un ejercicio por tiempo muestra tiempo con −5 s / +5 s y distancia opcional en lugar de reps; la cualidad como etiqueta |
| `FilaDeSerie.vue` | Lo mismo en la sesión; el tiempo también se escribe ("13,8" o "1:30") |
| `Evolucion.vue` | Eje en segundos; selector de distancia si gana menos |
| `Tablero.vue`, `RecordsRecientes.vue` | Récords con tiempo y distancia |
| `ImportarRutina.vue` (de la 010) | "Nuevo, por tiempo" pide grupo y "Gana" |

## 5. Decisiones técnicas

| Decisión | Alternativas | Por qué esta |
|---|---|---|
| Tiempo en décimas, entero | Decimal en segundos, o segundos con coma flotante | Enteros: sin errores de redondeo, comparación exacta, la misma cuenta en Python y JS |
| `reps` y `tiempo` en columnas separadas | Un solo campo "valor" que cambia de sentido | Es lo que hacía la plancha hasta hoy y por eso no se puede distinguir; con dos columnas la base impide mezclarlos |
| El ejercicio de la sesión copia `control` y `gana` | Leerlos siempre del catálogo | El historial no cambia si el ejercicio se borra o se crea otro con el mismo nombre (mismo motivo que nombre y grupo) |
| Lo que falta es reps | Subir la versión del almacén y migrar el celular | Cero pasos en el celular: una sesión a medias de antes sigue funcionando (RNF-011-02) |
| Bloquear el cambio de tipo también si el ejercicio está en una rutina | Solo con series registradas, como dice RN-011-03 | Lo previsto de una rutina también son "reps" o "tiempo"; cambiar el tipo los dejaría sin sentido. Es la misma regla, un paso antes |

## 6. Seguridad y datos

- **Migración 1 (estructura):** agrega los campos con sus valores por defecto. Todo lo existente queda `control = reps` sin tocar un solo valor.
- **Migración 2 (restricciones):** "exactamente uno de reps o tiempo". Corre después de la 1, cuando todas las filas ya cumplen.
- **Migración 3 (datos, RN-011-15):** en cada cuenta agrega Sprint y Remo ergómetro si faltan, y pasa "Plancha" a tiempo solo si no tiene series ni está en una rutina. Se puede deshacer.
- **Prueba de que no se pierde nada:** como en la 008, una huella de la base antes y después de migrar y del recorrido. Solo deben cambiar los ejercicios de RN-011-15 y lo hecho a propósito.
- **Respaldo antes de desplegar:** como hay migraciones, se baja una copia de la base de producción antes del despliegue. El respaldo automático sigue fallando por los secretos que faltan, así que esta copia es manual.

## 7. Estrategia de pruebas

| Criterios | Tipo | Dónde |
|---|---|---|
| RN-011-04, 05; CA-011-04b; formato de tiempo y distancia | Unitaria, misma tabla en Python y JS | `backend/tests/reglas`, `frontend/src/reglas` |
| RN-011-08 a 10; CA-011-06a, 06b, 06c | Unitaria, misma tabla | `test_progreso.py`, `progreso.test.js` |
| RN-011-13; CA-011-09a, 09b | Unitaria (de la 010, extendida) | `test_rutina_en_texto.py`, `rutinaEnTexto.test.js` |
| CA-011-01a, 01b, 03a, 04a por la API; restricciones de la base | Integración | `backend/tests/rutinas` |
| CA-011-05a, 05b; envío viejo en cola sin `tiempo` | Integración y estado del celular | `backend/tests/sesiones`, `frontend/src/estado` |
| CA-011-07a, 08a; récords recientes | Integración | `backend/tests/progreso` |
| CA-011-11a, 12a; migraciones de ida y vuelta | Integración con la base | `backend/tests/migraciones` |
| CA-011-10a y pantallas | Recorrido en el navegador a 375 px | Bitácora |
| Sesión por tiempo sin señal | Flujo completo en WebKit, junto a la de modo avión | `frontend/e2e` |
| Registrar un sprint y una plancha de verdad | Prueba de David en su iPhone | Bitácora |

## 8. Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| Algún cálculo viejo sigue mirando `reps` y un ejercicio por tiempo lo rompe | Alta | `grep` de cada uso de `reps` en reglas, servicios y pantallas, con una prueba que mete una serie por tiempo en cada estadística |
| Un envío de antes de actualizar llega sin los campos nuevos | Media | "Lo que falta es reps", con su prueba en la cola |
| La migración falla en producción a medias | Baja | PostgreSQL hace cada migración en una transacción; copia manual de la base antes |
| La plancha de tu cuenta queda por reps y no lo esperabas | Segura si la usaste | RN-011-15 lo dice; convertirla es otra petición (fuera de alcance) |
| Spec 011 es grande y se alarga | Media | Fases A, B y C se pueden desplegar por separado |

## 9. Orden de construcción

**Fase A (Must): tiempo de punta a punta**
1. Reglas: tiempo, distancia, formatos, medida, supera, récords por distancia.
2. Datos: migraciones 1 y 2, con su prueba de ida y vuelta.
3. Servidor: catálogo, rutinas, sesiones y arranque con los campos nuevos.
4. Celular: lo que falta es reps, precarga y récord sin señal.
5. Pantallas: catálogo, editor de rutina y fila de serie.

**Fase B (Should): progreso, tablero y texto**
6. Evolución en segundos y por distancia; volumen y 1RM solo con reps; récords recientes.
7. Texto de la 010 con tiempo y distancia.

**Fase C (Should): cualidades y catálogo de base**
8. Cualidad en catálogo y rutina, filtro.
9. Migración 3 (RN-011-15).

**Cierre:** huella de la base, recorrido, e2e en WebKit, copia de la base y tu iPhone.

El detalle está en [tasks.md](tasks.md).

## 10. Un hueco de la spec para decidir

La spec no dice qué pasa con un ejercicio **nuevo** que escribes en vivo durante la sesión (spec 006, "agregar ejercicio"). Propuesta: **es por reps, como hoy**; los ejercicios por tiempo se crean en el catálogo o al importar texto. Así la sesión no suma un paso más para el caso común. Si lo apruebas con el plan, se anota en la spec como RN-011-16.

**Aprobado por David el 2026-12-12:** quedó en la spec como RN-011-16.
