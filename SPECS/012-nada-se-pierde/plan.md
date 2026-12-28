# Plan 012 — Nada se pierde sin aviso

| | |
|---|---|
| **Estado** | **Aprobado** por David el 2026-12-27, con los 2 huecos de la sección 9 (RN-012-14 y 15) |
| **Spec** | [spec.md](spec.md) (Aprobada el 2026-12-27) |
| **Stack** | El de siempre. Sin librerías nuevas, **sin migraciones y sin cambios en el servidor** |
| **Creado** | 2026-12-27 |

> Aquí va el **cómo técnico**. Todo se puede rastrear a un requerimiento de la spec.

## 1. Resumen técnico

1. **La corrección sin confirmar pasa a ser un dato.** Hoy vive solo en la pantalla y desaparece con ella. Ahora se guarda como `borrador` dentro de la serie, en el celular. Nunca viaja al servidor.
2. **Los envíos de una acción entran juntos a la cola, y las acciones, de a una.** Así dos toques no se mezclan.
3. **El tablero se vuelve a pedir cuando el servidor acepta el cierre de la sesión,** no solo al abrir el Inicio.
4. **En el editor solo guarda el botón.** El formulario deja de enviarse con Intro, y salir pasa por una sola puerta que pregunta si hay cambios.

## 2. Chequeo contra la constitución

| Principio | ¿Cumple? | Cómo |
|---|---|---|
| P1. La spec va primero | Sí | Cada tarea nombra sus `RF-012-xx`. |
| P2. Nada que nadie pidió | Sí | Los hallazgos de comodidad quedan fuera (spec, sección 7). |
| P3. RNF de seguridad | Sí | No cambia nada en el servidor ni en permisos. Al salir de la cuenta también se borran los borradores (RNF-ACC-04). |
| P4. Cada requerimiento tiene su prueba | Sí | Sección 6. |
| P5. Reglas de negocio solas | Sí | Serie cambiada, doble toque y cambios de la rutina son funciones puras. |
| P6. David entiende lo que se entrega | Depende de ti | Bitácora de `tasks.md`. |

## 3. Qué hay hoy y qué cambia

Todo está en `frontend/src/`.

| Archivo | Hoy | Después | Hallazgo |
|---|---|---|---|
| `datos/cola.js` | Recibe un envío a la vez | También varios juntos (`agregarVarios`), y avisa cuál aceptó el servidor (`alAceptar`) | 1, 17 |
| `estado/sesion.js` | `registrarEnOrden` mete los envíos uno por uno, y dos "Quitar" a la vez se intercalan | Una acción empieza a guardar cuando terminó la anterior | 1 |
| `estado/sesion.js` | `quitarSerie` responde cuando terminó de hablar con el servidor: con señal lenta, "Deshacer" sale tarde | Responde al instante; el envío sigue por detrás | 1 |
| `componentes/FilaDeSerie.vue` | Lo escrito vive en la pantalla | Lee y escribe el borrador de la serie | 2 |
| `sesion/modelo.js` | Confirmar valida y aplica de una vez | Validar queda aparte, para revisar todas las series antes de tocar alguna | 2 |
| `pantallas/SesionEnCurso.vue` | Un solo "Terminar" | Con series cambiadas, la lista y los dos botones; el contador dice cuántas hay | 2 |
| `pantallas/Inicio.vue` | — | El aviso de correcciones que no entraron | 2 |
| `estado/tablero.js`, `componentes/Tablero.vue` | Se pide solo al abrir el Inicio | También al aceptarse un cierre; una respuesta vieja no pisa a una nueva | 17 |
| `componentes/TarjetaDeEjercicio.vue` | Cada toque quita | Ignora el doble toque | 1 |
| `pantallas/EditorDeRutina.vue` | Intro envía el formulario; la sugerencia solo escribe el nombre; ✕ no se deshace | Solo el botón guarda; la sugerencia agrega; ✕ con "Deshacer" | 3, 4, 10 |
| `App.vue` | `ir()` cambia de pantalla sin preguntar | Pregunta si el editor tiene cambios | 15 |

## 4. Diseño

### 4.1 Por qué el tablero no cuenta la sesión

```
Hoy                                       Después
Terminar                                  Terminar
 ├─ se abre el Inicio → pide el tablero    ├─ se abre el Inicio → pide el tablero
 └─ envía el cierre ···········┐           └─ envía el cierre ···········┐
     llega la respuesta: sin ella          servidor: "aceptado" ←────────┘
     el cierre llega después                └─ pide el tablero otra vez → ya la cuenta
```

Es la causa probable: sale de leer el código. La primera tarea es una prueba que lo reproduzca. Si no falla por esto, se busca la causa antes de cambiar nada.

### 4.2 Borradores (RF-012-01 a 04)

- **Forma:** `serie.borrador = { peso, reps, tiempo, distancia }`, tal como se escribió, o ausente. Va dentro de la sesión guardada en el celular, así que sobrevive a recargar sin cambiar la versión del almacén. Una sesión de antes no lo trae, y eso significa "sin cambios" (RNF-012-04).
- **No viaja:** `datos/operaciones.js` arma cada envío campo por campo; el borrador no está en la lista.
- **Se guarda en cada cambio,** igual que ya se guarda al confirmar. Sin esperas: cerrar la app justo después de tocar + no pierde nada.
- **Funciones puras** en `sesion/borradores.js`:

| Función | Regla |
|---|---|
| `escribir(serie, valores)` | Guarda el borrador, o lo quita si es igual a lo guardado (RN-012-01) |
| `esCambiada(serie)` | Confirmada y con borrador (RN-012-01) |
| `seriesCambiadas(sesion)` | La lista para el aviso: ejercicio, número, valor de antes y nuevo (RN-012-04) |

- Comparar entiende la coma y "1:30": 53,5 es igual a 53.5, y 1:30 es igual a 90 s.
- **Terminar con cambios** (`confirmarCambiosYTerminar`): valida todas las series, el nombre y la nota; solo si todo es válido confirma, sube récords, encola las series y después el cierre, todo con la misma hora. El servidor acepta una serie con hora igual a la del cierre.
- **Cierre a las 2 horas:** `cerrarSiVencio` guarda en el celular la lista de correcciones que no entraron. El Inicio la muestra hasta que la cierro. Va aparte del aviso de sincronización, que se borra solo al enviar.

### 4.3 Quitar sin sorpresas (RF-012-05, RF-012-10, RNF-012-01)

- `reglas/toques.js`: `crearGuardaDeToques({ duracion: 500 })` dice si un toque cuenta. Recibe el reloj desde fuera, para probarla sin esperar. La usan la tarjeta del ejercicio y el editor.
- La guarda protege del dedo; el orden de la cola protege el dato. Son independientes: si dos acciones llegan a la vez, igual se guardan bien.
- "Deshacer" en el editor es una copia del ejercicio y su lugar, durante 5 segundos. Si en ese tiempo vuelvo a agregar el mismo ejercicio, "Deshacer" desaparece, para no repetirlo.

### 4.4 Editor de rutinas (RF-012-07 a 11)

- **Guardar:** "Guardar rutina" pasa a ser un botón normal y el formulario ya no se envía. Intro en un campo cierra el teclado; en el buscador, además, agrega si el nombre es exacto. Intro sobre un botón enfocado lo sigue activando, para quien usa teclado.
- **Buscador:** es la misma pieza que usa la sesión en curso. El cambio va en el editor, no en la pieza, y así la sesión sigue igual (spec, sección 7).
- **Cambios sin guardar:** `huellaDeRutina(formulario)` en `reglas/rutinas.js` resume nombre, días en orden, ejercicios y valores. Se toma al abrir, con la subida por récord ya puesta, y se compara al salir (RN-012-13). Ordenar los días importa: quitar y volver a poner el lunes no es un cambio.
- **Salir:** `navegacion/salida.js` guarda si hay cambios y a dónde iba. Todas las salidas pasan ya por `ir()` en `App.vue`: Atrás, la barra y la franja. Guardar bien no pregunta.
- **La pregunta** es una ventana encima (`<dialog>` del navegador), porque la barra se puede tocar desde cualquier altura de la pantalla y un aviso dentro del formulario no se vería.

### 4.5 Contratos

Ninguna operación del servidor cambia, ni en lo que recibe ni en lo que devuelve.

## 5. Decisiones técnicas

| Decisión | Alternativas | Por qué esta |
|---|---|---|
| El borrador va dentro de la serie | Una lista aparte por id de serie | Quitar, deshacer y renumerar ya mueven la serie completa: el borrador la sigue sin código extra |
| Pedir el tablero otra vez al aceptarse el cierre | Esperar el cierre antes de mostrar el Inicio | Terminar sigue siendo instantáneo, y sin señal también funciona cuando el envío llega más tarde |
| Una fila de acciones y envíos en bloque | Solo ignorar el doble toque | El doble toque es un caso; la mezcla puede pasar con cualquier par de acciones rápidas |
| Probar las pantallas con Playwright | Agregar una librería para probar componentes | Ya está montado, corre en WebKit como el iPhone y no suma dependencias |

## 6. Estrategia de pruebas

| Criterios | Tipo | Dónde |
|---|---|---|
| RN-012-01, 03, 04; CA-012-01b, 03e | Unitaria | `sesion/borradores.test.js` |
| RN-012-07 | Unitaria | `reglas/toques.test.js` |
| RN-012-13; CA-012-11b | Unitaria | `reglas/rutinas.test.js` |
| CA-012-02a, 02b, 03a, 03b, 03c, 04a, 04b, RNF | Estado del celular con servidor falso | `estado/sesion.test.js` |
| CA-012-05c, con señal y sin ella | Estado del celular | `estado/sesion.test.js`, `datos/cola.test.js` |
| CA-012-06a, 06b; respuesta vieja que llega tarde | Estado del celular | `estado/tablero.test.js` |
| CA-012-01a, 03a, 03d, 05a, 05b, 06a | Flujo completo en WebKit | `e2e/nada-se-pierde.e2e.js` |
| CA-012-07a, 07b, 07c, 08a, 08b, 09a, 09b, 10a, 11a, 11b | Flujo completo en WebKit | `e2e/editor-de-rutinas.e2e.js` |
| Intro y "Quitar" con el teclado y el dedo de verdad | Prueba de David en su iPhone | Bitácora |
| Todo junto | `/probar-web` con novato y desconfiado | Reporte aparte |

En CA-012-06a la demora de 2 segundos se pone antes de que cada petición llegue al servidor.

## 7. Riesgos

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| Cambiar la cola rompe el registro sin señal, que hoy funciona | Media | Las pruebas de la 006 y la 008, y la de modo avión en WebKit, deben seguir en verde sin tocarlas |
| Las pruebas de flujo de antes usan el editor o "Terminar" como eran | Media | Se corren completas en cada PR; si una cambia, el PR dice qué criterio de la 012 lo pide |
| El tablero se anima dos veces al terminar | Media | Al refrescar no vuelve la silueta; se revisa en el recorrido a 375 px |
| Guardar en cada toque de + hace lenta la sesión | Baja | Es el mismo guardado de hoy al confirmar; se prueba con 10 ejercicios de 10 series |
| Intro del iPhone no se porta como en la prueba | Media | Por eso está en tu lista |

## 8. Orden de construcción

Cada tarea empieza con su prueba en rojo.

**PR 1 — Que no se pierda lo entrenado** (hallazgos 1, 2 y 17)
1. Cola: envíos en bloque, acciones de a una y aviso de aceptado.
2. Quitar: respuesta al instante y guarda de doble toque.
3. Tablero: reproducir la falla y refrescar al aceptarse el cierre.
4. Borradores: reglas, guardado y fila de la serie.
5. Terminar con cambios y cierre a las 2 horas.
6. Flujo completo en WebKit.

**PR 2 — Armar rutinas sin trampas** (hallazgos 3, 4, 10 y 15)
7. Solo el botón guarda; Intro y texto sin agregar.
8. La sugerencia agrega.
9. ✕ con guarda y "Deshacer".
10. Pregunta al salir.
11. Flujo completo en WebKit.

**Cierre:** tu prueba en el iPhone y repetir `/probar-web`. Los dos PR se pueden desplegar por separado, y volver atrás no toca datos.

## 9. Dos huecos de la spec para decidir

Salieron al leer el código. **Aprobados por David el 2026-12-27:** quedaron en la spec como RN-012-14 (caso 1) y RN-012-15 (caso 2).

| # | Qué pasa | Propuesta |
|---|---|---|
| 1 | La app se queda **abierta** más de 2 horas y toco "Terminar" con una serie cambiada. El servidor rechaza cualquier serie con hora posterior a las 2 horas, así que "Confirmar cambios y terminar" fallaría | Se trata como el cierre solo: quedan los valores confirmados y el aviso dice qué corrección no entró (RN-012-06) |
| 2 | En el editor vuelvo a escribir un ejercicio que **ya está** en la rutina. Al guardar, RN-012-11 diría "no está en la rutina", y sería mentira | Al tocarlo, sale "Ese ejercicio ya está en la rutina" y el buscador se vacía. Si solo quedó escrito, no impide guardar |
