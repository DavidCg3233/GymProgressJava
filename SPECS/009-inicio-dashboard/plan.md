# Plan 009 — Inicio como tablero

| | |
|---|---|
| **Estado** | **Aprobado** por David el 2026-12-02 |
| **Spec** | [spec.md](spec.md) (Aprobada el 2026-12-02) |
| **Stack** | El de siempre ([plan 006](../006-sesiones/plan.md)): Django + DRF, PostgreSQL, Vue 3 como app instalable, publicada en Railway. **Sin librerías nuevas.** |
| **Creado** | 2026-12-02 |

## 1. Resumen técnico

Cuatro piezas:

1. **Servidor: una operación nueva, `GET /api/progreso/tablero/`.** Devuelve todo el tablero en una respuesta. Las cuentas nuevas son funciones puras en `reglas/tablero.py`: racha, volumen, comparación, días entrenados, récords superados y fuerza estimada. El IMC pasa a 6 categorías en `reglas/cuerpo.py`.
2. **Celular: el tablero se guarda como el arranque.** Se pide aparte del arranque, así "Hoy toca" no lo espera (RNF-009-01). Se guarda en el almacén del celular con su hora, para verse sin señal (RNF-009-02).
3. **Pantalla:**
   - el Inicio se reordena;
   - 7 componentes nuevos en SVG y CSS, sin librería de gráficas, como la `GraficaDeLinea` de la 004;
   - la barra del IMC es una sola pieza, usada en el Inicio y en Peso corporal.
4. **Estilo:** `fichas.css` pasa a la paleta de David, solo en oscuro, con verde para lo logrado. La barra inferior suma el halo y el crecimiento.

No hay tablas ni columnas nuevas: todo se calcula con lo que ya existe.

## 2. Chequeo contra la constitución

| Principio | ¿Cumple? | Cómo |
|---|---|---|
| P1. La spec va primero | Sí | Cada tarea nombra sus `RF-009-xx` y `CA-009-xx`. |
| P2. Nada que nadie pidió | Sí, con 3 reglas anotadas | La spec deja 3 huecos que el código necesita cerrar (sección 5): varios récords en una misma sesión, un ejercicio de fuerza que ya no se puede graficar, y qué pasa si eliges un ejercicio que dejaste de hacer. |
| P3. RNF de seguridad | Sí | La vista hereda la base de la API: acceso vigente, y cada consulta filtra por tu cuenta. La clave del ejercicio que llega en la dirección solo se compara contra tus ejercicios, nunca se usa para buscar fuera de ellos. Nada de estilos en el atributo `style`: la prueba de T-007-32 lo vigila. |
| P4. Cada requerimiento tiene su prueba | Sí | Sección 6: cada CA es una prueba con sus mismos datos. |
| P5. Reglas de negocio solas | Sí | `reglas/tablero.py` no importa Django. El celular solo hace cuentas de presentación: dónde va el marcador en la barra y cómo se escribe un número. |
| P6. David entiende lo que se entrega | Depende de ti | La bitácora de `tasks.md` y el mini-quiz de cada fase. |

## 3. Qué hay hoy y qué cambia

| Pieza | Hoy | Después |
|---|---|---|
| `backend/reglas/cuerpo.py` | 4 categorías del IMC (RN-003-02) | 6 categorías (RN-009-08) |
| `backend/cuerpo/servicios.py` `resumen` | Peso actual, cambio, IMC y objetivo | Además, `imc_anterior`: el IMC de hace 30 días o más (RN-009-10) |
| `backend/reglas/tablero.py` | No existe | Funciones puras de RN-009-02 a RN-009-07 |
| `backend/progreso/servicios.py` | Resumen de Progreso, evolución, recientes y récords | Además, `tablero(usuario, ahora, clave_de_fuerza)` |
| `backend/progreso/urls.py` y `vistas.py` | `/`, `evolucion/`, `meta/` | Además, `tablero/` |
| `frontend/src/estado/tablero.js` | No existe | Trae el tablero, lo guarda en el celular con su hora y recuerda el ejercicio elegido |
| `frontend/src/reglas/tablero.js` | No existe | Cuentas de presentación: posición en la barra, formato de kg y de porcentaje |
| `frontend/src/pantallas/Inicio.vue` | Continuar → rutinas de hoy → sesión libre (solo sin rutina) → recientes | Continuar → rutinas de hoy → **sesión libre siempre** → tablero → recientes |
| `frontend/src/pantallas/PesoCorporal.vue` | IMC en texto | `BarraDeImc` |
| `frontend/src/componentes/` | `GraficaDeLinea`, `Esqueleto`… | 7 nuevos (sección 4.1); `Esqueleto` suma la forma `tablero` |
| `frontend/src/componentes/BarraInferior.vue` | La elegida cambia de color | Además crece un 12 % y lleva halo (RN-009-12) |
| `frontend/src/estilos/fichas.css` | Grafito y plata, tema claro y oscuro | Paleta de David, solo oscuro (sección 4.4) |
| `frontend/index.html`, `vite.config.js` | `theme-color` claro y oscuro | Solo `#0F0F0F` |
| Íconos de la app | Cuadro negro y monograma de plata | Cuadro en Sable (RN-009-13), regenerados con `scripts/iconos.mjs` |
| `DESIGN.md` | Grafito y plata | Paleta de David, el verde y la barra inferior |

## 4. Diseño

### 4.1 Componentes y responsabilidades

```
Servidor
  reglas/tablero.py ── racha · volumen_de_semanas · comparacion_a_esta_altura · dias_entrenados
                       records_superados · fuerza_estimada · ejercicio_por_defecto
  reglas/cuerpo.py ─── categoria_de_imc (6 tramos)
  progreso/servicios.tablero() ── lee las filas que ya usa Progreso (_filas) y llama a las reglas
  cuerpo/servicios.resumen() ──── suma imc_anterior
  GET /api/progreso/tablero/?fuerza=<clave>

Celular
  estado/tablero.js ── cargar(): primero lo guardado; después el servidor; guarda con la hora
                       elegirEjercicio(clave): lo recuerda y vuelve a pedir
  Inicio.vue
    ├─ Hoy toca / Continuar / Empezar sesión libre      (de estado/sesion.js, como hoy)
    └─ Tablero.vue  (esqueleto mientras carga · "Actualizado hoy a las 7:40" sin señal)
         ├─ CifrasDeLaSemana.vue   racha · anillo de sesiones · volumen con % · series
         ├─ MapaDeConstancia.vue   84 cuadritos, 12 columnas por 7 filas
         ├─ BarrasDeVolumen.vue    8 barras verticales
         ├─ BarrasDeGrupos.vue     barras horizontales (también la usa Progreso)
         ├─ RecordsRecientes.vue   hasta 3 filas
         ├─ FuerzaEstimada.vue     usa GraficaDeLinea + selector de ejercicio
         └─ TarjetaDePeso.vue      peso, cambio y BarraDeImc
  BarraDeImc.vue  (Inicio y PesoCorporal)
  usarConteo.js   un número que cuenta hasta su valor; sin animar si el teléfono pide reducir movimiento
```

Las tarjetas son botones o enlaces que llevan a su detalle (RF-009-15), con la navegación que ya existe en `navegacion/destinos.js`.

### 4.2 Datos

**Sin cambios en la base.** Todo sale de las series confirmadas de sesiones terminadas (`_filas`, RN-004-01), de los registros de peso y de la estatura y la meta de la cuenta.

**En el celular**, dos claves nuevas en el almacén que ya existe (`datos/almacen.js`):
- `tablero`: la última respuesta del servidor, más `actualizado` (fecha y hora en que llegó).
- `ejercicio_de_fuerza`: la clave del ejercicio que eligió el usuario (CA-009-09c).

`olvidarDatosLocales()` (al cerrar sesión) borra las dos.

### 4.3 Contratos

| Operación | Entrada | Salida | Errores |
|---|---|---|---|
| `GET /api/progreso/tablero/` | `fuerza` (opcional): clave de un ejercicio. Si no es tuya, no se puede graficar o no llega, se usa el ejercicio por defecto (RN-009-07). | Ver abajo | 401 sin acceso. Nunca 404 por la clave: no es un error del usuario. |
| `GET /api/peso/` | Igual que hoy | `resumen` suma `imc_anterior: {valor, categoria} \| null` | Igual que hoy |

Respuesta del tablero (los números en kg van como números, no como texto):

```json
{
  "vacio": false,
  "hoy": "2026-12-02",
  "racha": 3,
  "semana": {
    "sesiones": 1, "meta": 4,
    "volumen": 2580, "cambio_volumen": 20,
    "series": 6
  },
  "constancia": {"desde": "2026-09-14", "dias_entrenados": ["2026-11-25", "2026-11-30"]},
  "volumen_por_semana": [{"inicio": "2026-10-12", "volumen": 3100}, "… 8 en total"],
  "grupos": [{"nombre": "Pecho", "series": 9}],
  "records": {
    "recientes": [{"clave": "curl de biceps", "nombre": "Curl de bíceps", "peso": 15, "reps": 12,
                    "fecha": "2026-12-01", "mejora": {"tipo": "reps", "valor": 2}}],
    "ultimo": null
  },
  "fuerza": {
    "clave": "press de banca", "nombre": "Press de banca",
    "opciones": [{"clave": "press de banca", "nombre": "Press de banca"}],
    "puntos": [{"fecha": "2026-11-30", "valor": 121.0}]
  },
  "peso": {"actual": 77.5, "cambio": {"kg": 0.5, "direccion": "bajo"},
           "estatura": true,
           "imc": {"valor": 25.3, "categoria": "Sobrepeso"},
           "imc_anterior": {"valor": 25.8, "categoria": "Sobrepeso"}}
}
```

- **Sin sesiones:** `{"vacio": true, "peso": …}` y nada más (RF-009-13). El peso se manda igual, porque no depende de entrenar.
- **Sin peso o sin estatura:** `peso` es `null`, o `imc` es `null` con `estatura: false`.
- **Fuerza:** `fuerza` es `null` si no hay ningún ejercicio con series de peso de 1 a 12 repeticiones (CA-009-09d).
- **Récords:** `records.ultimo` lleva el más reciente de todos solo cuando `recientes` viene vacío (CA-009-08c).

### 4.4 Estilo (RN-009-13, RN-009-14)

`fichas.css` queda con **un solo bloque**, sin `prefers-color-scheme`, y con `color-scheme: dark`.

| Ficha | Color | Contraste medido |
|---|---|---|
| `--fondo` | Onyx `#0F0F0F` | — |
| `--superficie` | Obsidian `#1A1A1A` | — |
| `--superficie-2` | Coal `#2B2B2B` | — |
| `--linea`, `--elegido` | Charcoal `#36454F` | — |
| `--tinte` (lo que toca hoy, fondo del logo) | Sable `#051229` | — |
| `--tinta` | `#FFFFFF` | 19,2 sobre Onyx · 14,2 sobre Coal · 9,9 sobre Charcoal |
| `--tinta-suave` | `#A1A1AA` | 7,5 sobre Onyx · 5,5 sobre Coal. **No se usa sobre Charcoal** (3,9) |
| `--acento` (botón principal) | `#FFFFFF`, con texto Onyx | 19,2 |
| `--logro` (el verde) | `#22C55E` | 8,4 sobre Onyx · 7,6 sobre Obsidian · 6,2 sobre Coal. Texto encima en Onyx: 8,4 |
| `--error` | `#FF8B7B` | 8,4 sobre Onyx · 7,7 sobre Obsidian |
| `--halo` | blanco al 18 %, difuminado detrás del ícono | Lo que se mide es el ícono y el nombre: blanco sobre la barra, 17,4 |

- **Fichas que se van:** `--plata`, `--plata-alto`, `--sobre-plata` y `--plata-tinte`. Lo que hoy es plata pasa a `--logro`, porque marca lo logrado: la palomita de la serie, las semanas cumplidas y el punto de la franja.
- **El logo** sigue con su monograma metálico (grises neutros) sobre `--tinte`.
- **La prueba de colores cambia:**
  - hoy exige "los dos temas con las mismas fichas";
  - ahora exige "un solo tema, y solo los colores permitidos" (CA-009-17b);
  - los pares de contraste se miden igual que hoy.

### 4.5 Movimiento (RNF-009-03, RN-009-12)

- **Entrada del tablero:**
  - las cifras cuentan hasta su valor en 600 ms (`usarConteo`, con `requestAnimationFrame` y salida fuerte);
  - el anillo se llena con `stroke-dashoffset`;
  - las barras crecen con `transform: scaleY` o `scaleX` desde su base;
  - las tarjetas entran escalonadas 40 ms;
  - todo termina en 700 ms o menos.
- **Pestaña elegida:**
  - el ícono hace `transform: scale(1.12)` en 200 ms con la curva de salida que ya existe (`--curva`);
  - el halo es un `::before` con un degradado radial blanco que pasa de `opacity: 0` a `1`;
  - solo se animan `transform` y `opacity`, así que nada mueve a las demás pestañas.
- **Reducir movimiento:** las cifras muestran su valor final de una vez y todas las transiciones duran 0 ms. La pestaña elegida queda grande y con halo, pero sin animarse.
- **Política de contenido:** los tamaños que salen de un dato (alto de una barra, posición del marcador) van con `:style`, que Vue aplica por código y la política permite. Ningún `style` fijo.

## 5. Decisiones técnicas

| Decisión | Alternativas consideradas | Por qué esta |
|---|---|---|
| Una operación nueva para el tablero | Meterlo en `/api/arranque/` | El arranque trae lo que necesita "Hoy toca" para abrir en 2 s; sumarle 12 semanas de cuentas lo haría más lento (RNF-009-01). Aparte, se pide justo después y en paralelo. |
| Las cuentas en el servidor | Calcularlas en el celular con lo guardado | El celular no tiene todas las series, solo la última vez y los récords. Así se hace igual que en Progreso (004). |
| Gráficas propias en SVG y CSS | Una librería (Chart.js, ECharts) | Son 4 formas simples; una librería pesa 60 a 200 KB, trae colores propios y estilos en línea que la política de contenido bloquea. `GraficaDeLinea` ya demostró el camino. |
| **Regla nueva 1:** un récord superado por ejercicio y por sesión, el mejor de esa sesión | Contar cada serie que superó | Si en una sesión subes 35 → 37,5 → 40, es un solo logro de ese día: "+5 kg" frente al récord con el que llegaste. Si no, la lista de 3 se llenaría con un solo ejercicio. |
| **Regla nueva 2:** si el ejercicio elegido para la fuerza ya no se puede graficar (sin series de 1 a 12 reps en 12 semanas), se usa el de por defecto | Mostrar la tarjeta vacía | La elección sigue guardada; si vuelves a hacer ese ejercicio, reaparece. |
| **Regla nueva 3:** el selector de la fuerza lista solo los ejercicios con al menos un punto en las últimas 12 semanas, ordenados por nombre | Listar todo el catálogo | Elegir uno sin puntos daría una gráfica vacía. |
| El ejercicio elegido se guarda en el celular | Guardarlo en la cuenta, en el servidor | Lo decidiste en la spec ("se recuerda en el celular"); no necesita una columna nueva. |
| `BarrasDeGrupos` compartida con Progreso | Dos versiones | Es la misma regla (RN-004-09); así cambia en un solo lugar. |

## 6. Estrategia de pruebas

TDD como siempre: la prueba primero, verla fallar y después el código.

| Criterio | Tipo de prueba | Dónde vive |
|---|---|---|
| CA-009-03a, b, c (racha) | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-04a, b (volumen y comparación) | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-05a (días entrenados) | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-06a (8 semanas) | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-08a, b, c y regla nueva 1 (récords) | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-09a, b, c (fuerza y por defecto) y reglas nuevas 2 y 3 | Unitaria | `backend/tests/reglas/test_tablero.py` |
| CA-009-11a (6 categorías) | Unitaria (amplía la tabla de la 003) | `backend/tests/reglas/test_cuerpo.py` |
| CA-009-12a, b (IMC de hace 30 días) | Integración | `backend/tests/cuerpo/test_api_peso.py` |
| CA-009-04c, 07a, 13a y la forma de la respuesta | Integración (API con base de datos) | `backend/tests/progreso/test_api_tablero.py` |
| Cuentas ajenas, sin acceso y clave ajena en `fuerza` | Integración | `backend/tests/progreso/test_permisos.py` |
| CA-009-11b, c (posición del marcador) | Unitaria | `frontend/src/reglas/tablero.test.js` |
| CA-RNF-009-02a (sin señal, con la hora) y CA-009-09c (se recuerda) | Unitaria con almacén falso | `frontend/src/estado/tablero.test.js` |
| CA-009-17b (solo colores permitidos y contraste) | Unitaria | `frontend/src/estilos/estilos.test.js` |
| CA-009-01a, b, 15a, 16a, 17a, 18a, CA-RNF-009-03a (orden, navegación, barra inferior, tema, verde, reducir movimiento) | De punta a punta, en el navegador | `frontend/e2e/tablero.e2e.js` |
| CA-009-10a, 11d, 11e, 16b, 18b, 18c y lo visual | A mano, con las 5 skills de diseño, en Edge y WebKit a tamaño de iPhone | Bitácora de `tasks.md` |

## 7. Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| El tablero tarda: recorre todas las series de la cuenta | Baja (hoy son cientos de series) | `_filas` ya hace una sola consulta. Si un día pasa de 300 ms, se limita a 12 semanas, salvo la racha. |
| Quitar el tema claro rompe pantallas que asumían fondo blanco | Media | Se recorren todas las pantallas a mano y la prueba de colores vigila las fichas. |
| La palomita de plata, ahora verde, choca con otros usos de `--plata` | Media | Un solo cambio de nombre de ficha, buscado en todo `src/` y vigilado por la prueba de colores. |
| Las animaciones se traban en el iPhone | Baja | Solo `transform` y `opacity`; se prueba en el iPhone antes de desplegar (cierre). |
| El caché de la app muestra la versión vieja después de desplegar | Baja desde T-007-33 | La app se actualiza sola al volver a ella. |
