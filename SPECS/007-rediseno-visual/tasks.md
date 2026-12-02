# Tasks 007 — Rediseño visual

| | |
|---|---|
| **Plan** | [plan.md](plan.md) (Aprobado el 2026-11-11) |
| **Creado** | 2026-11-11 |
| **Avance** | 30 de 33 con código (fases 1, 2, 3, 5, 6 y 7). Ninguna cerrada hasta que David escriba su línea en la bitácora |

> Mismas reglas que en las demás specs:
> - **Una tarea = un commit**, en orden, con TDD donde hay lógica: primero la prueba, verla fallar, después el código.
> - La IA entrega cada tarea con pruebas y una explicación corta; David escribe en la bitácora qué entendió. Sin esa línea, la tarea no se cierra.
> - `[D]` = la hace David a mano.
> - Todo se fusiona a `main` solo con las cuatro revisiones automáticas en verde. **Se fusiona por partes** (al final de las fases 2, 3 y 4), para que `main` nunca tenga la app a medias.

## Fase 1 — Base

- [x] **T-007-01** Fichas de diseño, en claro y en oscuro.
  - `estilos/fichas.css` con las fichas de `DESIGN.md`; `base.css` rehecho sobre ellas; todas las pantallas pasan a los nombres nuevos.
  - Cumple: RF-007-04, RN-007-04. Hecho cuando: una prueba falla si queda una variable `--color-*` vieja o un color escrito a mano en una pantalla; la app se ve con la paleta nueva en los dos temas.
- [x] **T-007-02** Prueba de contraste de las fichas.
  - Cumple: RNF-007-01. Hecho cuando: la prueba mide cada par de texto en los dos temas y falla con menos de 4,5:1.
- [x] **T-007-03** Íconos y encabezado.
  - `Icono.vue` con los íconos de `DESIGN.md`; `Encabezado.vue` con título grande y una acción.
  - Cumple: RNF-007-05. Hecho cuando: los íconos se ven sin descargar nada.
- [x] **T-007-04** `theme-color` según el tema y "Reducir movimiento".
  - Cumple: RNF-007-04, 06. Hecho cuando: la barra de estado acompaña al tema y, con movimiento reducido, nada se anima.

## Fase 2 — Navegación

- [x] **T-007-05** Destinos y tiempo de la sesión, como funciones puras.
  - `navegacion/destinos.js` y `navegacion/tiempo.js`.
  - Cumple: RN-007-01, 02. Hecho cuando: las pruebas cubren las 4 secciones, las vistas internas (editor → Rutinas) y los bordes del tiempo (0 min, 59 min, 1 h 00 min, 1 h 05 min).
- [x] **T-007-06** Barra inferior.
  - Cumple: RF-007-01, RNF-007-06. Hecho cuando: CA-007-01a se ve en el navegador y la barra respeta la zona inferior del iPhone.
- [x] **T-007-07** Sesión a pantalla completa, "Minimizar" y franja.
  - Cumple: RF-007-02, 03. Hecho cuando: CA-007-02a y 02b se ven en el navegador; la prueba de modo avión sigue pasando.
- [x] **T-007-08** Menú de cuenta.
  - Cumple: RF-007-07, RNF-USA-04. Hecho cuando: CA-007-07a se ve en el navegador, con el aviso de pendientes al salir.
- [x] **T-007-09** Medidas en WebKit.
  - La prueba de Playwright mide en el Inicio y en la sesión que todo botón mida 44 × 44 con 8 de separación, y que confirmar una serie siga siendo 1 toque.
  - Cumple: RNF-007-02, 03. Hecho cuando: pasa en la revisión automática. **Fin de la fase: se fusiona.**

## Fase 3 — Pantallas

- [x] **T-007-10** Sesión en curso: fila de serie, paso numérico y ejercicio.
  - Cumple: RF-007-05, 06, RN-007-03. Hecho cuando: CA-007-05a y 06a se ven en el navegador, y la prueba de Playwright mide también la sesión **con los campos del número** (hoy miden 25 × 24 y recortan "38,5"; la spec 008 dejó la medida solo para botones con `conCampos: false`).
- [x] **T-007-11** Inicio.
  - Hoy toca, esta semana, últimas sesiones y el resumen al terminar.
  - Cumple: RF-004-01 a 10 con el diseño nuevo. Hecho cuando: CA-004-01a, 02a y 03a siguen cumpliéndose.
- [x] **T-007-12** Progreso, evolución y peso.
  - Cumple: el diseño de gráficas de `DESIGN.md`. Hecho cuando: CA-004-05a, 09a y CA-003-01a se ven en los dos temas.
- [x] **T-007-13** Rutinas, editor y catálogo.
  - Hecho cuando: crear, editar, duplicar y eliminar una rutina, y renombrar un ejercicio, se ven y funcionan en los dos temas.
- [x] **T-007-14** Historial y detalle.
  - Hecho cuando: la lista y el detalle se ven en los dos temas, con eliminar y su confirmación.
- [x] **T-007-15** Acceso y cambiar contraseña.
  - Hecho cuando: entrar y el cambio obligatorio de contraseña se ven en los dos temas. **Fin de la fase: se fusiona.**

## Fase 4 — Cierre

- [ ] **T-007-16** Recorrido completo a 375 px en claro y en oscuro, contra el servidor local, con todos los criterios de la spec.
- [ ] **T-007-17** `[D]` Probarlo en tu iPhone: los dos temas (cámbialo en Ajustes con la app abierta), la barra de estado, una sesión real con "Minimizar".
- [ ] **T-007-18** `[D]` Pasar la spec 007 a `Implementada` si todos sus criterios están marcados, y actualizar `SPECS/README.md`.

## Fase 5 — Pulido premium (pedido por David el 2026-12-02)

> Pedido: "que se vea una app limpia y premium", aplicando las skills taste-skill, impeccable, emilkowalski, scroll-craft y Playwright. Es **pulido**: no cambia qué hace la app, ni su copy, ni la paleta. Lo nuevo de `DESIGN.md` va marcado con *(pulido)* y espera tu visto bueno. T-007-16, 17 y 18 se hacen **después** de esta fase, sobre el diseño ya pulido.

- [x] **T-007-19** Fundamentos: curva y duraciones nuevas, ficha `--elegido`, dos sombras, línea de 0,5 px en Retina, títulos más firmes, estados de presión y de mouse en botones y filas, selección y cursor con la paleta; barra inferior y menú de cuenta.
  - Hecho cuando: la prueba de contraste mide el par tinta/elegido en los dos temas; ninguna pantalla tiene colores escritos a mano.
- [x] **T-007-20** Encabezado compacto (la barra fina que aparece al desplazar) y la sesión en curso con el mismo encabezado.
  - Hecho cuando: la barra aparece al salir el título, vuelve arriba al tocarla y no se anima con movimiento reducido.
- [x] **T-007-21** Sesión: +/− como íconos y confirmar con la palomita que se dibuja.
  - Hecho cuando: el círculo de confirmar mide 44 × 44 durante toda la animación (RNF-007-02).
- [x] **T-007-22** Inicio y Rutinas: "Hecha hoy" con ícono; cada rutina con "Empezar" secundario a la derecha y Editar, Duplicar, Eliminar abajo.
  - Hecho cuando: crear, duplicar y eliminar siguen funcionando (pruebas de Vitest).
- [x] **T-007-23** Progreso, Peso y gráfica: control segmentado que se desliza, íconos en vez de glifos, gráfica sin caja y con puntos que se tocan en 18 px.
  - Hecho cuando: a 375 px no hay objetivos de menos de 44 ni desplazamiento horizontal.
- [x] **T-007-24** Acceso: la marca arriba y el formulario abajo, al alcance del pulgar.
  - Hecho cuando: entrar sigue funcionando (prueba de Playwright).

> Segunda parte, pedida por David el mismo día: "¿pusiste animaciones?, y [skeleton] para que, aunque la info se demore en llegar, aparezca que hay algo ahí; también iluminación, decoración para que se vea más premium".

- [x] **T-007-25** Esqueleto de carga: la silueta de cada pantalla mientras llegan los datos (arranque, Progreso, Peso, Evolución, Historial).
  - Hecho cuando: una prueba falla si una pantalla muestra "Cargando…" como texto suelto, y el esqueleto se anuncia a los lectores de pantalla.
- [x] **T-007-26** Luz de una sola fuente: velo cálido arriba, superficies con borde iluminado y sombra baja, botón principal iluminado, reflejo dorado en "Hoy toca" y bajo la línea de las gráficas; selector con flecha propia.
  - Hecho cuando: la prueba de contraste mide el texto del botón sobre su parte más clara (`--acento-alto`) en los dos temas.
- [x] **T-007-27** Animación de datos: las barras de Progreso crecen y la línea de las gráficas se dibuja al llegar los datos.
  - Hecho cuando: al terminar, la línea queda sólida, y con "Reducir movimiento" nada se anima.

## Fase 6 — Identidad: logo y estilo tecnológico (pedido por David el 2026-12-02)

> Pedido: "quería este estilo en la página" (su tarjeta "Tecnológico y moderno": carbón, plata y letra geométrica) "y ese logo… prefiero el de la derecha" (el ícono: GP en negro redondeado). Decisiones de David: el tema sigue al teléfono (claro y oscuro) y la **plata metálica reemplaza al dorado**. A diferencia de la fase 5, esta fase **sí cambia la paleta**.

- [x] **T-007-28** Paleta grafito y plata: grises fríos, `--plata` en lugar de `--dorado` (grafito en claro, plata en oscuro) con degradado metálico en los rellenos; `theme-color` y manifiesto con el fondo nuevo.
  - Hecho cuando: la prueba de contraste mide los pares de plata, también sobre `--plata-alto`, en los dos temas.
- [x] **T-007-29** Logo GP en SVG (`Logo.vue`) e íconos de la app instalada generados desde él (favicon, 192, 512, maskable, iPhone).
  - Hecho cuando: una prueba revisa el tamaño de cada ícono, que el maskable sea propio y que el favicon tenga el logo.
- [x] **T-007-30** Letra de marca Funnel Display en títulos y cifras grandes, dentro de la app y guardada para verse sin señal.
  - Hecho cuando: los títulos la usan, la compilación la incluye en la caché y `impeccable detect` no la marca.
- [x] **T-007-31** Acceso: el logo y el nombre en la letra de marca, con su presentación al abrir.
  - Hecho cuando: entrar sigue funcionando y a 375 px no hay objetivos de menos de 44 ni desplazamiento horizontal.

## Fase 7 — Que producción se vea como localhost (pedido por David el 2026-12-02)

> Pedido: "la versión que está en producción no se ve como está en el localhost". El código de `main` era el mismo; las dos diferencias estaban fuera del código de la pantalla: la política de contenido que solo existe en producción y la copia guardada de la app.

- [x] **T-007-32** Esqueletos sin `style` fijo: la política de contenido de producción (`style-src 'self'`, RNF-SEG-05) los ignoraba y los bloques perdían su tamaño.
  - Hecho cuando: una prueba falla si un `.vue` trae `style="…"` fijo o `index.html` trae estilos o scripts escritos dentro, y la compilación servida con la misma política no da errores en consola.
- [x] **T-007-33** La app instalada se pone al día sola: busca versión nueva al volver a ella y recarga (con una sesión abierta, al salir de la app).
  - Hecho cuando: las pruebas cubren buscar al volver, recargar sin sesión, esperar con sesión y recargar una sola vez; y en el navegador una versión publicada después reemplaza a la abierta sin cerrar la app.

## Bitácora

| Fecha | Tarea | Qué entendí / qué cambió | Quién |
|---|---|---|---|
| 2026-12-02 | T-007-32 y 33 | **Diagnóstico:** `main` y la rama eran idénticos y Railway compiló bien; la diferencia no era el código. Serví la compilación con la misma cabecera de producción y salieron 5 errores de la política de contenido: Vue convierte los `style` fijos en HTML y `style-src 'self'` los bloquea (los `:style` calculados sí pasan, porque se aplican por código). En localhost no hay esa cabecera, por eso nunca se vio. Lo que veías tú era otra cosa: la copia guardada del service worker. El `registerSW.js` que inyecta el plugin instala la versión nueva pero no recarga, y el iPhone no recarga una app que solo estaba en segundo plano. **Prueba primero:** la de `style` fijo en rojo (solo `Esqueleto.vue`) y las 6 de actualizaciones sin módulo, después en verde. **Comprobado:** Vitest 461; en Edge a tamaño de iPhone, con la compilación, la misma política y el servidor demo: 0 errores en consola, esqueleto de Progreso con sus medidas, y al publicar una versión B con la A abierta, volver a la app la recargó sola en B. Decisión: con una sesión abierta no recarga de golpe, espera a que salgas de la app (las series confirmadas ya están guardadas; solo se perdería un número a medio escribir). **No** comprobado: tu iPhone y la e2e de CI | IA |
| 2026-12-02 | T-007-28 a 31 | Prueba primero: 14 pares de contraste y 3 de íconos en rojo, después en verde. **Logo:** tu ícono redibujado en SVG a mano (las imágenes medían ~190 px, no servían para escalar), comparado lado a lado con el original en 4 versiones; la gráfica se recorta de las letras y, donde pasa entre ellas, se dibuja de plata, así se ve entera. **Paleta:** la plata no se lee sobre blanco, así que en claro es grafito y en oscuro plata brillante; los rellenos (palomita, semanas cumplidas, punto de la franja) llevan degradado metálico. **Letra:** probé Plus Jakarta Sans, pero `impeccable detect` la marcó como sobreusada; comparé 5 contra tu logo y Funnel Display es la más parecida (17 KB). Tropiezo: el WebKit de Playwright en Windows **no aplica los pesos de las letras variables** (todo salía delgado); en Edge sí, y Safari del iPhone también los aplica. Por eso las capturas visuales van en Edge con tamaño de iPhone, y las medidas en los dos. Comprobado: Vitest 453, compilación (la letra entra en la caché del service worker), `impeccable detect` sin hallazgos, Acceso, Inicio, Progreso y Evolución en claro y oscuro, Acceso en escritorio, sin objetivos de menos de 44 ni desplazamiento horizontal, 0 errores en consola, favicon 200. **No** comprobado: tu iPhone (el ícono en la pantalla de inicio y la letra en Safari) ni la e2e de CI | IA |
| 2026-12-02 | T-007-25 a 27 | Prueba primero: 4 en rojo (2 de esqueleto y el contraste de `--acento-alto` en los dos temas) y después en verde. **Esqueleto:** aparece a los 200 ms (lo rápido no parpadea; medido: opacidad 0 a los 150 ms) con una luz que lo recorre, y se anuncia como "Cargando…". **Luz:** una sola fuente arriba; las sombras son bajas y con desplazamiento (ningún halo); el dorado queda solo en "Hoy toca", la gráfica y lo logrado. **Animación:** un momento por pantalla de datos (barras que crecen, línea que se dibuja); el resto solo hace un fundido. La longitud de la línea se calcula en JS porque Safari no respeta `pathLength` en todas las formas. Al revisar las capturas salieron 4 arreglos más: las pestañas medían 40 de alto (ahora 44); los números de las semanas flotaban sobre barras vacías (ahora aparecen después); el selector tenía el borde y la flecha del sistema; y el Historial no tenía líneas entre filas (ya pasaba antes: la regla de "primera fila sin línea" las quitaba todas). Evolución y "Guardar como rutina" pasan al control segmentado común, y la "›" del Historial a ícono. Comprobado en WebKit (iPhone 13), con la red frenada 2,5 s: esqueleto en las 5 pantallas, sin objetivos de menos de 44, sin desplazamiento horizontal, 0 errores en consola; claro y oscuro; Vitest 443; compilación; `impeccable detect` sin hallazgos. Los cambios de `base.css` de T-007-25 y 27 (`.solo-lector`, `.al-llegar`) van en el commit de T-007-26. **No** comprobado: tu iPhone (el velo de arriba puede verse en anillos en pantallas de 8 bits) | IA |
| 2026-12-02 | T-007-19 a 24 | Pulido con 5 skills. **taste-skill:** botones que responden al pasar y al presionar, ningún signo de teclado como ícono, selección y cursor con la paleta. **impeccable** (modo Operate, pulido): títulos más firmes, números tabulares, líneas de 0,5 px, Rutinas con un solo botón fuerte por pantalla, Acceso al alcance del pulgar. **emil:** curva de salida fuerte, presión a 0,97 en 120 ms, mouse solo con puntero fino, el menú nace desde su botón, solo se anima `transform` y `opacity`. **scroll-craft** (lo que aplica a una app): barra compacta al desplazar. **Playwright:** capturas a 375 px y en escritorio, claro y oscuro. Dos tropiezos: (1) la animación de entrada con `both` dejaba un `transform` puesto y la barra compacta (fija) se iba con el scroll: pasó a `backwards`; (2) el "pop" de confirmar escalaba el botón y medía 40 × 40 a mitad de la animación: ahora se anima solo la palomita. Comprobado: Vitest 439, compilación, `impeccable detect` sin hallazgos, 0 errores en consola, a 375 px sin objetivos de menos de 44 ni desplazamiento horizontal, movimiento reducido sin animaciones. **No** comprobado: la e2e de WebKit con el build (la corre CI) ni tu iPhone. Sin tocar (ya estaba así): los +/− siguen visibles en series confirmadas y el "↑" del cambio de peso sale de la lógica | IA |
| 2026-11-17 | Dependencias | `npm audit`: 9 avisos, todos en herramientas de desarrollo. Las 2 críticas (tinypool, que llega con Vitest 3) se corrigen subiendo a Vitest 4.1.12, sin tocar ninguna prueba. Quedan 6 (2 bajas, 4 moderadas) en `workbox-build`, que solo corre al compilar: npm propone *bajar* vite-plugin-pwa a 1.1.0, un cambio mayor; se dejan anotadas. `npm audit --omit=dev` (lo que llega al usuario) sigue en 0 | IA |
| 2026-11-17 | T-007-11 a 15 | Todas las pantallas usan `Encabezado`. Se quita el botón "Inicio" de Progreso, Rutinas e Historial: la barra inferior ya lleva a todas partes. Lo que está dentro de una sección vuelve con "atrás" (Evolución → Progreso; editor y catálogo → Rutinas; detalle → Historial; cambiar contraseña → Inicio). Inicio e Historial usan grupos de filas (`.grupo`, como Ajustes del iPhone). Al medir a 375 px aparecieron dos objetivos pequeños que ya existían: el "?" de las explicaciones (30 × 30: ahora se ve de 28 pero se toca en 44 × 44) y los días del editor (40 × 44: ahora van 4 + 3 con 8 px de aire). Las sesiones libres sin nombre salían en blanco en el Historial: ahora dicen "Sesión libre". Comprobado: Vitest 437, servidor 724, compilación, Playwright WebKit (entrar, cambio obligatorio de contraseña, sesión sin conexión) y cada pantalla a 375 px sin objetivos de menos de 44 ni desplazamiento horizontal; Historial, Rutinas y Progreso vistos también en oscuro. **No** recorrí a mano crear, duplicar y eliminar rutinas en los dos temas: eso queda para T-007-16 | IA |
| 2026-11-16 | T-007-10 | Prueba primero (Playwright, rojo): campos de 25 × 24 y pegados a sus botones. Cuenta a 375 px: dos controles de 44 + 8 + 44 + 8 + 44 más el círculo suman 356 px y solo hay 335. **David eligió el control unido** (como el de +/− del iPhone): sus partes se tocan por dentro y los 8 px van entre controles (RNF-007-02 actualizado). Resultado a 375 px: número de 48 × 44, "472,5" sin recorte (baja a 16 px), sin desplazamiento horizontal; número de serie dentro del círculo. Al medir apareció una regresión en el editor de rutina (el "+" quedaba en 9 px): sus tres controles pasan a dos renglones. El peso se muestra con coma ("38,5") | IA |
| 2026-11-11 | T-007-01 a 04 | Fichas en `fichas.css` (el único archivo con colores) y `base.css` rehecho sobre ellas: todas las pantallas cambian de color ya, antes de rehacerlas. 32 pares de contraste medidos por una prueba. Dos tropiezos de Vue resueltos en T-007-06: `<script setup>` no admite `export` ni que `defineProps` use una variable local (los trazos pasaron a `iconos.js`) | IA |
| 2026-11-11 | T-007-07 | **Choque entre specs, resuelto así (pendiente de tu visto bueno):** la franja no se muestra en el Inicio, porque ahí CA-004-02a ya pone "Continuar sesión" primero y serían dos botones iguales. Regla `muestraFranja` con su prueba | IA |
| 2026-11-11 | T-007-09 | La prueba de Playwright mide en el Inicio que todo objetivo mida 44 × 44 y que dos pequeños vecinos queden a 8 px o más. Las pestañas de la barra (≈ 94 px cada una) se tocan, como en el iPhone: la regla de 8 px se aplica cuando al menos uno mide menos de 60 px. La medida de la sesión entra con T-007-10, porque hoy su "Quitar" mide 28 px de alto. Pasó en WebKit en mi equipo | IA |

### Notas técnicas
