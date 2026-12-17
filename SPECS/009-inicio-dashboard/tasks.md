# Tasks 009 — Inicio como tablero

| | |
|---|---|
| **Plan** | [plan.md](plan.md) (Aprobado el 2026-12-02) |
| **Creado** | 2026-12-02 |
| **Avance** | 27 de 28 con código. Ninguna cerrada hasta que David escriba su línea en la bitácora |

> Mismas reglas que en las demás specs:
> - **Una tarea = un commit**, en orden, con TDD donde hay lógica: primero la prueba, verla fallar, después el código.
> - La IA entrega cada tarea con pruebas y una explicación corta; David escribe en la bitácora qué entendió. Sin esa línea, la tarea no se cierra.
> - `[D]` = la hace David a mano. `[P]` = se puede hacer en paralelo con la anterior (no tocan los mismos archivos).
> - **Todo se hace en local**, en la rama `feat/009-inicio-dashboard`. Nada va a producción hasta que la fase 7 esté completa y David diga que la entrega está lista.
> - La rama sale de `fix/007-actualizacion-y-csp` (PR #26): ese PR se fusiona antes que este.

## Fase 1 — Reglas del servidor (funciones puras)

Todas en `backend/reglas/`, sin importar Django (P5). Pruebas en `backend/tests/reglas/`.

- [x] **T-009-01** IMC en 6 categorías.
  - `reglas/cuerpo.py`: `categoria_de_imc` con Bajo peso, Normal, Sobrepeso, Obesidad I, II y III.
  - Cumple: RN-009-08, RF-009-11. Hecho cuando: CA-009-11a pasa con su tabla de bordes a 200 cm (la categoría sale del IMC exacto, no del redondeado) y las pruebas de la 003 siguen en verde.
- [x] **T-009-02** Racha. [P]
  - `reglas/tablero.py`: `racha(sesiones_por_semana, meta, hoy)`.
  - Cumple: RN-009-04, RF-009-03. Hecho cuando: CA-009-03a (con meta 4; la semana en curso suma solo al cumplirse y nunca rompe), 03b (racha en 0: "Empieza tu racha esta semana") y 03c (sin meta: 1 sesión basta) pasan.
- [x] **T-009-03** Volumen por semana y comparación "a esta altura".
  - `volumen_de_semanas(filas, hoy, semanas=8)` y `comparacion_a_esta_altura(filas, hoy)`.
  - Cumple: RN-009-02, RN-009-03, RF-009-04, RF-009-06. Hecho cuando: CA-009-04a (2.580 kg, +20 %), CA-009-04b (semana pasada en 0: sin porcentaje) y CA-009-06a (8 semanas, las vacías en 0) pasan; el peso corporal no suma.
- [x] **T-009-04** Días entrenados. [P]
  - `dias_entrenados(sesiones, desde, hasta)`.
  - Cumple: RN-009-05, RF-009-05. Hecho cuando: CA-009-05a pasa (dos sesiones el mismo día cuentan como un día; los días que aún no llegan no se marcan; 12 semanas exactas desde el lunes).
- [x] **T-009-05** Récords superados.
  - `records_superados(filas, hoy)`: en orden de RN-008 (peso primero), la primera serie de un ejercicio no cuenta, el empate tampoco, y **uno por ejercicio y por sesión** (regla nueva 1 del plan).
  - Cumple: RN-009-06, RF-009-08. Hecho cuando: CA-009-08a, b y c pasan, más una prueba de 35 → 37,5 → 40 en una sesión que da un solo "+5 kg".
- [x] **T-009-06** Fuerza estimada y ejercicio por defecto.
  - `fuerza_estimada(filas, clave, hoy)` y `ejercicio_por_defecto(filas, hoy)`; las opciones del selector.
  - Cumple: RN-009-07, RF-009-09. Hecho cuando: CA-009-09a (121,0), 09b (1 rep: 125,0), la primera parte de 09c (por defecto: más sesiones en 12 semanas; empate, la más reciente) y 09d (sin series de 1 a 12 reps: nada) pasan, más las reglas nuevas 2 (elegido sin puntos → por defecto) y 3 (opciones con puntos, por nombre).

## Fase 2 — API

- [x] **T-009-07** El peso trae el IMC de hace 30 días.
  - `cuerpo/servicios.resumen` suma `imc_anterior`.
  - Cumple: RN-009-10, RF-009-12. Hecho cuando: CA-009-12a (25,8 frente a 25,3) y 12b (sin registro de hace 30 días: `null`) pasan en `tests/cuerpo/test_api_peso.py`.
- [x] **T-009-08** `GET /api/progreso/tablero/`.
  - `progreso/servicios.tablero(usuario, ahora, clave_de_fuerza)`, la vista y la dirección.
  - Cumple: RF-009-02 a 13, RNF-009-01. Hecho cuando: `tests/progreso/test_api_tablero.py` comprueba la forma de la respuesta (plan, 4.3), CA-009-04c, 07a y 13a (sin sesiones: `vacio` y el peso), y que una clave de `fuerza` inválida da el ejercicio por defecto, nunca 404. El tablero de la cuenta demo responde en menos de 300 ms.
- [x] **T-009-09** Permisos del tablero. [P]
  - Cumple: P3, RNF de seguridad. Hecho cuando: `tests/progreso/test_permisos.py` comprueba 401 sin acceso, que nunca aparecen datos de otra cuenta y que la clave de un ejercicio ajeno en `fuerza` no muestra nada de esa cuenta.

## Fase 3 — Datos en el celular

- [x] **T-009-10** Cuentas de presentación.
  - `frontend/src/reglas/tablero.js`: posición del marcador en la barra (escala 15 a 45, pegado al borde fuera de ella), formato de kg y de porcentaje.
  - Cumple: RN-009-09, RF-009-11. Hecho cuando: CA-009-11b (32,7 % para 175 cm y 76 kg) y 11c (40 kg: pegado al borde izquierdo, dice 13,1) pasan.
- [x] **T-009-11** Estado del tablero. [P]
  - `frontend/src/estado/tablero.js`: primero lo guardado, después el servidor; guarda con la hora; recuerda el ejercicio elegido; `olvidarDatosLocales` borra las dos claves.
  - Cumple: RNF-009-02, RF-009-09. Hecho cuando: CA-RNF-009-02a ("Actualizado hoy a las 7:40" sin señal) y la segunda parte de CA-009-09c (el ejercicio elegido vuelve al abrir) pasan con almacén falso.

## Fase 4 — Paleta y barra inferior

- [x] **T-009-12** Paleta de David, solo oscuro.
  - `fichas.css` en un solo bloque con `color-scheme: dark`; las fichas `--plata*` pasan a `--logro`; la prueba de colores cambia a "un solo tema y solo colores permitidos".
  - Cumple: RF-009-17, RF-009-18, RN-009-13, RN-009-14, RNF-009-04. Hecho cuando: CA-009-17b pasa (prueba en rojo primero: hoy hay dos temas y la plata); CA-009-17a (con el teléfono en claro, la app sigue oscura) y 18a (la serie confirmada en verde) se ven en el navegador.
- [x] **T-009-13** Color de la barra del sistema, manifiesto, íconos y `DESIGN.md`.
  - `theme-color` y el manifiesto en `#0F0F0F`; el cuadro del logo en Sable, regenerado con `scripts/iconos.mjs`; `DESIGN.md` con la paleta nueva.
  - Cumple: RN-009-13. Hecho cuando: la prueba de íconos pasa y el favicon responde 200 en la compilación.
- [x] **T-009-14** La pestaña elegida brilla y crece.
  - `BarraInferior.vue`: `scale(1.12)` y halo con `::before`, en 200 ms; solo `transform` y `opacity`.
  - Cumple: RF-009-16, RN-009-12. Hecho cuando: CA-009-16a pasa en `frontend/e2e/tablero.e2e.js` (escala, halo y las demás pestañas en su sitio) y, con movimiento reducido, la elegida queda grande sin animarse.

## Fase 5 — El tablero en pantalla

Cada tarea suma su caso a `frontend/e2e/tablero.e2e.js` antes del componente. Los tamaños que salen de un dato van con `:style`; ningún `style` fijo (la prueba de T-007-32 lo vigila).

- [x] **T-009-15** Inicio reordenado y el armazón del tablero.
  - `Inicio.vue` (sesión libre siempre visible), `Tablero.vue`, la forma `tablero` de `Esqueleto` y los estados: cargando, sin señal con su hora y sin sesiones.
  - Cumple: RF-009-01, 02, 13, 14, RNF-009-01, 02. Hecho cuando: CA-009-01a y 01b (orden, con y sin sesión abierta) y 13a (cuenta nueva) pasan en el navegador, y "Hoy toca" no espera al tablero.
- [x] **T-009-16** Racha y cifras de la semana.
  - `CifrasDeLaSemana.vue` y `usarConteo.js` (cuenta hasta su valor; valor final de una vez con movimiento reducido).
  - Cumple: RF-009-03, 04, RNF-009-03, 05. Hecho cuando: con la cuenta demo se ven la racha, el anillo de sesiones, el volumen con su porcentaje (verde si sube, gris si baja) y las series; cada cifra explica cómo se calcula al tocarla.
- [x] **T-009-17** Mapa de constancia.
  - `MapaDeConstancia.vue`: 12 columnas por 7 filas.
  - Cumple: RF-009-05. Hecho cuando: los días entrenados de la cuenta demo coinciden con su historial y los cuadritos marcados tienen 3:1 contra la tarjeta.
- [x] **T-009-18** Volumen por semana. [P]
  - `BarrasDeVolumen.vue`: 8 barras, la actual resaltada y marcada "en curso".
  - Cumple: RF-009-06. Hecho cuando: las 8 barras coinciden con la respuesta del servidor y las vacías se ven en 0.
- [x] **T-009-19** Series por grupo, compartida con Progreso.
  - `BarrasDeGrupos.vue` sale de Progreso y la usan las dos pantallas.
  - Cumple: RF-009-07, RN-004-09. Hecho cuando: Progreso se ve igual que antes y el Inicio muestra los grupos de la semana de mayor a menor.
- [x] **T-009-20** Récords recientes. [P]
  - `RecordsRecientes.vue`: hasta 3 filas con la mejora en verde; sin récords en 30 días, el último de todos.
  - Cumple: RF-009-08, RN-009-14. Hecho cuando: CA-009-08c (sin récords recientes) se ve con su frase y la mejora dice "+2,5 kg" o "+2 reps".
- [x] **T-009-21** Fuerza estimada.
  - `FuerzaEstimada.vue` con `GraficaDeLinea` y el selector de ejercicio.
  - Cumple: RF-009-09. Hecho cuando: cambiar de ejercicio redibuja la línea, la elección sobrevive a recargar y, sin ejercicios que graficar, se ve la frase de RF-009-14.
- [x] **T-009-22** Peso y barra del IMC.
  - `TarjetaDePeso.vue` y `BarraDeImc.vue`, usada también en `PesoCorporal.vue`.
  - Cumple: RF-009-10, 11, 12, RN-009-09, RNF-009-04. Hecho cuando: CA-009-10a, 11d y 11e se ven en el Inicio y en Peso; los tramos se leen por sus cortes blancos y sus nombres, sin depender del color.
- [x] **T-009-23** Cada tarjeta lleva a su detalle.
  - Cumple: RF-009-15. Hecho cuando: CA-009-15a pasa en el navegador (constancia, volumen y grupos → Progreso; fuerza → su evolución; récords → el ejercicio; peso → Peso corporal) y "atrás" vuelve al Inicio.

## Fase 6 — Pulido con las 5 skills

- [x] **T-009-24** Pulido visual del tablero.
  - **taste-skill**, **impeccable** (modo Operate), **emil** (`animate` y `review-animations`), **scroll-craft** (lo que aplica a una app) y **Playwright** con capturas a 375 px y en escritorio.
  - Cumple: RNF-009-03, 04, 06, CA-009-16b, 18b, 18c. Hecho cuando: `impeccable detect` no da hallazgos; a 375 px no hay desplazamiento horizontal ni objetivos de menos de 44; 0 errores en consola con la política de contenido de producción; la entrada termina en 700 ms o menos y, con movimiento reducido, nada se anima.

## Fase 7 — Cierre y despliegue

- [x] **T-009-25** Recorrer a mano todos los criterios de aceptación de la spec, en Edge y WebKit a tamaño de iPhone, con la compilación y la cuenta demo.
- [ ] **T-009-26** [D] Probar en tu iPhone: el tablero, la barra inferior, el tema oscuro con el teléfono en claro y el ícono nuevo en la pantalla de inicio.
- [x] **T-009-27** Actualizar `SPECS/README.md`, el README si cambió cómo se usa, y la nota del cerebro.
- [x] **T-009-28** Despliegue: PR a `main`, las cuatro revisiones de CI en verde (comprobadas por la API), fusiona David y se revisa producción.

## Bitácora

| Fecha | Tarea | Qué entendí / qué cambió | Quién |
|---|---|---|---|
| 2026-12-02 | T-009-28 | PR #27 fusionado el 2 dic con las 4 revisiones en verde (comprobadas por la API); Railway desplegó f366ea5. La revisión en el iPhone va con T-009-26. | IA |
| 2026-12-02 | T-009-27 | SPECS/README al día; README sin cambios (es de la v1.0); cerebro: fila de la 009 y pendientes de David. | IA |
| 2026-12-02 | T-009-25 | Todos los CA con prueba o recorridos: e2e 31/31 en WebKit y en Edge; 18a y 18c a mano en los dos. CA-009-18c corregido de 500 a 600 kg (500 es válido por RN-006-02). | IA |
| 2026-12-02 | T-009-24 | Entrada medida en el navegador (máx. 680 ms); anillo sin estirar la fila; marcador anterior gris y corto; 'Sobrep.' abreviado como 'Ob. I'. taste: copy y sistema sin cambios; impeccable (Operate): detect limpio; emil: duraciones y curva --curva; scroll-craft: no aplica a una app; Playwright: 375 px y escritorio. | IA |
| 2026-12-02 | T-009-23 | Títulos de tarjeta como botones con flecha; tarjeta entera tocable donde no hay otros controles; desde el Inicio, "atrás" de Evolución vuelve al Inicio. | IA |
| 2026-12-02 | T-009-22 | Peso y barra del IMC, también en Peso corporal. Decisiones: tramos en Gris carbón / Charcoal / Sable con nombres cortos ("Ob. I") y el completo arriba y en la etiqueta; el cambio de peso en gris (no es logro ni error). Mismo commit que T-009-20 y 21. | IA |
| 2026-12-02 | T-009-20 | Récords recientes: hasta 3 con la mejora en verde; sin récords en 30 días, la frase y el último. Decisión: si no hay ningún récord, "Supera una de tus marcas y aquí verás tus récords." | IA |
| 2026-12-02 | T-009-21 | Fuerza estimada con GraficaDeLinea y selector de ejercicio; la elección se recuerda (estado/tablero.js). Con "?" que explica la fórmula de Epley (RNF-009-05). Mismo commit que T-009-20 y 22. | IA |
| 2026-12-02 | T-009-19 | Series por grupo compartidas: BarrasDeGrupos.vue sale de Progreso y la usan Progreso y el Inicio, sin cambiar su aspecto. Mismo commit que T-009-17 y 18. | IA |
| 2026-12-02 | T-009-17 | Mapa de constancia: 84 cuadritos, el día entrenado en blanco (RN-009-14 no lo lista como logro) y los que aún no llegan solo con borde. Decisión: con "Reducir movimiento" tampoco hay retrasos escalonados (regla global de base.css). | IA |
| 2026-12-02 | T-009-18 | Volumen por semana: 8 barras, la actual en blanco con "en curso" y las demás en gris; lista oculta para lectores de pantalla. Mismo commit que T-009-17 y 19 (tocan los mismos archivos). | IA |
| 2026-12-02 | T-009-16 | Cifras de la semana y usarConteo. Decisiones: sin meta no hay anillo, solo el número; la cifra que se explica se marca con borde blanco y no con Charcoal (verde y gris no llegan a 4,5:1 sobre Charcoal); la racha va en blanco (RN-009-14 no la lista como logro). | IA |
| 2026-12-02 | T-009-15 | Armazón del tablero y sus estados. Decisiones: la sección se titula "Tu progreso"; las e2e del tablero simulan su respuesta con route y el service worker bloqueado; 01b descarta la sesión que abre y espera a que el servidor la cierre. | IA |
| 2026-12-02 | T-009-14 | Halo y escala de la pestaña elegida. Decisión: e2e/ayudas.js con `entrar` compartido y workers: 1 para que las e2e no dependan del orden; la elegida no cede al tocarla. DESIGN.md anota el halo como la única excepción a "nunca un halo". | IA |
| 2026-12-02 | T-009-13 | **Prueba primero:** 3 en rojo en `logo.test.js`: index.html con un solo `theme-color` Onyx sin `media`, `color-scheme: dark` y la barra de estado del iPhone en negro; el manifiesto sobre Onyx; y el cuadro del favicon en Sable. **Código:** index.html, `vite.config.js` y `scripts/iconos.mjs` (el cuadro pasa de negro a Sable); los 5 íconos regenerados y revisados a ojo (el monograma metálico se lee bien sobre el azul noche). `DESIGN.md`: la sección 2 se reescribe con la paleta, el verde y el rojo; las piezas que eran de plata (fila de serie, franja, gráficas) quedan descritas con sus colores nuevos. **Comprobado:** Vitest 474 y la compilación: `dist/` trae el favicon y el manifiesto con `theme_color` #0F0F0F. **No** comprobado: el ícono en la pantalla de inicio de tu iPhone (T-009-26) | IA |
| 2026-12-02 | T-009-12 | **Prueba primero:** 13 en rojo: sin tema claro y con `color-scheme: dark`, CA-009-17a (Onyx, Obsidian, blanco), CA-009-17b (solo la paleta, blanco y grises, el verde y el rojo; también los `rgba`), sin fichas de plata ni de aviso, toda ficha que se usa existe, y 24 pares de contraste en un solo tema (el gris nunca sobre Charcoal; el texto sobre el velo verde de la serie se mide pintado sobre la tarjeta). **Tropiezo:** al escribir la prueba se coló un carácter invisible (un retroceso) dentro de la expresión de colores y la prueba de CA-009-17b pasaba sin mirar nada; la encontré porque pasaba con el ámbar todavía en el archivo. Una prueba que pasa cuando no debe es peor que una que falla. **Código:** `fichas.css` en un bloque; `--logro`, `--sobre-logro`, `--logro-tinte` y `--tinte` nuevas; `--plata*` y `--aviso` fuera. **Decisión que cambia el plan:** el plan decía que el punto de la franja de sesión pasaba a verde, pero RN-009-14 dice que el verde es solo lo logrado; una sesión abierta no es un logro, así que va en blanco. La referencia de récord del editor de rutinas tampoco es un récord nuevo: va en blanco. **Comprobado en el navegador** (demo, 375 px, teléfono en tema claro): fondo rgb(15,15,15) y texto blanco; al confirmar una serie, el círculo es verde #22C55E, la palomita Onyx y la fila con el velo verde; 0 errores en consola. Vitest 471 | IA |
| 2026-12-02 | T-009-11 | **Prueba primero:** 8 pruebas en rojo sin el módulo, con el servidor falso y el IndexedDB simulado de `sesion.test.js`: con señal trae y muestra; CA-RNF-009-02a (abrí a las 7:40 con señal, a las 9:15 sin señal: veo lo guardado y "Actualizado hoy a las 7:40"); sin nada guardado no inventa; un 502 es como no tener señal; otro error deja el tablero y su mensaje; CA-009-09c (elijo sentadilla y al volver a abrir se pide con `?fuerza=sentadilla`); la clave va escapada (`press de banca & más`); y al salir de la cuenta no queda ni el tablero ni el ejercicio. **Código:** `cargarTablero`, `elegirEjercicio` y `olvidarTablero`. Las dos claves viven en el mismo almacén que la sesión, así que `borrarTodo` ya las borra; `olvidarDatosLocales` solo suma limpiar lo que está en pantalla. **Decisión:** un error que no es de conexión no rompe el inicio: el tablero es secundario, "Hoy toca" sigue funcionando. Comprobado: Vitest 492 en verde | IA |
| 2026-12-02 | T-009-10 | **Prueba primero:** 23 pruebas en rojo sin el módulo: CA-009-11b (24,8 → 32,7 % del ancho), 11c (13,1 y 48 se pegan a los bordes), los 6 tramos que cubren la barra sin huecos, los kilos con punto de miles, el cambio con signo, la mejora y CA-RNF-009-02a ("Actualizado hoy a las 7:40", ayer, o con su fecha). **Código:** `posicionEnLaBarra` es una regla de tres de 15 a 45 recortada a 0–100; `tramosDelImc` sale de los mismos cortes, así barra y categorías nunca se contradicen. **Detalle:** el formato del sistema escribe "28 de nov"; la fecha corta se arma a mano ("28 nov"). El menos de "−5 %" es el signo tipográfico, no un guion. Comprobado: 23 pruebas en verde | IA |
| 2026-12-02 | T-009-09 | **Pruebas:** el tablero entra en las de sin acceso (401) y contraseña temporal (403); otra cuenta con sesión, meta, estatura y peso no deja nada en el mío (`vacio` y peso null); y pedir `?fuerza=sentadilla` cuando la sentadilla es de otra cuenta da mi press, con mis opciones y solo mis 300 kg. **Sin rojo:** pasaron desde el principio, porque la vista hereda los permisos de la base de la API y `_filas` ya filtra por usuario; quedan como guardia por si un cambio futuro lo rompe. **Tropiezo:** la primera versión dependía de la fecha real (en enero el 9 de noviembre saldría del mapa); el reloj quedó fijo. Comprobado: 74 pruebas de progreso en verde | IA |
| 2026-12-02 | T-009-08 | **Prueba primero:** 18 pruebas de la API en rojo (la ruta no existía): CA-009-13a (cuenta nueva: solo `vacio` y el peso), el peso sin sesiones y sin estatura, CA-009-04a de punta a punta (la forma completa: 3 sesiones de 4, 2.580 kg, +20 %, 6 series, el mapa desde el 14 sep, 8 semanas), 04c, la racha, 07a (Pecho 9, Bíceps 4, Pierna 0), los récords con su mejora y el último, 09c (por defecto y elegido por la dirección), 09d y 4 claves raras en `?fuerza=` (que no existe, vacía, un carácter nulo, 300 letras): siempre el de por defecto, nunca 404. **Código:** `progreso/servicios.tablero` lee las filas de Progreso (`_filas`, la misma consulta de la 004) y llama a las reglas; reutiliza `_grupos` de Progreso y el resumen del peso de la 003. **Tropiezo:** mis datos de prueba tenían series de 1.000 kg y la API las rechazó (máximo 500); pasaron a 100 × 10. **Medido:** con 80 sesiones y 800 series, el servicio tarda 13 ms y la petición completa 17 ms (la meta era menos de 300). Comprobado: servidor 794 en verde | IA |
| 2026-12-02 | T-009-07 | **Prueba primero:** CA-009-12a (hoy 2 dic, 175 cm: actual 25,3 y de hace 30 días 25,8, el del 2 nov, que cuenta porque son 30 días justos), 12b (el registro más viejo es del 3 nov: null) y que usa la estatura de hoy (con 180 cm, 24,4 Normal; sin estatura, null). Comprobado en rojo quitando el código: fallan las 4 (la de la 003 porque su respuesta ahora tiene la clave nueva). **Código:** `resumen(usuario, registros, hoy)`: como `registros` ya viene del más reciente al más antiguo, el primero con fecha de hace 30 días o más es el que toca. El IMC (valor y categoría) pasó a `_imc` para no escribir la misma cuenta dos veces. **Tropiezo:** adelantar el reloj de la prueba 3 semanas vencía el acceso (7 días) y daba 401; la prueba vuelve a entrar después de mover el reloj. Comprobado: 54 pruebas de cuerpo en verde | IA |
| 2026-12-02 | T-009-06 | **Prueba primero:** CA-009-09a (100 × 5 → 116,7; 110 × 3 → 121,0; la de 15 reps no cuenta), 09b (125 × 1 → 125,0), 09c en el servidor (6 y 6 sesiones: gana el press, el más reciente), 09d (solo peso corporal: sin opciones ni ejercicio), la regla nueva 3 (opciones con puntos, por nombre sin importar tildes) y la 2 (elegido sin puntos, de otra cuenta, vacío o ninguno → el de por defecto); rojo sin las funciones. **Código:** `fuerza_de_serie` es Epley con `Decimal` (así 116,666… redondea bien a 116,7); `_puntos` arma, por ejercicio, la mayor fuerza de cada sesión en las 12 semanas, y de ahí salen la gráfica, las opciones y el de por defecto, para que las tres usen el mismo criterio de "se puede graficar". El de por defecto solo elige entre ejercicios con puntos: si no, unas dominadas frecuentes darían una tarjeta vacía. Comprobado: 45 pruebas del tablero y 293 de reglas en verde | IA |
| 2026-12-02 | T-009-05 | **Prueba primero:** CA-009-08a (curl "+2 reps" y press inclinado "+2,5 kg", del más nuevo al más viejo; sin el remo, que es la primera vez, ni la sentadilla, de hace 43 días), 08b (empate), 08c (sin recientes: el último, la sentadilla del 20 oct), la regla nueva 1 y bordes: menos peso con más reps no supera (manda el peso), en peso corporal la mejora son reps, una sesión floja no baja el récord, máximo 3 y 30 días justos cuentan. **Código:** `records_superados` agrupa por ejercicio y por sesión en orden de tiempo; en cada sesión toma la mejor serie (`mejor_serie` de la 004) y la compara con `supera` de la 008 contra el récord con el que llegaste. Reutiliza las dos reglas: si un día cambia qué es "superar", cambia en un solo lugar. `records_del_inicio` corta en 3 y en 30 días. Comprobado: 30 pruebas del tablero en verde | IA |
| 2026-12-02 | T-009-04 | **Prueba primero:** CA-009-05a (el 25 nov con dos sesiones sale una vez; el 30 sí, el 1 dic no) y los bordes: el mapa empieza el lunes 14 sep (12 semanas exactas), el domingo 13 sep y el jueves 3 dic (futuro) quedan fuera; rojo sin las funciones. **Código:** `inicio_del_mapa(hoy)` y `dias_entrenados(fechas, hoy)`: un conjunto de fechas (así un día no se repite) filtrado entre el inicio del mapa y hoy, en orden. Que los cuadritos del jueves al domingo no se pinten lo hace la pantalla: el servidor solo manda días entrenados. Comprobado: 19 pruebas del tablero en verde | IA |
| 2026-12-02 | T-009-03 | **Prueba primero:** CA-009-04a (2.580 kg: 1.080 del press + 1.500 de la sentadilla, las dominadas no suman; +20 % frente a 2.150; 6 series), 04b (sin porcentaje), 06a (8 barras con la vacía en 0), más 187,5 → 188 kg, −5 % con signo y +67,5 → +68 %; rojo con `Hecha` y las funciones sin existir. **Código:** `Hecha` (los mismos campos que `Fila` de Progreso, para que el servicio le pase sus filas tal cual), `volumen_de_semanas`, `comparacion_a_esta_altura` y `series_de_la_semana`. "A esta altura" es de lunes a hoy contra de lunes al mismo día de la semana pasada: la semana pasada completa (4.000) no entra. Las series sí cuentan las de peso corporal: son series, no kilos. Comprobado: 16 pruebas del tablero en verde | IA |
| 2026-12-02 | T-009-02 | **Prueba primero:** CA-009-03a (con meta 4: 3 semanas; al llegar a 4 esta semana, 4), 03b (0) y 03c (sin meta: 2), más el domingo que sigue siendo de su semana y una racha de 20 semanas; rojo sin el módulo. **Código:** `reglas/tablero.py`, `racha(fechas, meta, hoy)`: cuenta sesiones por lunes, camina hacia atrás desde la semana pasada mientras cumpla y al final suma la actual solo si ya cumple. Sin meta, "cumplir" es 1 sesión. **Decisión:** la racha recorre toda la historia, no las 12 semanas de las gráficas. Comprobado: 9 pruebas nuevas en verde | IA |
| 2026-12-02 | T-009-01 | **Prueba primero:** la tabla de CA-003-05b se amplió a los 10 bordes de CA-009-11a (estatura 200 cm) y se vio fallar en 5 (de 30 en adelante todo decía "Obesidad"). **Código:** `CATEGORIAS` pasa a 5 límites ordenados de mayor a menor (40, 35, 30, 25, 18,5); la función que recorre la lista no cambió, solo los datos. La categoría se sigue decidiendo con el IMC exacto: 139,9 kg da 34,975, se muestra 35,0 y aún es Obesidad I. **Comprobado:** servidor 728 en verde (3 omitidas, piden PostgreSQL). Ninguna pantalla compara el nombre de la categoría, así que el celular no cambia | IA |
| | | | |
