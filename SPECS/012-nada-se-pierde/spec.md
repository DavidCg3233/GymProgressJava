# Spec 012 — Nada se pierde sin aviso

| | |
|---|---|
| **Estado** | **Aprobada** por David el 2026-12-27 |
| **Autor** | David Calambás |
| **Creada** | 2026-12-27 |
| **Requisitos de origen** | R-34 |
| **Depende de** | 002 (rutinas), 006 (sesiones), 008 (Quitar, Deshacer y sugerencias), 009 (tablero), 011 (series por tiempo) |
| **Cambia** | RF-008-10 (tocar una sugerencia, solo en el editor de rutinas) y completa RF-006-06, RF-006-07, RF-006-08, RF-006-14 y RF-008-09 |

> En este archivo no se nombra ninguna tecnología. Aquí va el **qué** y el **cómo se comprueba**.

## 1. Propósito

El 27 de diciembre de 2026 dos usuarios simulados usaron la app y un tercero repitió cada falla. Registrar sin señal funcionó, pero hay siete momentos en los que algo que la persona hizo **se pierde o no se ve, y la app no lo dice**. Esta spec los cierra:

| Hallazgo | Hoy | Con esta spec |
|---|---|---|
| 1 | Doble toque en "Quitar" borra dos series y "Deshacer" devuelve una | Se quita una, y vuelve esa |
| 2 | Corrijo una serie confirmada, no la confirmo otra vez y queda el valor viejo | Lo escrito se conserva y, al terminar, la app me pregunta |
| 17 | "Tu progreso" a veces no cuenta la sesión que acabo de terminar | La cuenta |
| 3 | Intro en el buscador guarda la rutina a medias y me saca | Solo "Guardar rutina" guarda |
| 4 | Toco una sugerencia, guardo, y el ejercicio no quedó | Un toque lo agrega |
| 10 | Doble toque en ✕ quita dos ejercicios, sin vuelta atrás | Se quita uno, y hay "Deshacer" |
| 15 | Salgo del editor y pierdo los cambios sin aviso | La app pregunta antes |

## 2. Actores e historias de usuario — *Quién*

**Actor:** el deportista.

| ID | Historia | Requisito | Prioridad |
|---|---|---|---|
| HU-012-01 | **Yo como** deportista **quiero que** una corrección sin confirmar no se pierda en silencio **para** que mi historial tenga lo que de verdad levanté, **en el contexto** de entrenar y terminar la sesión, **debe tener el formato** de un aviso con la serie, el valor de antes y el nuevo. | R-34 | Must |
| HU-012-02 | **Yo como** deportista **quiero que** un doble toque quite una sola cosa **para** no borrar de más con el pulgar, **en el contexto** de quitar una serie o un ejercicio de la rutina, **debe tener el formato** de "Serie 2 quitada · Deshacer". | R-34 | Must |
| HU-012-03 | **Yo como** deportista **quiero que** mi progreso cuente la sesión que acabo de terminar **para** confiar en los números, **en el contexto** de volver al Inicio, **debe tener el formato** del tablero de siempre, al día. | R-34 | Must |
| HU-012-04 | **Yo como** deportista **quiero** armar una rutina sin que se guarde a medias ni pierda ejercicios **para** no rehacerla, **en el contexto** del editor de rutinas, **debe tener el formato** del editor de siempre, con un toque por ejercicio y una pregunta antes de descartar. | R-34 | Must |

## 3. Flujos — *Cómo*

**Principal A: corregir una serie y terminar**
1. Confirmé la serie 2 de "Press de banca" con 53 kg × 9. La cambio a 53,5 × 5 y no la confirmo.
2. La serie deja de verse en verde y dice "Cambiada: confirma de nuevo". Arriba leo "3 series confirmadas · 1 cambiada".
3. Minimizo la sesión o cierro la app. Al volver, sigue en 53,5 × 5, cambiada.
4. Toco "Terminar sesión" y veo "Press de banca, serie 2: 53 kg × 9 → 53,5 kg × 5".
5. Toco "Confirmar cambios y terminar". El historial queda con 53,5 × 5.

**Alternos A**
- 4a. Toco "Terminar sin los cambios": queda 53 × 9.
- 4b. Toco "Seguir entrenando": vuelvo a la sesión y nada cambia.
- 5a. El valor nuevo no es válido (600 kg): la sesión no se termina y veo qué serie es y el rango permitido.
- 3a. Pasan las 2 horas: la sesión se cierra sola con 53 × 9 y la app me dice qué corrección no entró.

**Principal B: armar una rutina**
1. Escribo "remo" en el buscador y toco "Remo con barra". Queda en la rutina y el buscador se vacía.
2. Toco dos veces ✕ en "Sentadilla" sin querer. Se quita solo ese, y toco "Deshacer".
3. Toco "Guardar rutina".

**Alternos B**
- 1a. Escribo "remo" y toco Intro: no se guarda nada y sigo en el editor.
- 3a. Dejé en el buscador un ejercicio sin agregar: no se guarda y la app me lo dice.
- 3b. Toco "Rutinas" para salir sin guardar: la app pregunta si descarto los cambios.

## 4. Requerimientos funcionales — *Resultado*

**En la sesión**

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-012-01 | Mientras una serie confirmada tenga valores distintos de los confirmados, el sistema debe mostrarla como cambiada, no como confirmada, y decir arriba cuántas hay (RN-012-01, 02). | CAMBIA (completa RF-006-06) | HU-012-01 |
| RF-012-02 | Cuando el usuario cambia los valores de una serie y no la confirma, el sistema debe conservar lo escrito mientras la sesión siga en curso, aunque minimice la sesión, recargue o cierre la app (RN-012-03). | NUEVO | HU-012-01 |
| RF-012-03 | Si al terminar hay series cambiadas, entonces el sistema debe mostrar cada una con su valor confirmado y el nuevo, y ofrecer confirmar los cambios y terminar, terminar sin ellos o seguir entrenando (RN-012-04, 05). | CAMBIA (completa RF-006-07) | HU-012-01 |
| RF-012-04 | Si la sesión se cierra sola a las 2 horas con series cambiadas, entonces el sistema debe conservar los valores confirmados y decir qué correcciones no entraron (RN-012-06). | CAMBIA (completa RF-006-08) | HU-012-01 |
| RF-012-05 | Cuando el usuario toca "Quitar" dos veces seguidas, el sistema debe quitar una sola serie (RN-012-07), y "Deshacer" debe devolver esa misma. | CAMBIA (completa RF-008-09) | HU-012-02 |

**En el Inicio**

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-012-06 | Cuando una sesión recién terminada queda guardada en el servidor, el sistema debe mostrar el tablero con esa sesión incluida, sin que el usuario haga nada (RN-012-08). | CAMBIA (completa RF-009-04) | HU-012-03 |

**En el editor de rutinas**

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-012-07 | El sistema debe guardar la rutina solo cuando el usuario toca "Guardar rutina"; Intro en cualquier campo del editor nunca la guarda (RN-012-09). | NUEVO | HU-012-04 |
| RF-012-08 | Cuando el usuario toca una sugerencia en el editor, el sistema debe agregar ese ejercicio a la rutina de una vez (RN-012-10). | CAMBIA (RF-008-10) | HU-012-04 |
| RF-012-09 | Si al guardar queda texto en el buscador sin agregar, entonces el sistema no debe guardar y debe decir qué falta (RN-012-11). | NUEVO | HU-012-04 |
| RF-012-10 | Cuando el usuario quita un ejercicio del editor, el sistema debe quitar uno solo aunque toque dos veces (RN-012-07) y ofrecer deshacerlo durante 5 segundos (RN-012-12). | NUEVO | HU-012-02 |
| RF-012-11 | Si el usuario sale del editor con cambios sin guardar, entonces el sistema debe preguntarle antes de descartarlos (RN-012-13). | NUEVO | HU-012-04 |

## 5. Reglas de negocio y datos — *Complementos*

| ID | Regla |
|---|---|
| RN-012-01 | **Serie cambiada:** está confirmada y al menos uno de sus valores en pantalla (peso, reps, tiempo o distancia) es distinto del confirmado. Si vuelvo al valor confirmado, deja de estar cambiada y vuelve al verde sin tocar nada más. |
| RN-012-02 | **Lo que vale es lo último confirmado.** Hasta que la confirme de nuevo, una serie cambiada conserva su valor anterior para el historial, los récords y las estadísticas. Por eso sigue contando como confirmada, y el contador lo aclara: "3 series confirmadas · 1 cambiada". Sin cambiadas, dice lo de hoy. |
| RN-012-03 | **Lo escrito se conserva tal cual,** también si no es válido y también en una serie que todavía no confirmo. Es un borrador: vive solo en ese celular, no se envía y se borra al confirmar la serie, al quitarla o al terminar la sesión. Si la quito y toco "Deshacer", vuelve con su borrador. |
| RN-012-04 | **Aviso al terminar:** una línea por serie cambiada, con ejercicio, número de serie, valor confirmado y valor nuevo. En lugar de "Terminar" aparecen "Confirmar cambios y terminar" y "Terminar sin los cambios". Sin series cambiadas, terminar es igual que hoy. Decidido 2026-12-27 (decisión 1). |
| RN-012-05 | "Confirmar cambios y terminar" es todo o nada: si un valor no es válido, no se confirma ninguno, la sesión sigue en curso y el mensaje dice la serie y el rango permitido (RN-006-02, RN-006-04, RN-011-04, RN-011-05). |
| RN-012-06 | **Cierre a las 2 horas:** la app no confirma nada por mí. El aviso dice "Tu sesión se cerró a las 2 horas. Estas correcciones no entraron:" con las mismas líneas de RN-012-04, y se queda hasta que lo cierro. |
| RN-012-07 | **Doble toque:** después de quitar algo, los demás toques en "Quitar" de ese ejercicio, o en ✕ del editor, se ignoran durante **0,5 segundos**. Tampoco responden los demás controles de esa lista, porque la pantalla puede correrse y dejar otro bajo el dedo; "Deshacer" sí (ampliado 2026-12-28, al fallar CA-012-05a en Linux). Pasado ese tiempo, otro toque quita otra cosa y "Deshacer" pasa a ser el de la última, como hoy. |
| RN-012-08 | **Tablero al día:** con señal, la sesión cuenta en máximo 3 segundos desde que el servidor la guardó, sin importar si la cerré yo o se cerró sola. Sin señal se ven los últimos datos con su hora (RNF-009-02), y el tablero se actualiza cuando la sesión llega. Una sesión descartada (RF-006-19) no cambia nada. |
| RN-012-09 | **Intro en el editor:** si lo escrito en el buscador es el nombre exacto de un ejercicio del catálogo, sin importar mayúsculas ni tildes, lo agrega como si tocara la sugerencia. En cualquier otro caso cierra el teclado, y lo escrito se queda. |
| RN-012-10 | **Tocar una sugerencia:** el ejercicio entra al final con los valores de siempre (RF-008-01), el buscador se vacía y un mensaje lo confirma: "Remo con barra, agregado". Si ya estaba, dice "Ese ejercicio ya está en la rutina" y no lo repite. "Agregar" queda para los ejercicios nuevos, que piden grupo muscular (RF-002-09), y para quien escribe el nombre completo. Decidido 2026-12-27 (decisión 2). |
| RN-012-11 | **Texto sin agregar:** el mensaje es "“Remo en polea” no está en la rutina. Agrégalo o borra el texto". Los espacios solos no cuentan como texto. |
| RN-012-12 | **Deshacer en el editor** devuelve el ejercicio a su lugar, con sus series, reps o tiempo, distancia y peso tal como estaban. No guarda la rutina. |
| RN-012-13 | **Cambios sin guardar:** el nombre, los días, los ejercicios, su orden o sus valores son distintos de como los vi al abrir el editor. Si los dejo como estaban, no hay cambios. Un valor que la app propuso al abrir por mi récord (RN-008-03) no es un cambio mío. **Salir** es tocar "Rutinas" arriba, otra pestaña de abajo o la franja de la sesión en curso. La pregunta es "¿Descartar los cambios de esta rutina?", con "Seguir editando" y "Descartar". |
| RN-012-14 | **Terminar después de las 2 horas** con la app abierta: es igual al cierre solo (RN-012-06). Quedan los valores confirmados y el aviso dice qué correcciones no entraron. No se ofrece confirmarlas. Decidido 2026-12-27, al aprobar el plan (sección 9). |
| RN-012-15 | **Ejercicio repetido en el buscador:** si toco una sugerencia que ya está en la rutina, el mensaje de RN-012-10 sale y el buscador se vacía. Si solo queda escrito, no impide guardar. Decidido 2026-12-27, al aprobar el plan (sección 9). |

## 6. Requerimientos no funcionales — *Complementos*

| ID | Requerimiento |
|---|---|
| RNF-012-01 | **Lo guardado es lo que se ve.** Después de cualquier combinación de confirmar, quitar y deshacer, a cualquier velocidad, con o sin señal, el historial queda con las mismas series, números y valores confirmados que mostraba la pantalla. |
| RNF-012-02 | Los borradores (RF-012-02) y el aviso al terminar (RF-012-03) funcionan sin conexión. |
| RNF-012-03 | Confirmar una serie sigue costando 1 toque sin cambios y máximo 3 con cambios (RNF-USA-01). Terminar sin series cambiadas cuesta los mismos toques que hoy. |
| RNF-012-04 | Esta spec no cambia ninguna sesión, serie ni rutina ya guardada. Una sesión en curso de antes de actualizar la app sigue igual y se envía sin errores. |

## 7. Fuera de alcance — *Complementos*

- **Una serie que nunca confirmé.** Conserva su borrador, pero al terminar no hay aviso: no confirmada sigue siendo no hecha (RN-006-09).
- **Tocar una sugerencia en la sesión en curso.** Sigue pidiendo "Agregar" (RF-008-10): ahí no se pierde nada en silencio, y un ejercicio agregado por error no se puede quitar de la sesión.
- **Conservar una rutina a medio armar si cierro o recargo la app.** La pregunta de RF-012-11 cubre solo las salidas dentro de la app.
- **El botón "Atrás" del celular** (hallazgo 8). Va antes de publicar en una tienda.
- **Dos celulares o dos pestañas** (hallazgos 5, 6 y 9): sigue la regla de un solo dispositivo (RN-006-13).
- **Comodidad** (hallazgos 7, 11, 12, 13, 14, 16 y 18). Va aparte.

## 8. Criterios de aceptación — *Pruebas*

### En la sesión

**CA-012-01a** (verifica RF-012-01, RN-012-01, 02)
- **Given** 3 series confirmadas de "Press de banca", la 2 con 53 kg × 9
- **When** cambio la 2 a 53,5 × 5 sin confirmarla
- **Then** la 2 no se ve en verde, dice "Cambiada: confirma de nuevo", y arriba leo "3 series confirmadas · 1 cambiada".

**CA-012-01b** (verifica RN-012-01)
- **Given** la serie 2 del caso anterior, cambiada
- **When** la devuelvo a 53 × 9 con los botones
- **Then** vuelve al verde y arriba leo "3 series confirmadas".

**CA-012-02a** (verifica RF-012-02, RNF-012-02)
- **Given** estoy sin señal, con la serie 2 confirmada en 53 × 9 y cambiada a 53,5 × 5, y la 3 sin confirmar, escrita en 50 × 8
- **When** minimizo y vuelvo, y después cierro la app y la abro
- **Then** las dos veces la 2 sigue en 53,5 × 5 como cambiada y la 3 en 50 × 8 como pendiente.

**CA-012-02b** (verifica RN-012-03)
- **Given** la serie 2 cambiada a 53,5 × 5
- **When** la quito y toco "Deshacer"
- **Then** vuelve como serie 2, cambiada, con 53,5 × 5 en pantalla y 53 × 9 como último valor confirmado.

**CA-012-03a** (verifica RF-012-03, RN-012-04)
- **Given** la serie 2 confirmada en 53 × 9 y cambiada a 53,5 × 5
- **When** toco "Terminar sesión"
- **Then** veo "Press de banca, serie 2: 53 kg × 9 → 53,5 kg × 5", **y** con "Confirmar cambios y terminar" el historial queda con 53,5 × 5.

**CA-012-03b** (verifica RF-012-03, RN-012-02)
- **Given** el mismo caso
- **When** toco "Terminar sin los cambios"
- **Then** el historial queda con 53 × 9.

**CA-012-03c** (verifica RN-012-05) — error
- **Given** la serie 2 cambiada a 600 kg × 5 y la 3 cambiada de 50 × 8 a 52 × 8
- **When** toco "Confirmar cambios y terminar"
- **Then** la sesión sigue en curso, las dos siguen cambiadas, y el mensaje nombra la serie 2 y el rango de 0 a 500 kg.

**CA-012-03d** (verifica RF-012-03, RNF-012-03)
- **Given** 3 series confirmadas y ninguna cambiada
- **When** toco "Terminar sesión"
- **Then** veo el formulario de hoy, con "Terminar" y sin aviso.

**CA-012-03e** (verifica RF-012-03, RN-012-01) — por tiempo
- **Given** "Sprint", serie 1, confirmada con 100 m en 14,2 s y cambiada a 13,9 s
- **When** toco "Terminar sesión"
- **Then** veo la serie con 100 m en 14,2 s como valor de antes y 13,9 s como nuevo.

**CA-012-04a** (verifica RF-012-04, RN-012-06)
- **Given** empecé a las 6:00 p. m. y dejé la serie 2 confirmada en 53 × 9 y cambiada a 53,5 × 5
- **When** abro la app a las 8:01 p. m.
- **Then** la sesión aparece terminada con 53 × 9 **y** el aviso dice que la corrección a 53,5 × 5 no entró.

**CA-012-04b** (verifica RN-012-14)
- **Given** empecé a las 6:00 p. m., la app sigue abierta y la serie 2 está confirmada en 53 × 9 y cambiada a 53,5 × 5
- **When** toco "Terminar sesión" a las 8:10 p. m. y termino
- **Then** la sesión queda con fin a las 8:00 p. m. y 53 × 9 **y** el aviso dice que la corrección a 53,5 × 5 no entró.

**CA-012-05a** (verifica RF-012-05, RN-012-07)
- **Given** un ejercicio con 3 series confirmadas: 40 × 15, 41 × 14 y 42 × 13
- **When** toco dos veces "Quitar" en la primera, con 0,2 segundos entre toques
- **Then** quedan 41 × 14 y 42 × 13, **y** "Deshacer" devuelve 40 × 15 como serie 1.

**CA-012-05b** (verifica RN-012-07)
- **Given** las mismas 3 series
- **When** quito la primera y, 1 segundo después, quito otra vez la primera
- **Then** queda solo 42 × 13, y "Deshacer" devuelve 41 × 14.

**CA-012-05c** (verifica RNF-012-01)
- **Given** las mismas 3 series, una vez con señal y otra sin ella
- **When** dos toques en "Quitar" llegan a la vez, y después termino la sesión y todo se envía
- **Then** el historial tiene exactamente las series que mostraba la pantalla: 41 × 14 y 42 × 13, numeradas 1 y 2.

### En el Inicio

**CA-012-06a** (verifica RF-012-06, RN-012-08)
- **Given** llevo 2 sesiones esta semana y una conexión lenta, en la que cada envío tarda 2 segundos
- **When** termino la tercera y me quedo en el Inicio
- **Then** a más tardar 3 segundos después de que el servidor la guarda, el anillo dice 3 y el volumen y las series la incluyen.

**CA-012-06b** (verifica RN-012-08) — sin señal
- **Given** llevo 2 sesiones y termino la tercera sin señal
- **When** vuelve la señal y la app sigue abierta en el Inicio
- **Then** antes veía los últimos datos con su hora, **y** después de enviarse la sesión el anillo dice 3 sin que yo toque nada.

### En el editor de rutinas

**CA-012-07a** (verifica RF-012-07, RN-012-09)
- **Given** una rutina nueva "Espalda" con "Sentadilla", y "remo" escrito en el buscador
- **When** toco Intro
- **Then** sigo en el editor, la rutina no está en mi lista y "remo" sigue escrito.

**CA-012-07b** (verifica RF-012-07)
- **Given** la misma rutina
- **When** toco Intro en el nombre, y después en el peso de "Sentadilla"
- **Then** ninguna de las dos veces se guarda ni salgo del editor.

**CA-012-07c** (verifica RN-012-09)
- **Given** "Remo con barra" en mi catálogo
- **When** escribo "remo con barra" y toco Intro
- **Then** "Remo con barra" queda en la rutina.

**CA-012-08a** (verifica RF-012-08, RN-012-10)
- **Given** una rutina nueva con "Sentadilla"
- **When** escribo "remo", toco "Remo con barra" y toco "Guardar rutina"
- **Then** la rutina guardada tiene los dos ejercicios.

**CA-012-08b** (verifica RN-012-10) — repetido
- **Given** "Remo con barra" ya está en la rutina
- **When** vuelvo a tocarlo en las sugerencias
- **Then** leo "Ese ejercicio ya está en la rutina" y sigue una sola vez.

**CA-012-09a** (verifica RF-012-09, RN-012-11)
- **Given** una rutina con "Sentadilla", y "Remo en polea", que no está en mi catálogo, escrito sin agregar
- **When** toco "Guardar rutina"
- **Then** no se guarda y leo "“Remo en polea” no está en la rutina. Agrégalo o borra el texto", **y** si borro el texto y guardo, se guarda.

**CA-012-09b** (verifica RN-012-15)
- **Given** "Remo con barra" ya está en la rutina, y lo dejo escrito otra vez en el buscador
- **When** toco "Guardar rutina"
- **Then** se guarda, con "Remo con barra" una sola vez.

**CA-012-10a** (verifica RF-012-10, RN-012-07, 12)
- **Given** una rutina con "Sentadilla" 4 × 8 × 60 kg, "Prensa" y "Zancadas"
- **When** toco dos veces ✕ en "Sentadilla", con 0,2 segundos entre toques, y después "Deshacer"
- **Then** "Prensa" y "Zancadas" nunca se quitaron, **y** "Sentadilla" vuelve de primera con 4 × 8 × 60 kg.

**CA-012-11a** (verifica RF-012-11, RN-012-13)
- **Given** edito "Pecho" y cambio "Press de banca" de 50 a 52,5 kg
- **When** toco "Rutinas" arriba, y en otro intento la pestaña "Progreso"
- **Then** las dos veces leo "¿Descartar los cambios de esta rutina?"; "Seguir editando" me deja con 52,5 kg y "Descartar" me saca con la rutina en 50 kg.

**CA-012-11b** (verifica RN-012-13) — sin cambios
- **Given** abro "Pecho", y la app subió "Press de banca" a mi récord de 55 kg
- **When** salgo sin tocar nada, y en otro intento cambio un día y lo dejo como estaba
- **Then** ninguna de las dos veces pregunta.

### Lo que ya había

**CA-012-RNF** (verifica RNF-012-04)
- **Given** una sesión en curso con 2 series confirmadas y sin enviar, de antes de actualizar la app
- **When** actualizo, abro la app con señal y termino la sesión
- **Then** el historial tiene esas 2 series con sus valores, sin avisos ni errores.

## 9. Decisiones

| # | Pregunta | Opciones | Decisión |
|---|---|---|---|
| 1 | ¿Qué pasa al terminar con una serie cambiada y sin confirmar? | a) Avisar y que yo elija. b) Guardar siempre el valor nuevo. c) Dejar siempre el viejo, como hoy. **Recomiendo a**: con b, un toque accidental en + o − cambiaría tu registro. | **a** (2026-12-27) |
| 2 | ¿Tocar una sugerencia en el editor agrega el ejercicio de una vez? | a) Sí. b) No: solo lo elige, y RF-012-09 avisa si guardo sin agregarlo. **Recomiendo a**: es un toque menos por ejercicio, y si te equivocas hay "Deshacer". | **a** (2026-12-27) |

Reglas que definí yo y que puedes cambiar: el doble toque se ignora 0,5 segundos (RN-012-07); el tablero se actualiza en máximo 3 segundos (RN-012-08); a las 2 horas quedan los valores confirmados, con aviso (RN-012-06); Intro agrega solo si el nombre es exacto (RN-012-09).

## 10. Checklist antes de aprobar

- [x] No queda ningún `[DAVID]` ni `[DECIDIR]`.
- [x] No se menciona ninguna tecnología.
- [x] Cada RF tiene al menos un CA, y cada CA tiene datos concretos.
- [x] Hay al menos un CA de error por cada dato que el usuario escribe.
- [ ] Puedo explicarle cada requerimiento a alguien que no conoce la app. *(Lo marca David al aprobar.)*
