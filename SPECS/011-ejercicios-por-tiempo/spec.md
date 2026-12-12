# Spec 011 — Ejercicios por tiempo y cualidades

| | |
|---|---|
| **Estado** | **Aprobada** por David el 2026-12-05 |
| **Autor** | David Calambás |
| **Creada** | 2026-12-05 |
| **Requisitos de origen** | R-33 |
| **Depende de** | 002 (catálogo y rutinas), 006 (sesiones), 004 (récord y progreso), 008 (el récord manda), 009 (tablero), 010 (rutinas en texto) |
| **Cambia** | RN-004-03 y RN-008-01 a 03 (el récord y "supera" según el tipo de ejercicio), RN-002-05 (reps solo en ejercicios por reps), RN-010-02 y RN-010-07 (formato de texto), y saca "ejercicios por tiempo" del fuera de alcance de la 002 |

> En este archivo no se nombra ninguna tecnología. Aquí va el **qué** y el **cómo se comprueba**.

## 1. Propósito

Hoy todo ejercicio se mide en series × reps. Una plancha, un sprint o 500 m de remo no caben: se miden en **tiempo**, y a veces con **distancia**. Esta spec agrega un segundo tipo de control, **series × tiempo**, en todas partes donde hoy hay reps: catálogo, rutina, sesión, récord, progreso y texto. Además permite etiquetar cada ejercicio con su **cualidad**: fuerza, potencia, velocidad o resistencia.

Son dos cosas distintas y se deciden por separado:

| | Qué responde | Ejemplo |
|---|---|---|
| **Tipo de control** | Cómo se mide cada serie | Press de banca: reps. Plancha: tiempo |
| **Cualidad** | Para qué se entrena el ejercicio | Sprint: velocidad. Plancha: resistencia |

## 2. Actores e historias de usuario — *Quién*

**Actor:** el deportista.

| ID | Historia | Requisito | Prioridad |
|---|---|---|---|
| HU-011-01 | **Yo como** deportista **quiero que** un ejercicio se pueda medir por tiempo **para** registrar planchas, sprints o remo, **en el contexto** de armar el catálogo, **debe tener el formato** de "Se mide en: reps / tiempo" y, si es por tiempo, "Gana: más tiempo / menos tiempo". | R-33 | Must |
| HU-011-02 | **Yo como** deportista **quiero que** una rutina y una sesión manejen series por tiempo **para** planear y registrar "Plancha 3 × 45 s" o "Sprint 6 × 100 m en 14 s", **en el contexto** de entrenar, **debe tener el formato** de las series de siempre, con tiempo en lugar de reps y con distancia y peso opcionales. | R-33 | Must |
| HU-011-03 | **Yo como** deportista **quiero que** el récord de un ejercicio por tiempo sea el mejor tiempo **para** que la app me proponga lo que ya logré, **en el contexto** de la referencia y la precarga de la spec 008, **debe tener el formato** de "Récord: 75 s" o "Récord: 100 m en 13,8 s". | R-33 | Must |
| HU-011-04 | **Yo como** deportista **quiero que** Progreso, el tablero y el texto de la 010 entiendan el tiempo **para** ver mi avance en estos ejercicios y pasarlos por chat, **en el contexto** de revisar mi progreso o compartir una rutina, **debe tener el formato** de una gráfica en segundos y líneas como "Plancha 3x45s". | R-33 | Should |
| HU-011-05 | **Yo como** deportista **quiero que** cada ejercicio pueda llevar una cualidad **para** saber qué tipo de entrenamiento estoy haciendo, **en el contexto** del catálogo y las rutinas, **debe tener el formato** de una etiqueta: Fuerza, Potencia, Velocidad o Resistencia. | R-33 | Should |

## 3. Flujos — *Cómo*

**Principal: un ejercicio por tiempo**
1. En el catálogo creo "Plancha", grupo Abdomen, "Se mide en: tiempo", "Gana: más tiempo", cualidad Resistencia.
2. En una rutina la agrego con 3 series de 45 s.
3. En la sesión cada serie viene con 45 s (o con mi récord, si lo supera, spec 008). La ajusto con −5 s / +5 s o escribo el tiempo, y confirmo.
4. Al superar mi récord, la rutina y la sesión me lo proponen la próxima vez, como con las reps.

**Alternos**
- 1a. En un sprint elijo "Gana: menos tiempo". En la rutina pongo 6 series de 100 m en 15 s. En la sesión escribo el tiempo que marcó mi reloj (14,2 s).
- 1b. Un ejercicio que ya tiene series registradas no puede cambiar de tipo de control: el sistema lo explica y propone crear otro ejercicio.
- 3a. La app no cronometra: el tiempo se escribe (decisión 4).

## 4. Requerimientos funcionales — *Resultado*

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-011-01 | El sistema debe permitir que cada ejercicio del catálogo se mida en **reps** o en **tiempo** (RN-011-01). | NUEVO | HU-011-01 |
| RF-011-02 | Cuando un ejercicio se mide en tiempo, el sistema debe pedir si gana **más tiempo** o **menos tiempo** (RN-011-02). | NUEVO | HU-011-01 |
| RF-011-03 | Si un ejercicio ya tiene series registradas, el sistema no debe permitir cambiar su tipo de control (RN-011-03). | NUEVO | HU-011-01 |
| RF-011-04 | El sistema debe permitir planear en una rutina las series de un ejercicio por tiempo con tiempo, distancia opcional y peso opcional (RN-011-04 a 06). | CAMBIA (RN-002-05) | HU-011-02 |
| RF-011-05 | El sistema debe permitir registrar y confirmar en la sesión las series de un ejercicio por tiempo, con botones de −5 s y +5 s y el tiempo escrito (RN-011-04 a 07). También sin conexión, como las demás series (RNF-PLA-06). | NUEVO | HU-011-02 |
| RF-011-06 | El sistema debe calcular el récord, "supera" y la referencia de un ejercicio por tiempo según RN-011-08 a 10. | CAMBIA (RN-004-03, RN-008-01 a 03) | HU-011-03 |
| RF-011-07 | El sistema debe mostrar en Progreso la evolución de un ejercicio por tiempo en segundos (RN-011-11). | CAMBIA | HU-011-04 |
| RF-011-08 | El sistema debe dejar los ejercicios por tiempo fuera del volumen y de la fuerza estimada, e incluirlos en series por grupo, constancia y récords recientes (RN-011-12). | CAMBIA | HU-011-04 |
| RF-011-09 | El sistema debe leer y escribir los ejercicios por tiempo en el texto de la spec 010 (RN-011-13). | CAMBIA (RN-010-02, 07) | HU-011-04 |
| RF-011-10 | El sistema debe permitir ponerle a cada ejercicio una cualidad opcional: Fuerza, Potencia, Velocidad o Resistencia (RN-011-14). | NUEVO | HU-011-05 |
| RF-011-11 | El sistema debe mostrar la cualidad de cada ejercicio en el catálogo y en la rutina, y filtrar el catálogo por cualidad. | NUEVO | HU-011-05 |
| RF-011-12 | El catálogo de base debe incluir ejercicios por tiempo (RN-011-15). | CAMBIA (catálogo de la 002) | HU-011-01 |

## 5. Reglas de negocio y datos — *Complementos*

| ID | Regla |
|---|---|
| RN-011-01 | **Tipo de control:** reps o tiempo. Es del ejercicio, no de la rutina. Los ejercicios que ya existen, y los 40 de base, son de reps. |
| RN-011-02 | **"Gana"**, solo en ejercicios por tiempo: más tiempo (plancha, colgarse de la barra) o menos tiempo (sprint, remo a una distancia). Decidido 2026-12-05 (decisión 1). |
| RN-011-03 | El tipo de control y "Gana" solo se cambian mientras el ejercicio no tenga series registradas. El nombre, el grupo y la cualidad se pueden cambiar siempre. |
| RN-011-04 | **Tiempo de una serie:** de 1 s a 60 min (3.600 s), con una décima de segundo ("13,8 s"). Los botones suman o restan 5 s. Se muestra como "45 s" hasta 59,9 s y como "1:30" desde 60 s. Decidido 2026-12-05 (decisiones 6 y 8). |
| RN-011-05 | **Distancia,** opcional: de 1 m a 50 km, en metros enteros. Se muestra como "100 m" o "1,5 km". Vacía significa sin distancia. Decidido 2026-12-05 (decisiones 2 y 9). |
| RN-011-06 | **Peso** en un ejercicio por tiempo: opcional, con la misma regla que hoy (0 a 500 kg en múltiplos de 0,5; 0 = sin peso). Decidido 2026-12-05 (decisión 5). |
| RN-011-07 | Las series, el orden, la confirmación, "Quitar" y "Deshacer" funcionan igual que en los ejercicios por reps (spec 006 y 008). |
| RN-011-08 | **Récord, si gana más tiempo:** más peso gana; con el mismo peso, más tiempo; si siguen empatadas, la más antigua. Es la misma idea de RN-004-03 con el tiempo en el lugar de las reps. La distancia no cuenta. |
| RN-011-09 | **Récord, si gana menos tiempo:** hay uno **por distancia**: el menor tiempo a esa distancia; si empatan, la más antigua. Las series sin distancia forman su propio grupo. "Supera" y la referencia comparan solo con el récord de la misma distancia de la rutina. |
| RN-011-10 | **Referencia y precarga** (spec 008): igual que hoy, con "supera" según RN-011-08 o 09. Ejemplo: rutina "Plancha 3 × 45 s", récord 75 s → la sesión propone 75 s. Rutina "Sprint 100 m en 15 s", récord a 100 m 13,8 s → propone 13,8 s. |
| RN-011-11 | **Evolución en Progreso:** el mejor tiempo de cada sesión, en segundos. En los de menos tiempo, una línea por distancia, con un selector de distancia; empieza en la más usada. |
| RN-011-12 | **Tablero y estadísticas:** el volumen (peso × reps) y la fuerza estimada usan solo ejercicios por reps. Series por grupo cuenta todas las series confirmadas. La constancia cuenta las sesiones como hoy. Récords recientes incluye los de tiempo ("Plancha · 75 s", "Sprint 100 m · 13,8 s"). |
| RN-011-13 | **Texto** (spec 010): una línea por tiempo es `<nombre> <series>x<tiempo> [<distancia>] [<peso> kg]`. El tiempo se escribe "45s", "45 s", "1:30", "2min" o "13,8s"; la distancia, "100m" o "1,5km". Ejemplos: `Plancha 3x45s`, `Sprint 6x15s 100m`, `Plancha 3x60s 10 kg`. Un ejercicio que existe como reps y llega con tiempo, o al revés, es un error de esa línea. Un ejercicio nuevo con tiempo se crea por tiempo y pregunta "Gana". Al exportar, el tiempo sale como "45s" o "1:30" y la distancia como "100m". |
| RN-011-14 | **Cualidad:** opcional, una por ejercicio, en el catálogo: Fuerza, Potencia, Velocidad o Resistencia. Solo es etiqueta y filtro. Los ejercicios que ya existen empiezan sin cualidad. Decidido 2026-12-05 (decisiones 3 y 7). |
| RN-011-15 | **Catálogo de base** (decisión 10): Plancha pasa a ser por tiempo (Abdomen, gana más tiempo, Resistencia), y se agregan Sprint (Pierna, gana menos tiempo, Velocidad) y Remo ergómetro (Espalda, gana menos tiempo, Resistencia). Una cuenta nueva los recibe así. En una cuenta que ya existe se agregan los que falten, sin tocar los que ya tiene (RN-002 y RNF-011-01). Su "Plancha" pasa a tiempo solo si no tiene series registradas; si tiene, sigue por reps (RN-011-03), porque hasta hoy los segundos de la plancha se anotaban como reps. |
| RN-011-16 | **Ejercicio nuevo en la sesión** (spec 006, "agregar ejercicio"): es por reps, como hoy. Los ejercicios por tiempo se crean en el catálogo o al importar texto. Decidido 2026-12-12, al aprobar el plan (sección 10). |

## 6. Requerimientos no funcionales — *Complementos*

| ID | Requerimiento |
|---|---|
| RNF-011-01 | Ninguna serie, sesión ni rutina que ya existe se pierde ni cambia de valor. Todo lo guardado antes de esta spec queda como "por reps". |
| RNF-011-02 | Una sesión en curso que quedó en el celular sin enviar, de antes de actualizar la app, se sincroniza sin errores después de actualizarla. |
| RNF-011-03 | Registrar una serie por tiempo funciona sin conexión y llega una sola vez, como las series por reps (RNF-006-05 a 07). |

## 7. Fuera de alcance — *Complementos*

- **Cronómetro o temporizador dentro de la app.** El tiempo se escribe. Decidido 2026-12-05 (decisión 4): durante un sprint no se puede manejar el celular, y el retraso entre tocar "empezar" y "parar" ensuciaría el tiempo. Se mide con un reloj o con alguien más.
- Ejercicios que se miden solo por distancia, sin tiempo (por ejemplo, "caminé 5 km").
- Ritmo (min/km), velocidad calculada, intervalos y descansos programados.
- Estadísticas por cualidad en Progreso (decisión 7).
- Convertir las series de una "Plancha" registrada como reps a segundos. Se puede pedir aparte.
- Una cualidad distinta para el mismo ejercicio en cada rutina (decisión 3).

## 8. Criterios de aceptación — *Pruebas*

**CA-011-01a** (verifica RF-011-01, RF-011-02, RN-011-01)
- **Given** el catálogo de siempre
- **When** creo "Plancha", grupo Abdomen, "Se mide en: tiempo", "Gana: más tiempo"
- **Then** queda en el catálogo con esos datos, y "Press de banca" sigue siendo por reps.

**CA-011-01b** (verifica RF-011-02)
- **Given** estoy creando un ejercicio por tiempo
- **When** intento guardarlo sin elegir "Gana"
- **Then** no se guarda y el mensaje pide elegir más tiempo o menos tiempo.

**CA-011-03a** (verifica RF-011-03, RN-011-03)
- **Given** "Plancha" tiene una serie confirmada
- **When** intento cambiarla a reps
- **Then** el cambio se rechaza con "Ya tiene series registradas: crea otro ejercicio", y el nombre sí se puede cambiar.

**CA-011-04a** (verifica RF-011-04, RN-011-04 a 06)
- **Given** "Sprint" (menos tiempo) y "Plancha" (más tiempo)
- **When** guardo una rutina con Sprint 6 × 15 s a 100 m y Plancha 3 × 45 s con 10 kg
- **Then** la rutina muestra "Sprint · 6 × 15 s · 100 m" y "Plancha · 3 × 45 s · 10 kg".

**CA-011-04b** (verifica RN-011-04, 05)
- **Given** cualquier rutina
- **When** escribo un tiempo de 0 s, de 3.601 s o de 12,34 s, o una distancia de 0 m o de 50.001 m
- **Then** cada uno se rechaza con su motivo: el rango, o "Una sola décima".

**CA-011-05a** (verifica RF-011-05, RN-011-04)
- **Given** una sesión con Plancha en 45 s
- **When** toco +5 s dos veces y confirmo
- **Then** la serie queda confirmada en 55 s, en verde, como cualquier serie.

**CA-011-05b** (verifica RF-011-05, RNF-011-03)
- **Given** estoy sin conexión en una sesión
- **When** confirmo Sprint 100 m en 14,2 s, cierro la app y vuelvo con señal
- **Then** la serie está una sola vez en el historial, con 100 m y 14,2 s.

**CA-011-06a** (verifica RF-011-06, RN-011-08)
- **Given** Plancha con series de 60 s sin peso, 75 s sin peso y 40 s con 10 kg
- **When** veo su récord
- **Then** es 40 s con 10 kg, porque más peso gana. Sin la serie con peso, sería 75 s.

**CA-011-06b** (verifica RF-011-06, RN-011-09)
- **Given** Sprint con 100 m en 14,2 s, 100 m en 13,8 s y 200 m en 29 s
- **When** veo su récord
- **Then** son dos: "100 m · 13,8 s" y "200 m · 29 s".

**CA-011-06c** (verifica RN-011-10)
- **Given** una rutina con Sprint 100 m en 15 s y récord a 100 m de 13,8 s; y otra con Plancha 3 × 45 s y récord de 75 s
- **When** empiezo cada rutina
- **Then** el sprint viene con 13,8 s y la plancha con 75 s.

**CA-011-07a** (verifica RF-011-07, RN-011-11)
- **Given** Sprint con sesiones a 100 m y a 200 m, la mayoría a 100 m
- **When** abro su evolución
- **Then** veo la línea de 100 m en segundos, y el selector deja cambiar a 200 m.

**CA-011-08a** (verifica RF-011-08, RN-011-12)
- **Given** una semana con Press de banca 3 × 10 × 50 kg y Plancha 3 × 60 s con 10 kg
- **When** veo el tablero
- **Then** el volumen de la semana es 1.500 kg; la plancha suma 3 series a Abdomen y no aparece en fuerza estimada.

**CA-011-09a** (verifica RF-011-09, RN-011-13)
- **Given** "Plancha" por tiempo y "Press de banca" por reps
- **When** importo `Plancha 3x1:00 10 kg`, `Sprint 6x15s 100m` (nuevo) y `Press de banca 4x30s`
- **Then** la plancha se lee como 3 × 60 s con 10 kg; Sprint aparece como "Nuevo, por tiempo" y pide grupo y "Gana"; el press sale en rojo: "Press de banca se mide en reps".

**CA-011-09b** (verifica RN-011-13)
- **Given** una rutina con Plancha 3 × 90 s y Sprint 6 × 15 s a 100 m
- **When** la comparto como texto y la vuelvo a importar con otro nombre
- **Then** el texto dice `Plancha 3x1:30` y `Sprint 6x15s 100m`, y la rutina importada es igual.

**CA-011-10a** (verifica RF-011-10, RF-011-11, RN-011-14)
- **Given** el catálogo de siempre
- **When** le pongo Velocidad a "Sprint" y filtro el catálogo por Velocidad
- **Then** solo aparece Sprint, y en sus rutinas se ve la etiqueta "Velocidad"; "Press de banca" sigue sin cualidad.

**CA-011-12a** (verifica RF-011-12, RN-011-15)
- **Given** una cuenta nueva, y una cuenta que ya existe con "Plancha" con 3 series registradas como reps
- **When** abro el catálogo en cada una
- **Then** en la nueva, Plancha es por tiempo y están Sprint y Remo ergómetro; en la que ya existía también aparecen Sprint y Remo ergómetro, pero su Plancha sigue por reps con sus 3 series intactas.

**CA-011-11a** (verifica RNF-011-01, RNF-011-02)
- **Given** una cuenta con sesiones, rutinas y una sesión en curso sin enviar en el celular, de antes de esta versión
- **When** se actualiza la app
- **Then** todas las series, sesiones y rutinas siguen iguales, por reps, y la sesión en curso se envía sin errores.

## 9. Decisiones

Primera ronda, 2026-12-05: 1 **b** (cada ejercicio dice si gana más o menos), 2 **b** (con distancia), 3 **a** (una cualidad por ejercicio), 4 **a** (sin cronómetro), 5 **a** (peso opcional), 6 **a** (1 s a 60 min, ±5 s). Segunda ronda, 2026-12-05, numerada a continuación:

| # | Pregunta | Opciones | Decisión |
|---|---|---|---|
| 7 | ¿La cualidad es solo etiqueta y filtro, o también una estadística en Progreso ("esta semana: 70 % fuerza, 30 % resistencia")? | a) Solo etiqueta y filtro. b) También la estadística. **Recomiendo a**: primero ver si la usas, y la estadística sería otra spec. | **a** |
| 8 | ¿El tiempo lleva décimas? Un sprint de 100 m se mide en 13,8 s. | a) Sí, una décima, siempre. b) Solo segundos enteros. **Recomiendo a**: sin décimas, 13,8 y 14,2 serían iguales. | **a** |
| 9 | ¿Distancia de 1 m a 50 km, en metros enteros? | a) Sí. b) Otro rango. **Recomiendo a**: cubre desde un arrastre de trineo hasta una media maratón. | **a** |
| 10 | ¿Agrego ejercicios por tiempo al catálogo de base? | a) Sí: Plancha (más tiempo, Abdomen), Sprint y Remo ergómetro (menos tiempo). b) No, cada quien crea los suyos. **Recomiendo a**, y tú los editas o borras. | **a** (RN-011-15) |

## 10. Checklist antes de aprobar

- [x] No queda ningún `[DAVID]` ni `[DECIDIR]`.
- [x] No se menciona ninguna tecnología.
- [x] Cada RF tiene al menos un CA, y cada CA tiene datos concretos.
- [x] Hay al menos un CA de error por cada dato que el usuario escribe.
- [x] Puedo explicarle cada requerimiento a alguien que no conoce la app. Aprobada por David el 2026-12-05.
