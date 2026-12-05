# Tasks 010 — Rutinas en texto: importar y exportar

| | |
|---|---|
| **Plan** | [plan.md](plan.md) (Aprobado el 2026-12-05) |
| **Creado** | 2026-12-05 |
| **Avance** | 11 de 12 con código. Ninguna cerrada hasta que David escriba su línea en la bitácora |

> Mismas reglas que en las demás specs:
> - **Una tarea = un commit**, en orden, con TDD: primero la prueba, verla fallar, después el código.
> - La IA entrega cada tarea con pruebas y una explicación corta; David escribe en la bitácora qué entendió. Sin esa línea, la tarea no se cierra.
> - `[D]` = la hace David a mano.
> - **Nada sube a producción** hasta que T-010-10 y T-010-11 estén en verde, junto con las cuatro revisiones automáticas.

## Fase 1 — Reglas (sin pantalla ni base de datos)

- [x] **T-010-01** Leer una línea de ejercicio, en Python y JavaScript con la misma tabla.
  - `reglas/rutina_en_texto.py` y `reglas/rutinaEnTexto.js`: `leer_linea`.
  - Cumple: RN-010-02 a 05 y 09. Hecho cuando: CA-010-01b, 01c y 03b pasan en los dos lados, más nombres con números ("Press 45 grados 4x10"), "@8" en cualquier lugar, "PC" y "4 x 12".
- [x] **T-010-02** Leer una rutina completa.
  - `leer_rutina`, `leer_dias` y `propuesta`.
  - Cumple: RN-010-01, 06, flujo 3c, RNF-010-02. Hecho cuando: CA-010-01a, 03a, 03c y 03d pasan en los dos lados, más días sin tildes ("miercoles") y un texto sin nombre.
- [x] **T-010-03** Escribir una rutina como texto.
  - `escribirRutina`, solo en JavaScript.
  - Cumple: RN-010-07, RF-010-07. Hecho cuando: CA-010-06a da el texto exacto y CA-010-07a (escribir → leer) devuelve lo mismo.

## Fase 2 — Servidor

- [x] **T-010-04** Importar una rutina.
  - `POST /api/rutinas/importar/`: lee el texto con la regla de Python, crea los ejercicios nuevos y la rutina en una transacción.
  - Cumple: RF-010-04, 05, RN-010-08. Hecho cuando: CA-010-02a, 04a, 04b y 05a pasan por la API.
- [x] **T-010-05** Bordes y permisos de importar.
  - Cumple: RNF-ACC-06, RNF-010-02, 03. Hecho cuando: repetir el pedido devuelve la misma rutina; un grupo de otra cuenta responde 400 sin crear nada; 5.001 caracteres se rechaza; un error en la línea 5 no deja ejercicios nuevos sueltos; sin acceso responde 401.

## Fase 3 — Celular

- [x] **T-010-06** Importar desde el estado del celular.
  - `importarRutina(texto, grupos)` en `estado/rutinas.js`: llama al servidor y pone al día catálogo y rutinas.
  - Cumple: RF-010-05, RNF-010-01. Hecho cuando: CA-010-08a pasa en las pruebas del estado (sin conexión, el texto se conserva).
- [x] **T-010-07** Compartir como texto, con respaldo a copiar.
  - Cumple: RF-010-06, RNF-010-01. Hecho cuando: con hoja de compartir se le pasa el texto de CA-010-06a; sin ella, o si falla, se copia y avisa "Copiado"; funciona sin conexión.

## Fase 4 — Pantallas

- [x] **T-010-08** Botones en Mis rutinas.
  - "Importar de texto" junto a "+ Nueva rutina"; "Compartir como texto" junto a "Duplicar".
  - Cumple: decisión 2, RF-010-06. Hecho cuando: los dos se ven a 375 px con 44 px de alto, y "Importar" abre la pantalla nueva.
- [x] **T-010-09** Pantalla de importar con vista previa.
  - `ImportarRutina.vue`: texto con contador, "Revisar", vista previa con récord, "Nuevo" con grupo, errores con su línea, propuesta de un toque y nombre editable si se repite.
  - Cumple: RF-010-01, 03, 04, flujos 3a a 3e, RNF-010-03. Hecho cuando: CA-010-01a, 03a, 04a y 05a se ven en el navegador; "Guardar rutina" está deshabilitado mientras quede un error; un nombre `<img src=x onerror=alert(1)>` se ve como texto.

## Fase 5 — Cierre

- [x] **T-010-10** Flujo completo en WebKit.
  - `e2e/rutinas-en-texto.e2e.js`: importar con un ejercicio nuevo, guardar, compartir y volver a importar con otro nombre.
  - Cumple: CA-010-07a de punta a punta. Hecho cuando: pasa contra la imagen de producción en el CI, junto a la prueba de modo avión.
- [x] **T-010-11** Recorrido a 375 px y revisión de diseño de la pantalla nueva.
  - Hecho cuando: todos los criterios se ven en el navegador, la pantalla respeta DESIGN.md (tema oscuro, verde solo en lo logrado, rojo solo en errores) y la consola no tiene errores.
- [ ] **T-010-12** `[D]` En tu iPhone: pegar una rutina que te hayan mandado por WhatsApp, guardarla, y compartir otra por la hoja de compartir.

## Bitácora

| Fecha | Tarea | Qué entendí / qué cambió | Quién |
|---|---|---|---|
| 2026-12-05 | T-010-11 | Recorrido a 375 px con Playwright: 0 objetivos bajo 44 px, sin desborde ni errores de consola. Revisión contra DESIGN.md con impeccable (modo Operate) y emil; taste-skill y scroll-craft no aplican a pantallas de la app. | IA |
| 2026-12-05 | T-010-10 | Prueba de flujo completo en WebKit; pasó dos veces seguidas contra la demo local. En CI corre con el trabajo «Imagen de producción». | IA |
| 2026-12-05 | T-010-09 | Pantalla de importar. Probada en el navegador a 375 px: CA-010-01a, 03a, 04a y 05a, nombre con HTML como texto, guardar abre la rutina y compartir copia el texto exacto. La lógica quedó en funciones puras con 15 pruebas, sin agregar @vue/test-utils. | IA |
| 2026-12-05 | T-010-08 | Botones en Mis rutinas; la pantalla que abre «Importar» se conecta en T-010-09. | IA |
| 2026-12-05 | T-010-07 | Con hoja se le pasa el texto; sin ella, cerrada o con error, se copia; si copiar falla, responde "fallo" y la pantalla lo dirá. Safari exige llamarla dentro del mismo toque: queda anotado para la pantalla | IA |
| 2026-12-05 | T-010-06 | CA-010-08a pasa en las pruebas del estado: sin conexión avisa y no cambia rutinas ni catálogo. Conservar el texto es de la pantalla (T-010-09) | IA |
| 2026-12-05 | T-010-05 | Las 10 pruebas de bordes pasaron a la primera: el servicio de T-010-04 ya cubría la idempotencia, el todo o nada y lo ajeno. Servidor completo: 864 pruebas en verde | IA |
| 2026-12-05 | T-010-04 | CA-010-02a, 04a, 04b y 05a pasan por la API. Cambio fuera del módulo: ErrorDeValidacion lleva una línea opcional y la respuesta 400 la incluye como "linea"; los demás errores no cambian | IA |
| 2026-12-05 | T-010-03 | CA-010-06a da el texto exacto y CA-010-07a (escribir y volver a leer) devuelve lo mismo, con todos los días, 10x100, 500 kg, 0,5 kg y peso corporal | IA |
| 2026-12-05 | T-010-02 | CA-010-01a, 03a, 03c y 03d pasan en Python y JS (51 casos por lado). Decidido al construir: el nombre puede estar en cualquier línea (la primera sin "series x reps"), y Python parte solo por saltos de línea, como JS, para que los números de línea coincidan | IA |
| 2026-12-05 | T-010-01 | CA-010-01a, 01b, 01c y 03a a 03c pasan en Python y JS con la misma tabla. Agregado al construir: el nombre pierde un separador final ("Press militar - 4x10", "Press militar: 4x10"), y la versión JS no usa "lookbehind" porque Safari lo admite solo desde iOS 16.4 | IA |
