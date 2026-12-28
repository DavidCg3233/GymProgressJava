# Tasks 012 — Nada se pierde sin aviso

| | |
|---|---|
| **Plan** | [plan.md](plan.md) (Aprobado el 2026-12-27) |
| **Creado** | 2026-12-27 |
| **Avance** | 14 de 15 (PR 1 y PR 2 publicados el 2026-12-28). Falta la prueba en el iPhone. Ninguna cerrada hasta que David escriba su línea en la bitácora |

> Mismas reglas que en las demás specs:
> - **Una tarea = un commit**, en orden, con TDD: primero la prueba, verla fallar, después el código.
> - La IA entrega cada tarea con pruebas y una explicación corta; David escribe en la bitácora qué entendió. Sin esa línea, la tarea no se cierra.
> - `[D]` = la hace David a mano.
> - Todo es de pantalla: ni servidor ni migraciones.
> - **Nada sube a producción** sin las cuatro revisiones automáticas en verde y el visto bueno de David.

## PR 1 — Que no se pierda lo entrenado (hallazgos 1, 2 y 17)

- [x] **T-012-01** La cola recibe varios envíos juntos y avisa cuál aceptó el servidor.
  - `agregarVarios` y `alAceptar` en `datos/cola.js`. Las acciones de `estado/sesion.js` se guardan de a una, en orden.
  - Cumple: RNF-012-01. Hecho cuando: CA-012-05c pasa con señal y sin ella, y las pruebas de la 006 y la 008 siguen en verde sin tocarlas.
- [x] **T-012-02** "Quitar" responde al instante y no cuenta el doble toque.
  - `reglas/toques.js`; `quitarSerie` no espera al servidor para ofrecer "Deshacer"; la guarda en `TarjetaDeEjercicio.vue`.
  - Cumple: RF-012-05, RN-012-07. Hecho cuando: la guarda pasa sus casos (0,2 s y 1 s) y "Deshacer" aparece aunque el servidor no haya respondido.
- [x] **T-012-03** El tablero cuenta la sesión recién terminada.
  - Primero, la prueba que reproduce la falla. Después, pedir el tablero cuando el servidor acepta el cierre; una respuesta vieja no pisa a una nueva.
  - Cumple: RF-012-06, RN-012-08. Hecho cuando: CA-012-06a y 06b pasan en las pruebas del estado.
- [x] **T-012-04** Reglas del borrador.
  - `sesion/borradores.js`: `escribir`, `esCambiada`, `seriesCambiadas`. Validar una serie queda aparte de confirmarla en `sesion/modelo.js`.
  - Cumple: RN-012-01, 03, 04. Hecho cuando: CA-012-01b y 03e pasan como reglas puras.
- [x] **T-012-05** Lo escrito se conserva.
  - `escribirSerie` en `estado/sesion.js`; `FilaDeSerie.vue` lee y escribe el borrador; el contador dice cuántas cambiadas hay.
  - Cumple: RF-012-01, 02, RN-012-02, 03, RNF-012-02, 04. Hecho cuando: CA-012-02a, 02b y RNF pasan en las pruebas del estado, y el borrador nunca viaja al servidor.
- [x] **T-012-06** Terminar con series cambiadas.
  - `confirmarCambiosYTerminar` (todo o nada) y el aviso con sus dos botones en `SesionEnCurso.vue`.
  - Cumple: RF-012-03, RN-012-04, 05, RNF-012-03. Hecho cuando: CA-012-03a, 03b y 03c pasan en las pruebas del estado.
- [x] **T-012-07** Cierre a las 2 horas con aviso.
  - `cerrarSiVencio` y "Terminar" después de las 2 horas (RN-012-14) guardan qué corrección no entró; el Inicio la muestra hasta cerrarla.
  - Cumple: RF-012-04, RN-012-06, 14. Hecho cuando: CA-012-04a y 04b pasan en las pruebas del estado.
- [x] **T-012-08** Flujo completo en WebKit y recorrido a 375 px.
  - `e2e/nada-se-pierde.e2e.js` contra la imagen de producción.
  - Hecho cuando: CA-012-01a, 03a, 03d, 05a, 05b y 06a pasan, las pruebas de antes siguen en verde y las pantallas respetan DESIGN.md.

## PR 2 — Armar rutinas sin trampas (hallazgos 3, 4, 10 y 15)

- [x] **T-012-09** Solo "Guardar rutina" guarda.
  - Cumple: RF-012-07, 09, RN-012-09, 11, 15. Hecho cuando: CA-012-07a, 07b, 07c, 09a y 09b pasan en WebKit.
- [x] **T-012-10** Tocar una sugerencia agrega el ejercicio.
  - Cumple: RF-012-08, RN-012-10. Hecho cuando: CA-012-08a y 08b pasan en WebKit.
- [x] **T-012-11** ✕ sin doble toque y con "Deshacer".
  - Cumple: RF-012-10, RN-012-07, 12. Hecho cuando: CA-012-10a pasa en WebKit.
- [x] **T-012-12** Preguntar antes de salir con cambios.
  - `huellaDeRutina` en `reglas/rutinas.js`, `navegacion/salida.js` y la ventana de confirmación.
  - Cumple: RF-012-11, RN-012-13. Hecho cuando: CA-012-11a y 11b pasan.
- [x] **T-012-13** Flujo completo y recorrido a 375 px del editor.
  - Hecho cuando: `e2e/editor-de-rutinas.e2e.js` pasa contra la imagen de producción junto a todas las demás.

## Cierre

- [ ] **T-012-14** `[D]` En tu iPhone: Intro en el buscador del editor, doble toque en "Quitar", y corregir una serie sin confirmar y terminar.
- [x] **T-012-15** Repetir `/probar-web` con novato y desconfiado.

## Bitácora

| Fecha | Tarea | Qué entendí / qué cambió | Quién |
|---|---|---|---|
| 2026-12-28 | T-012-15 | Novato y desconfiado cumplieron su meta: 15 hallazgos nuevos, ninguno alto. Los que incumplen un requisito son B-04 a B-09 en `SPECS/issues.md`. Nadie usó «Deshacer» ni entrenó sin señal: eso lo cubren las pruebas automáticas y T-012-14. | IA |
| 2026-12-28 | Entrega | PR 1 y PR 2 fusionados y publicados con el visto bueno de David. | IA |
| 2026-12-28 | T-012-13 | Los 9 criterios del editor pasan en WebKit contra la imagen de producción. El recorrido a 375 px mostró que WebKit estiraba la pregunta a toda la pantalla; ahora la prueba también mide su alto. La prueba de importar (spec 010) fallaba según la hora y se arregló. | IA |
| 2026-12-28 | T-012-12 | CA-012-11a y 11b pasan. Atrás, la barra y la franja pasan por la misma pregunta. Subir un peso por mi récord no cuenta como cambio mío, porque se compara con lo que se vio al abrir. | IA |
| 2026-12-28 | T-012-11 | CA-012-10a pasa. «Deshacer» flota sobre la barra: en una rutina larga, debajo de la lista no se vería. | IA |
| 2026-12-28 | T-012-10 | CA-012-08a y 08b pasan. Al tocar una sugerencia se cierra el teclado, para ver lo que entró. | IA |
| 2026-12-28 | T-012-09 | CA-012-07a a 07c, 09a y 09b pasan. El formulario ya no se envía: guarda solo el botón. | IA |
| 2026-12-28 | T-012-02 | CA-012-05a falló en Linux y con razón: entre los dos toques aparecía «Enviando…», la pantalla bajaba y el segundo toque caía en el «−» del peso (41 pasó a 40,5). Ahora la lista completa no responde durante 0,5 s; «Deshacer» sí. RN-012-07 ampliada. La limpieza de las pruebas termina primero la sesión en curso, porque el servidor no deja borrarla. | IA |
| 2026-12-27 | T-012-08 | Las pruebas de antes y las 5 nuevas pasan en WebKit contra la imagen de producción. Dos hallazgos: CA-011-05b mostró una serie confirmada que nunca llegaba al servidor (B-03, ver T-012-05), y el recorrido a 375 px mostró el Inicio desplazado 150 px, con el encabezado tapando el aviso. Al terminar, el Inicio ahora se ve desde arriba. | IA |
| 2026-12-27 | T-012-07 | CA-012-04a y 04b pasan. El aviso va aparte de `estado.aviso`, que se borra al sincronizar, y sobrevive a cerrar la app. | IA |
| 2026-12-27 | T-012-06 | CA-012-03a, 03b y 03c pasan. Las series y el cierre llevan la misma hora, porque el servidor rechaza una serie posterior al cierre. | IA |
| 2026-12-27 | T-012-05 | CA-012-02a y 02b pasan. Aprendido al construir: la pantalla y la cola se guardaban en dos escrituras; si la app se cerraba en medio, la serie se veía confirmada y no se enviaba. Ahora es una sola, y la prueba corta el guardado en cada punto. | IA |
| 2026-12-27 | T-012-04 | CA-012-01b y 03e pasan como reglas puras. «53,0» y «1:30» cuentan como el mismo valor que 53 y 90 s. | IA |
| 2026-12-27 | T-012-03 | CA-012-06a y 06b pasan. Causa de B-02: el Inicio pedía el tablero antes de que el cierre llegara al servidor. También se descarta una respuesta que llega después de salir de la cuenta. | IA |
| 2026-12-27 | T-012-02 | La guarda pasa sus casos (0,2 s y 1 s). «Deshacer» solo aparecía cuando respondía el servidor; ahora sale al instante. | IA |
| 2026-12-27 | T-012-01 | CA-012-05c pasa con señal y sin ella. Los envíos de una acción entran seguidos a la cola: nada de otra acción queda en medio. | IA |
