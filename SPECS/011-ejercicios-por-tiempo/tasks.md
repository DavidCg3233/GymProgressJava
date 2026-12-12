# Tasks 011 — Ejercicios por tiempo y cualidades

| | |
|---|---|
| **Plan** | [plan.md](plan.md) (Aprobado el 2026-12-12) |
| **Creado** | 2026-12-12 |
| **Avance** | 24 de 26 con código. Ninguna cerrada hasta que David escriba su línea en la bitácora |

> Mismas reglas que en las demás specs:
> - **Una tarea = un commit**, en orden, con TDD: primero la prueba, verla fallar, después el código.
> - La IA entrega cada tarea con pruebas y una explicación corta; David escribe en la bitácora qué entendió. Sin esa línea, la tarea no se cierra.
> - `[D]` = la hace David a mano.
> - Las reglas van en Python y JavaScript **con la misma tabla de casos**, como en la 004, la 008 y la 010.
> - **Nada sube a producción** sin T-011-21 a 24 en verde, las cuatro revisiones automáticas y la copia de la base (T-011-24).

## Fase A — Tiempo de punta a punta (Must)

### Reglas (sin pantalla ni base de datos)

- [x] **T-011-01** Tiempo y distancia.
  - `validar_tiempo`, `leer_tiempo` ("13,8", "1:30"), `texto_de_tiempo`, `validar_distancia` y `texto_de_distancia` en `reglas/series.py` y `reglas/series.js`. El tiempo, en décimas de segundo enteras.
  - Cumple: RN-011-04, 05. Hecho cuando: CA-011-04b pasa en los dos lados, más "45 s", "59,9 s", "1:00", "1:30", "60:00", "100 m" y "1,5 km".
- [x] **T-011-02** La medida de una serie y "supera".
  - `medida`, y `supera`, `mejor_serie` y `referencia` que la usan, en `reglas/progreso.py` y `reglas/progreso.js`. Un ejercicio sin `control` es de reps.
  - Cumple: RN-011-08, 10. Hecho cuando: CA-011-06a y la mitad "plancha" de CA-011-06c pasan en los dos lados, y todas las pruebas de récord de la 004 y la 008 siguen en verde.
- [x] **T-011-03** Récords por distancia.
  - `records_de(series, ejercicio)`: uno, o uno por distancia si gana menos tiempo; las series sin distancia forman su grupo.
  - Cumple: RN-011-09. Hecho cuando: CA-011-06b y la mitad "sprint" de CA-011-06c pasan en los dos lados.

### Datos

- [x] **T-011-04** Migración 1: los campos nuevos.
  - `Ejercicio.control`, `gana`, `cualidad`; `RutinaEjercicio` y `Serie` con `reps` opcional, `tiempo` y `distancia`; `SesionEjercicio.control` y `gana`. Todo lo existente queda por reps.
  - Cumple: plan 4.2 y 6, RNF-011-01. Hecho cuando: la migración va y vuelve en la prueba, y una base con datos de antes conserva cada valor.
- [x] **T-011-05** Migración 2: las restricciones en la base.
  - Exactamente uno de `reps` o `tiempo`; `gana` vacío si y solo si el control es reps; tiempo y distancia en su rango.
  - Cumple: plan 4.2. Hecho cuando: la base rechaza una serie con reps y tiempo, una sin ninguno y un tiempo de 0, aunque el código no los valide.

### Servidor

- [x] **T-011-06** Catálogo con tipo de control y "Gana".
  - Guardar ejercicio acepta `control` y `gana`. Cambiarlos con series registradas o con el ejercicio en una rutina responde 400.
  - Cumple: RF-011-01 a 03, RN-011-01 a 03. Hecho cuando: CA-011-01a, 01b y 03a pasan por la API, y el nombre se puede cambiar siempre.
- [x] **T-011-07** Rutinas con tiempo y distancia.
  - Cada previsto lleva `reps` o `tiempo` según su ejercicio, más `distancia` opcional; lo contrario es 400.
  - Cumple: RF-011-04, RN-011-04 a 06. Hecho cuando: CA-011-04a y 04b pasan por la API.
- [x] **T-011-08** Sesiones con series por tiempo.
  - El ejercicio de la sesión copia `control` y `gana` del catálogo. Una serie sin `tiempo` es de reps (envíos viejos en cola); una por tiempo sin `tiempo`, o una de reps con `tiempo`, es 400.
  - Cumple: RF-011-05, RN-011-07, RNF-011-02. Hecho cuando: CA-011-05a pasa por la API, un envío con la forma de antes se guarda igual que hoy, y repetir un envío no duplica la serie.
- [x] **T-011-09** Arranque y récords.
  - El catálogo trae los campos nuevos; `records` trae, por ejercicio, el récord o `{distancia: récord}` si gana menos tiempo.
  - Cumple: RF-011-06. Hecho cuando: CA-011-06a y 06b se ven en la respuesta del arranque.
- [x] **T-011-26** Guardar una sesión como rutina con ejercicios por tiempo (spec 008, RF-008-06 y 07). *Agregada al construir T-011-08: el plan, sección 2.3, pide que todo lo que usa "supera" y "mejor serie" pase por la medida, y esta tarea faltaba.*
  - La rutina toma la mejor serie según la medida: tiempo y distancia en los de tiempo. En los de menos tiempo, la distancia con más series (si empatan, la primera) y solo "mejora" a la misma distancia. La vista previa dice "45 s" o "14,2 s · 100 m".
  - Cumple: plan 2.3, RN-011-08 a 10. Hecho cuando: una sesión con plancha y sprint se vuelve rutina nueva y actualiza una existente, por la API y en la vista previa.

### Celular

- [x] **T-011-10** Lo que falta es reps.
  - Al leer del almacén una sesión, un ejercicio o un envío en cola sin `control` o sin `tiempo`, se toma reps. El almacén no cambia de versión.
  - Cumple: RNF-011-01, 02. Hecho cuando: CA-011-11a pasa en las pruebas del estado con una sesión guardada con la forma de antes.
- [x] **T-011-11** Precarga y récord sin señal.
  - La referencia y la pista usan la medida; en los de menos tiempo, el récord de la distancia prevista. Confirmar una serie por tiempo actualiza el récord sin red.
  - Cumple: RN-011-10, RNF-011-03. Hecho cuando: CA-011-06c y CA-011-05b pasan en las pruebas del estado.

### Pantallas

- [x] **T-011-12** Catálogo: "Se mide en" y "Gana".
  - `Catalogo.vue`: elegir reps o tiempo y, si es tiempo, más o menos tiempo. Si ya tiene series, el control no se puede cambiar y la pantalla dice por qué.
  - Cumple: RF-011-01 a 03, flujo 1b. Hecho cuando: CA-011-01a, 01b y 03a se ven en el navegador a 375 px.
- [x] **T-011-13** Editor de rutina con tiempo.
  - `EditorDeRutina.vue`: un ejercicio por tiempo muestra tiempo con −5 s / +5 s, distancia opcional y peso, en lugar de reps.
  - Cumple: RF-011-04. Hecho cuando: CA-011-04a se ve en el navegador a 375 px y los botones miden 44 px.
- [x] **T-011-14** La serie por tiempo en la sesión.
  - `FilaDeSerie.vue`: tiempo con −5 s / +5 s o escrito ("13,8" o "1:30"), distancia y peso; confirmar, quitar y deshacer como siempre.
  - Cumple: RF-011-05, RN-011-07, RN-011-16. Hecho cuando: CA-011-05a se ve en el navegador, y un ejercicio nuevo escrito en la sesión sigue siendo por reps.

## Fase B — Progreso, tablero y texto (Should)

- [x] **T-011-15** Evolución en segundos y por distancia.
  - Servidor y `Evolucion.vue`: el mejor tiempo de cada sesión; si gana menos, una línea por distancia con selector, empezando en la más usada.
  - Cumple: RF-011-07, RN-011-11. Hecho cuando: CA-011-07a pasa por la API y se ve en el navegador.
- [x] **T-011-16** Tablero y estadísticas con ejercicios por tiempo.
  - Volumen y fuerza estimada solo con ejercicios por reps; series por grupo y constancia cuentan todo; récords recientes con tiempo y distancia. Revisar con `grep` cada uso de `reps` en reglas, servicios y pantallas.
  - Cumple: RF-011-08, RN-011-12, riesgo 1 del plan. Hecho cuando: CA-011-08a pasa por la API y una serie por tiempo en cada estadística no rompe ninguna.
- [x] **T-011-17** Texto de la 010 con tiempo y distancia.
  - `leer_linea` y `escribir_rutina`, en los dos lados: "45s", "1:30", "2min", "13,8s", "100m", "1,5km". Un ejercicio que existe como reps y llega con tiempo, o al revés, es error de esa línea.
  - Cumple: RF-011-09, RN-011-13. Hecho cuando: CA-011-09a (la lectura) y CA-011-09b pasan en los dos lados, y las 51 pruebas de la 010 siguen en verde.
- [x] **T-011-18** Importar un ejercicio nuevo por tiempo.
  - `POST /api/rutinas/importar/` crea el nuevo por tiempo con su "Gana"; `ImportarRutina.vue` muestra "Nuevo, por tiempo" y pide grupo y "Gana".
  - Cumple: RN-011-13. Hecho cuando: CA-011-09a pasa por la API y se ve en el navegador.

## Fase C — Cualidades y catálogo de base (Should)

- [x] **T-011-19** Cualidad en el catálogo y en la rutina.
  - Guardar ejercicio acepta `cualidad`; `Catalogo.vue` la elige y filtra por ella; `EditorDeRutina.vue` la muestra como etiqueta.
  - Cumple: RF-011-10, 11, RN-011-14. Hecho cuando: CA-011-10a pasa por la API y se ve en el navegador.
- [x] **T-011-20** Migración 3: el catálogo de base.
  - Cuenta nueva: Plancha por tiempo, Sprint y Remo ergómetro. Cuenta que ya existe: agrega los que falten y pasa Plancha a tiempo solo si no tiene series ni está en una rutina. Se puede deshacer.
  - Cumple: RF-011-12, RN-011-15. Hecho cuando: CA-011-12a pasa con la base, de ida y de vuelta.

## Cierre

- [x] **T-011-21** Huella de la base antes y después.
  - Como en la 008: una huella de series, sesiones y rutinas antes de migrar y después del recorrido.
  - Cumple: RNF-011-01, CA-011-11a. Hecho cuando: solo cambian los ejercicios de RN-011-15 y lo hecho a propósito.
- [x] **T-011-22** Flujo completo en WebKit.
  - `e2e/ejercicios-por-tiempo.e2e.js`: una sesión con Plancha y Sprint sin señal, que llega una sola vez al volver.
  - Cumple: CA-011-05b de punta a punta, RNF-011-03. Hecho cuando: pasa contra la imagen de producción en el CI, junto a la de modo avión.
- [x] **T-011-23** Recorrido a 375 px y revisión de diseño.
  - Catálogo, editor de rutina, sesión, Progreso y tablero con ejercicios por tiempo.
  - Hecho cuando: todos los criterios se ven en el navegador, todo lo que se toca mide 44 px o más, la pantalla respeta DESIGN.md y la consola no tiene errores.
- [ ] **T-011-24** `[D]` Copia manual de la base de producción, justo antes de desplegar (plan, sección 6).
- [ ] **T-011-25** `[D]` En tu iPhone: crear una plancha y un sprint, registrar una sesión con los dos (una vez en modo avión) y ver los récords.

## Bitácora

| Fecha | Tarea | Qué entendí / qué cambió | Quién |
|---|---|---|---|
| 2026-12-12 | T-011-23 | Recorrido a 375 px (demo): CA-04b en el editor (3601 s, 12,34 s, 0 m, 50001 m con su motivo); CA-06b (Sprint: 100 m · 13,8 s y 200 m · 30 s); CA-06c (la rutina arranca en 13,8 s a 100 m y la plancha en su récord, 90 s); CA-07a; CA-09a y 09b (compartir → importar: texto idéntico); catálogo con cualidad. Pantallas de la 011 sin objetivos < 44 px, sin desborde, consola limpia. Huella antes/después: 0 cambios. Fuera de la 011: los puntos de las gráficas (18 px) y la meta junto a «Cómo se calcula» (0,5 px), de la 009. | IA |
| 2026-12-12 | T-011-22 | Corrida local contra la imagen de producción (Docker + PostgreSQL, como el CI): 34 de 34 en verde en WebKit, incluida la de modo avión después de esta. Primer intento: el GET justo después de Terminar llegaba antes del cierre (va por la cola); ahora espera con poll, como sin-conexion. Falta verlo en el CI. | IA |
| 2026-12-12 | T-011-21 | Huella antes de la 011 y después de las 3 migraciones (prueba): sesiones, series y rutinas idénticas; en el catálogo solo la Plancha libre cambia y llegan Sprint y Remo (×3 cuentas). Filas de antes dan la huella de la 008. Huella del demo guardada antes del recorrido (T-23): 31 sesiones, 331 series, 7 rutinas, 54 ejercicios. Servidor 1064 en verde. | IA |
| 2026-12-12 | T-011-20 | CA-011-12a pasa: cuenta nueva con Plancha/Sprint/Remo por tiempo; cuenta de antes con Plancha de 3 series sigue por reps y recibe Sprint y Remo; Plancha libre pasa a tiempo; en rutina no; no pisa un sprint propio; se deshace. Demo migrado: filtros Resistencia y Velocidad correctos a 375 px. Servidor 1061 en verde. | IA |
| 2026-12-12 | T-011-19 | CA-011-10a pasa por la API (4 pruebas) y se ve en el navegador a 375 px (demo): Sprint con Velocidad; el filtro Velocidad deja solo el sprint; en su rutina aparece la etiqueta «Velocidad»; Press de banca sigue sin cualidad. 3 pruebas viejas suman «cualidad»: «» al JSON. Celular 743 en verde. | IA |
| 2026-12-12 | T-011-18 | CA-011-09a pasa por la API (5 pruebas) y se ve en el navegador a 375 px (demo): la plancha se lee 3 × 1:00 con 10 kg; Sprint sale «Nuevo, por tiempo» y pide grupo y «Gana»; el press sale en rojo «se mide en reps»; Guardar se habilita solo con todo elegido y la rutina queda 6 × 15 s · 100 m. Celular 735 en verde. | IA |
| 2026-12-12 | T-011-17 | CA-011-09a (la lectura) y CA-011-09b pasan en los dos lados: 20 casos en Python y 22 en JS con la misma tabla (11 líneas buenas, 7 con error, reps sin unidad, rutina mezclada, escribir y releer). Las pruebas de la 010 siguen en verde. Servidor 1048 y celular 730. | IA |
| 2026-12-12 | T-011-15 | CA-011-07a pasa por la API (3 pruebas: línea por distancia empezando por la más usada, mayor tiempo si gana más, reps sin cambios) y se ve en el navegador a 375 px (demo): Sprint abre en 100 m con 13,8 s y el selector pasa a 200 m con 30 s; sin desborde. Servidor y celular en verde. | IA |
| 2026-12-12 | T-011-16 | CA-011-08a pasa por la API: volumen 1.500 kg, la plancha suma 3 series a Abdomen y no está en fuerza; récords recientes con tiempo y distancia (5 pruebas nuevas, 2 viejas suman tiempo y distancia en null). En el demo, tablero y progreso responden 200 con series por tiempo (antes 500). Servidor 1025 y celular 708 en verde. | IA |
| 2026-12-12 | T-011-14 | CA-011-05a se ve en el navegador a 375 px (demo): Plancha 45 s, +5 s dos veces y confirmar = 55 s en verde; «1:30» escrito queda en 90 s; el sprint muestra sus 100 m; quitar y deshacer igual que por reps; Zancada nueva en la sesión sale con kg y reps (RN-011-16); el historial dice «55 s · 10 kg». Visto: /api/progreso/tablero/ da 500 con series por tiempo (pendiente de T-011-16). Celular: 700 en verde. | IA |
| 2026-12-12 | T-011-13 | CA-011-04a se ve en el navegador a 375 px (demo): Sprint 6 × 15 s · 100 m y Plancha 3 × 45 s · 10 kg se guardan y vuelven iguales al editar; botones de 44 × 44, sin desborde. CA-011-04b en las pruebas de la regla. Nota: HU-011-03 pone «Récord: 75 s» de ejemplo, pero RN-011-04 dice «1:15» desde 60 s; seguí la RN. Celular: 700 en verde. | IA |
| 2026-12-12 | T-011-12 | CA-011-01a, 01b y 03a se ven en el navegador a 375 px (demo): sin «Gana» pide elegirlo; con «Más tiempo» queda en el catálogo y Press de banca sigue por reps; con series, el control se bloquea con el motivo y el nombre sí cambia. Botones de 44 y 50 px, sin desborde ni errores en consola. Celular 680 y servidor con 9 casos nuevos de la regla. | IA |
| 2026-12-12 | T-011-11 | CA-011-06c y CA-011-05b pasan en las pruebas del estado (6 pruebas nuevas: récord por distancia, sin récord a esa distancia, catálogo y RN-011-16, envío sin señal una sola vez, récord de la plancha, tiempo inválido). Celular: 668 en verde y compila. | IA |
| 2026-12-12 | T-011-10 | CA-011-11a pasa en las pruebas del estado: una sesión y un envío en cola guardados con la forma de antes quedan por reps y se envían sin errores (7 pruebas nuevas). Celular: 662 en verde y compila. | IA |
| 2026-12-12 | T-011-09 | CA-011-06a y 06b se ven en la respuesta del arranque (7 pruebas); los récords por reps conservan su forma. Ojo para T-011-15 y 16: volumen y fuerza estimada aún reciben series por tiempo (reps vacío) y deben filtrarlas. Servidor: 1011 en verde. | IA |
| 2026-12-12 | T-011-26 | Una sesión con plancha y sprint se vuelve rutina nueva y actualiza una existente por la API; la regla pura tiene 8 casos y textoDeMedida 8 más. Decisión tomada (David puede cambiarla): en los de menos tiempo, la distancia con más series. La vista previa no se probó en el navegador: no hay pantalla para crear un ejercicio por tiempo hasta T-011-12; la cubre el e2e de T-011-22. Servidor 1004 y celular 655 en verde. | IA |
| 2026-12-12 | T-011-08 | CA-011-05a y 05b pasan por la API (14 pruebas): una serie con la forma de antes se guarda igual y repetir un envío no la duplica. «Sesión a rutina» (spec 008) aún no sabe de tiempo: va como T-011-26. Servidor: 994 en verde. | IA |
| 2026-12-12 | T-011-07 | CA-011-04a y 04b pasan por la API (15 pruebas, incluido duplicar). Hueco visto al construir: «sesión a rutina» (spec 008) no sabe de series por tiempo; queda anotado para T-011-08. Servidor: 981 en verde. | IA |
| 2026-12-12 | T-011-06 | CA-011-01a, 01b y 03a pasan por la API (10 pruebas). Cambió la forma del JSON del ejercicio (suma control y gana): se ajustaron dos pruebas de la 002 que comparaban el objeto completo. Servidor: 966 en verde. | IA |
| 2026-12-12 | T-011-05 | La base rechaza reps y tiempo a la vez, ninguno de los dos, tiempos y distancias fuera de rango, un control sin su «gana» y una cualidad desconocida, aunque el código no los valide (21 casos escritos directo en la base). Servidor: 957 en verde. | IA |
| 2026-12-12 | T-011-04 | La migración va y vuelve sin cambiar un valor (prueba con huella de rutinas, series y ejercicios). Aprendido al construir: los datos de prueba se crean con los modelos de ese momento de la base, porque la señal del catálogo de base usa el modelo de hoy y choca con la tabla vieja. Servidor: 936 en verde. | IA |
| 2026-12-12 | T-011-03 | CA-011-06b y el sprint de CA-011-06c pasan en Python y JS. La clave del récord es la distancia como texto («100», «» sin distancia) porque en JSON las claves siempre son texto: así Python y JS guardan lo mismo. | IA |
| 2026-12-12 | T-011-02 | CA-011-06a y la plancha de CA-011-06c pasan en Python y JS. El ejercicio se describe solo por su «gana»: vacío es por reps, así cada llamada vieja sigue igual. Servidor: 930 pruebas en verde; pantalla: 640. | IA |
| 2026-12-12 | T-011-01 | CA-011-04b pasa en Python y JS (54 casos por lado). En JS, 13,8 × 10 da 138,00000000000003: se redondea antes de ver si es entero, y «1:30,5» se suma en décimas para no arrastrar ese error. | IA |
