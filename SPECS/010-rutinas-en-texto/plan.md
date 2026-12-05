# Plan 010 — Rutinas en texto: importar y exportar

| | |
|---|---|
| **Estado** | **En revisión**: falta la aprobación de David |
| **Spec** | [spec.md](spec.md) (Aprobada el 2026-12-05) |
| **Stack** | El de siempre. Sin librerías nuevas y **sin cambios en la base de datos** |
| **Creado** | 2026-12-05 |

## 1. Resumen técnico

Tres piezas, todas sobre lo que ya existe:

1. **Una regla pura que lee y escribe el texto.** `leer_rutina(texto)` devuelve el nombre, los días y una fila por línea (ejercicio, o error con su número y su propuesta). `escribir_rutina(rutina)` hace lo contrario. Vive en Python y en JavaScript con la misma tabla de casos, como las reglas de la 008.
2. **El texto es la única fuente.** La vista previa se calcula en el celular con la regla de JavaScript, al instante y sin ir al servidor. Corregir algo en la vista previa (aceptar "¿4 series de 12?", cambiar el nombre repetido) reescribe esa línea del texto y la vista previa se recalcula. Así lo que se guarda es exactamente lo que se ve.
3. **Guardar es un solo pedido.** `POST /api/rutinas/importar/` manda el texto y el grupo de cada ejercicio nuevo. El servidor vuelve a leer el texto con la regla de Python (RNF-010-03), crea los ejercicios nuevos y la rutina en **una sola transacción** con los servicios que ya existen. Si algo falla, no queda nada a medias.

Exportar no toca el servidor: el celular ya tiene la rutina y la escribe con `escribirRutina`, así que funciona sin señal (RNF-010-01).

## 2. Chequeo contra la constitución

| Principio | ¿Cumple? | Cómo |
|---|---|---|
| P1. La spec va primero | Sí | Cada tarea nombra sus `RF-010-xx`. |
| P2. Nada que nadie pidió | Sí | Nada fuera de la spec. |
| P3. RNF de seguridad | Sí | El endpoint nuevo hereda la base de la API; los grupos y ejercicios se buscan solo en el catálogo del usuario. El texto se pinta como texto, nunca como HTML. |
| P4. Cada requerimiento tiene su prueba | Sí | Sección 7. |
| P5. Reglas de negocio solas | Sí | `leer_rutina` y `escribir_rutina` son funciones puras, sin base de datos ni pantalla. |
| P6. David entiende lo que se entrega | Depende de ti | Bitácora de `tasks.md`. |

## 3. Qué hay hoy y qué cambia

| Pieza | Hoy | Después |
|---|---|---|
| Lista de Rutinas | "+ Nueva rutina" | También "Importar de texto" a su lado (decisión 2) |
| Cada rutina en la lista | Editar, Duplicar, Eliminar | También "Compartir como texto" |
| Crear una rutina | Solo en el editor, ejercicio por ejercicio | También pegando texto, con vista previa |
| Ejercicios nuevos | Se crean en el catálogo o en el editor | También al importar, con el grupo elegido en la vista previa |
| Base de datos | — | **Sin cambios.** Ninguna migración |

## 4. Diseño

### 4.1 La regla pura (RN-010-01 a 09)

En `backend/reglas/rutina_en_texto.py` y su espejo `frontend/src/reglas/rutinaEnTexto.js`:

| Función | Qué hace | En JS |
|---|---|---|
| `leer_rutina(texto)` | Devuelve `{nombre, dias, filas}`. Cada fila es `{linea, nombre, clave, series, reps, peso}` o `{linea, error, propuesta}`. Además, los errores de todo el texto: vacío, más de 5.000 caracteres, más de 20 ejercicios, ejercicio repetido | Sí |
| `leer_linea(linea)` | Una línea de ejercicio, por partes: `@n` se quita primero (RN-010-04); después se busca `series x reps` (con x, X, × o *, y rango con "-", "–" o "a", que toma el mínimo, RN-010-09); el resto de la derecha es el peso (RN-010-05); lo de la izquierda, el nombre | Sí |
| `propuesta(series, reps)` | Si las series no caben (más de 10) y al revés sí, devuelve las cifras invertidas (flujo 3c) | Sí |
| `leer_dias(linea)` | "Días: lunes, jueves" → `[1, 4]`, sin tildes ni mayúsculas ("miercoles", "Sábado") | Sí |
| `escribir_rutina(rutina)` | RN-010-07: nombre, "Días: …" si tiene, una línea por ejercicio con coma decimal y "PC" con peso 0 | Solo JS (exportar es del celular) |

Valida con las reglas que ya existen (`validar_nombre_de_rutina`, `validar_series_previstas`, `validar_repeticiones`, `validar_peso`, `clave_de_ejercicio`), así que los límites no se copian: si cambian en la 002, cambian aquí.

Leer por partes, de derecha a izquierda, es lo que permite que un nombre lleve números ("Press 45 grados 4x10") y lo que deja un solo lugar que extender cuando lleguen los ejercicios por tiempo ("3x45s", R-33).

### 4.2 Importar (RF-010-01 a 05)

`POST /api/rutinas/importar/`

| Entrada | Salida | Errores |
|---|---|---|
| `id_rutina` (lo crea el celular), `texto`, `grupos`: `{clave del ejercicio nuevo: id del grupo}` | 200: la rutina guardada y los ejercicios nuevos, para actualizar el catálogo del celular | 400: el primer error, con `linea` y `mensaje` (texto que no se lee, nombre repetido, grupo que falta o ajeno). 404: nada, porque solo crea |

- **Mismo pedido, misma rutina:** si `id_rutina` ya existe y es del usuario, devuelve esa rutina sin crear otra, como `duplicar`. Así un doble toque o un reintento sin señal no duplican nada.
- Crea cada ejercicio nuevo con `guardar_ejercicio` y la rutina con `guardar_rutina`, dentro de `transaction.atomic`: la misma validación que el editor (RF-010-05, RN-010-08).
- Un ejercicio se reconoce por su clave (RN-002-07), así que "press de BANCA" es "Press de banca" (CA-010-04b).

### 4.3 Exportar (RF-010-06, 07)

- `escribirRutina` arma el texto con la rutina que el celular ya tiene.
- Si el navegador tiene hoja de compartir, se abre con el texto. Si no la tiene, o el usuario la cierra, se copia al portapapeles y aparece "Copiado" durante 2 s.
- No hace falta conexión.

### 4.4 Pantallas

| Pieza | Cambio |
|---|---|
| `MisRutinas.vue` | "Importar de texto" junto a "+ Nueva rutina"; "Compartir como texto" junto a "Duplicar" |
| `ImportarRutina.vue` (nueva) | El campo de texto con contador, "Revisar" y la vista previa: nombre (editable si se repite), días y una fila por ejercicio con su récord si existe (spec 008), "Nuevo" con selector de grupo, o el error en rojo con su línea y su propuesta. "Guardar rutina" deshabilitado mientras quede un error o un grupo sin elegir |
| `App.vue` | La vista `importar`; al guardar abre la rutina nueva |
| `estado/rutinas.js` | `importarRutina(texto, grupos)`: llama al endpoint y refresca catálogo y rutinas, como `guardarRutina`. Sin conexión, no borra el texto (RNF-010-01, CA-010-08a) |

## 5. Decisiones técnicas

| Decisión | Alternativas | Por qué esta |
|---|---|---|
| Vista previa en el celular | Pedirla al servidor con `confirmar: false`, como la 008 | El celular ya tiene catálogo, rutinas y récords; la vista previa es instantánea y funciona sin señal. El servidor vuelve a leer el texto al guardar, así que no se confía en el celular |
| El texto es la única fuente; las correcciones lo reescriben | Guardar las correcciones aparte | Lo que se guarda es lo que se lee del texto: no hay dos versiones que se puedan contradecir |
| Un endpoint que crea ejercicios y rutina juntos | Crear los ejercicios uno por uno y después la rutina | Todo o nada: si la rutina falla, no quedan ejercicios sueltos en el catálogo |
| El grupo de un ejercicio nuevo se elige entre los que existen | Crear grupos nuevos al importar | RN-002-08 pide grupo; crear grupos desde aquí no se pidió (P2) |
| Exportar solo en JavaScript | Un endpoint de exportación | Funciona sin señal y no hay nada que el servidor sepa que el celular no |

## 6. Seguridad y datos

- **Sin migración:** ninguna tabla cambia.
- Los grupos de `grupos` se buscan filtrados por el usuario: un grupo ajeno responde 400 "Ese grupo no existe", sin decir de quién es. Una prueba con una segunda cuenta lo comprueba (RNF-ACC-06).
- El texto pegado solo se pinta con interpolación de texto, nunca como HTML (RNF-SEG-05). Una prueba pega `<img src=x onerror=alert(1)>` como nombre.
- El servidor rechaza más de 5.000 caracteres antes de leer (RNF-010-02).

## 7. Estrategia de pruebas

| Criterios | Tipo | Dónde |
|---|---|---|
| RN-010-01 a 06 y 09; CA-010-01a, 01b, 01c, 03a a 03d | Unitaria, **la misma tabla** en Python y JavaScript | `backend/tests/reglas/test_rutina_en_texto.py`, `frontend/src/reglas/rutinaEnTexto.test.js` |
| RN-010-07; CA-010-06a; CA-010-07a (lo exportado se vuelve a leer igual) | Unitaria | `frontend/src/reglas/rutinaEnTexto.test.js` |
| CA-010-02a, 04a, 04b, 05a por la API; grupo ajeno; repetir el pedido; 5.001 caracteres; todo o nada | Integración | `backend/tests/rutinas/test_importar.py` |
| Vista previa, propuesta con un toque, nombre repetido, botón deshabilitado, sin conexión (CA-010-08a) | Unitaria de la pantalla y del estado | `frontend/src/pantallas`, `frontend/src/estado` |
| Recorrido: importar, guardar, compartir, volver a importar | Flujo completo en WebKit | `frontend/e2e/rutinas-en-texto.e2e.js` |
| Hoja de compartir real | Prueba de David en su iPhone | Bitácora |
| Que nada se rompa | Todas las pruebas y la de modo avión | Revisión automática |

## 8. Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| Python y JavaScript leen distinto la misma línea | Media | La misma tabla de casos en los dos lados; si una fila cambia en uno, la prueba del otro falla |
| Textos reales con formatos que no previmos ("4 series de 12", emojis, viñetas) | Alta | La línea sale en rojo con su número: no se pierde nada ni se guarda mal. Lo que aparezca seguido se suma a la tabla |
| La hoja de compartir de Safari falla si no viene de un toque directo | Media | Se llama dentro del mismo toque; si falla, se copia y dice "Copiado" |
| Los ejercicios por tiempo (R-33) cambian el formato | Segura | `leer_linea` lee por partes; agregar "45s" es una parte más, sin rehacer lo demás |

## 9. Orden de construcción

1. **Regla** (Python y JS, misma tabla): leer línea, días, propuesta, leer rutina, escribir rutina.
2. **Servidor:** `POST /api/rutinas/importar/` con transacción, idempotencia y cuenta ajena.
3. **Celular:** `importarRutina` en el estado; compartir con respaldo al portapapeles.
4. **Pantallas:** botones en Mis rutinas, `ImportarRutina.vue` con su vista previa.
5. **Cierre:** el recorrido en WebKit, la prueba de modo avión y tu iPhone.

El detalle irá en `tasks.md`, que se escribe cuando apruebes este plan.
