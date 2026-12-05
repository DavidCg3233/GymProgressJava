# Spec 010 — Rutinas en texto: importar y exportar

| | |
|---|---|
| **Estado** | **Aprobada** por David el 2026-12-05 |
| **Autor** | David Calambás |
| **Creada** | 2026-12-05 |
| **Requisitos de origen** | R-31 |
| **Depende de** | 002 (rutinas y catálogo, RN-002-01 a 09), 008 (el récord manda) |
| **Cambia** | Nada de lo aprobado: suma dos acciones a la pantalla de rutinas |

> En este archivo no se nombra ninguna tecnología. Aquí va el **qué** y el **cómo se comprueba**.

## 1. Propósito

La mayoría de la gente anota y se pasa sus rutinas como texto corto: "Press de banca 4x12 @2 50 kg". Hoy, para meter en la app una rutina que me mandaron o que tengo en las notas, toca armarla ejercicio por ejercicio. Tampoco hay cómo sacar una rutina de la app para mandarla o guardarla. Esta spec permite **pegar** una rutina escrita así y **copiarla o compartirla** en el mismo formato, de modo que lo que sale se pueda volver a entrar sin cambios.

**Formato:** no existe un estándar oficial. La convención de las apps de gimnasio (Hevy, Strong) y de los entrenadores es **series × reps**: "4x12" son 4 series de 12 repeticiones. "@2" es el RIR (*reps in reserve*, repeticiones en recámara): cuántas reps te quedaban antes del fallo. "@8" suele ser RPE (esfuerzo percibido de 1 a 10). La app no guarda ninguno de los dos, así que se ignoran (decidido 2026-12-05).

## 2. Actores e historias de usuario — *Quién*

**Actor:** el deportista.

| ID | Historia | Requisito | Prioridad |
|---|---|---|---|
| HU-010-01 | **Yo como** deportista **quiero que** pegar una rutina escrita como texto la convierta en una rutina de la app **para** no armarla ejercicio por ejercicio, **en el contexto** de recibir una rutina por chat o tenerla en mis notas, **debe tener el formato** de una línea por ejercicio ("Press de banca 4x12 50 kg") y una vista previa antes de guardar. | R-31 | Must |
| HU-010-02 | **Yo como** deportista **quiero que** una rutina se pueda copiar o compartir como texto **para** mandarla por chat o guardarla en mis notas, **en el contexto** de ver una rutina, **debe tener el formato** del mismo texto que la app sabe importar. | R-31 | Must |

## 3. Flujos — *Cómo*

**Principal: importar**
1. En la lista de Rutinas, junto a "Nueva rutina", toco "Importar de texto" (decisión 2).
2. Pego el texto y toco "Revisar".
3. Veo la vista previa: el nombre de la rutina, los días y una fila por ejercicio con series, reps y peso, más mi récord si el ejercicio ya existe (spec 008).
4. Toco "Guardar rutina" y quedo en la rutina nueva.

**Principal: exportar**
1. Abro una rutina y toco "Compartir como texto".
2. El iPhone abre su hoja de compartir con el texto listo (WhatsApp, Notas, copiar…).

**Alternos**
- 3a. Si un ejercicio no está en mi catálogo, su fila dice "Nuevo" y me pide su grupo muscular (RN-002-08). No se guarda hasta elegirlo.
- 3b. Si una línea no se entiende o rompe una regla, su fila sale en rojo con el número de línea y el motivo. "Guardar rutina" no se habilita hasta corregirla en el texto.
- 3c. Si el primer número no cabe como series y al revés sí ("12x4": 12 series no existe), la fila propone "¿4 series de 12?" y se corrige con un toque.
- 3d. Si ya tengo una rutina con ese nombre, la vista previa lo dice y me deja cambiar el nombre ahí mismo.
- 3e. Si no hay conexión, el sistema lo indica y conserva el texto pegado (RNF-002-01).
- Exportar 2a. Si el navegador no tiene hoja de compartir, el texto se copia y aparece "Copiado".

## 4. Requerimientos funcionales — *Resultado*

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-010-01 | Cuando pego un texto y toco "Revisar", el sistema debe mostrar una vista previa de la rutina, sin guardar nada todavía. | NUEVO | HU-010-01 |
| RF-010-02 | El sistema debe leer cada línea de ejercicio según RN-010-02 a 06 y RN-010-09, y reconocer el ejercicio en mi catálogo según RN-002-07. | NUEVO | HU-010-01 |
| RF-010-03 | Mientras una línea tenga un error, el sistema debe mostrar su número y el motivo, y no debe permitir guardar. | NUEVO | HU-010-01 |
| RF-010-04 | Cuando un ejercicio no esté en mi catálogo, el sistema debe pedirme su grupo muscular y crearlo al guardar la rutina. | NUEVO | HU-010-01 |
| RF-010-05 | Cuando toco "Guardar rutina", el sistema debe crear una rutina nueva, con las mismas reglas que si la armara a mano (RN-002-01 a 09). | NUEVO | HU-010-01 |
| RF-010-06 | Cuando toco "Compartir como texto" en una rutina, el sistema debe entregar su texto en el formato de RN-010-07 a la hoja de compartir del celular, o copiarlo si no la hay. | NUEVO | HU-010-02 |
| RF-010-07 | El texto que exporta una rutina, importado sin cambios, debe crear una rutina con los mismos ejercicios, series, reps, peso y días. | NUEVO | HU-010-01, HU-010-02 |

## 5. Reglas de negocio y datos — *Complementos*

| ID | Regla |
|---|---|
| RN-010-01 | **Estructura del texto.** La primera línea que no es de ejercicio es el **nombre** de la rutina. Una línea que empieza por "Días:" lista los días separados por comas ("Días: lunes, jueves"). Las demás líneas no vacías son ejercicios, en el orden en que aparecen. Las líneas vacías se ignoran. Si no hay nombre, la vista previa pide uno. |
| RN-010-02 | **Línea de ejercicio:** `<nombre> <series>x<reps> [@n] [<peso> [kg]]`. El separador puede ser x, X, × o *, con o sin espacios ("4x12", "4 x 12"). |
| RN-010-03 | **Orden: series × reps.** "4x12" = 4 series de 12 reps. Decidido 2026-12-05. Series de 1 a 10 (RN-002-04) y reps de 1 a 100 (RN-002-05). |
| RN-010-04 | **"@n" se ignora** (RIR o RPE), esté donde esté en la línea. Decidido 2026-12-05. |
| RN-010-05 | **Peso:** de 0 a 500 kg en múltiplos de 0,5 (RN-002-06); acepta coma o punto decimal ("52,5" o "52.5"); "kg" es opcional. Sin peso, o "PC", es 0 = peso corporal. Otra unidad ("lb") es un error. |
| RN-010-06 | **Errores por línea:** sin "series x reps", series o reps fuera de rango, peso fuera de rango o que no es múltiplo de 0,5, el mismo ejercicio dos veces (RN-002-03), más de 20 ejercicios (RN-002-03), ninguno, o nombre de ejercicio de más de 50 caracteres (RN-002-07). |
| RN-010-07 | **Formato de exportación:** primera línea, el nombre; segunda, "Días: …" (se omite si la rutina no tiene días); después, un ejercicio por línea: `<nombre> <series>x<reps> <peso> kg`, con coma decimal ("52,5 kg") y "PC" cuando el peso es 0. Nada más: ni récords, ni notas, ni "@". |
| RN-010-08 | Importar siempre crea una rutina **nueva**: nunca modifica una existente. |
| RN-010-09 | **Rango de reps** ("4x8-12", también con "–" o "a"): se toma el **mínimo** (8), que debe cumplir RN-002-05. El rango no se guarda; al exportar sale solo el número. Decidido 2026-12-05 (decisión 1). |

## 6. Requerimientos no funcionales — *Complementos*

| ID | Requerimiento |
|---|---|
| RNF-010-01 | Importar requiere conexión, como crear una rutina (RNF-002-01). Exportar funciona sin conexión con la rutina que ya está en el celular. |
| RNF-010-02 | El texto pegado admite hasta 5.000 caracteres. Más largo se rechaza con un mensaje, sin bloquear la pantalla. |
| RNF-010-03 | Ningún texto pegado puede ejecutarse como código en la pantalla (RNF-SEG-05). La regla de lectura se aplica también en el servidor (RNF-SEG-04). |

## 7. Fuera de alcance — *Complementos*

- Compartir rutinas **dentro** de la app o entre cuentas. El texto sale del celular como cualquier nota, así que no contradice `docs/vision.md` §6 ("compartir rutinas" se refiere a lo social dentro de la app).
- Exportar o importar **sesiones** hechas (solo rutinas).
- Guardar RIR o RPE, guardar el rango de reps (se importa su mínimo, RN-010-09), superseries, descansos y ejercicios por tiempo.
- Importar un archivo, una foto o varias rutinas de un solo texto.
- Actualizar una rutina existente desde texto (RN-010-08).

## 8. Criterios de aceptación — *Pruebas*

**CA-010-01a** (verifica RF-010-01, RF-010-02, RN-010-01 a 04)
- **Given** tengo "Press de banca" en mi catálogo
- **When** pego `Pecho y tríceps` / `Días: lunes, jueves` / `Press de banca 4x12 @2 50 kg` y toco "Revisar"
- **Then** la vista previa muestra la rutina "Pecho y tríceps", lunes y jueves, y "Press de banca · 4 series × 12 reps · 50 kg", sin el "@2", y aún no existe ninguna rutina nueva.

**CA-010-01b** (verifica RN-010-02, RN-010-05)
- **Given** cualquier catálogo
- **When** las líneas son `Remo 4 X 10 52,5kg`, `Curl 3×15 12.5` y `Dominadas 3x8`
- **Then** se leen como 4×10 con 52,5 kg, 3×15 con 12,5 kg y 3×8 con peso corporal.

**CA-010-01c** (verifica RN-010-09)
- **Given** cualquier catálogo
- **When** las líneas son `Remo 4x8-12 60 kg` y `Curl 3x10 a 15 12 kg`
- **Then** se leen como 4×8 con 60 kg y 3×10 con 12 kg; y `Prensa 4x0-10` sale en rojo porque 0 reps no existe.

**CA-010-02a** (verifica RF-010-05)
- **Given** la vista previa de CA-010-01a sin errores
- **When** toco "Guardar rutina"
- **Then** existe la rutina "Pecho y tríceps" con ese ejercicio, 4 series, 12 reps y 50 kg, asignada a lunes y jueves.

**CA-010-03a** (verifica RF-010-03, RN-010-03, flujo 3c)
- **Given** cualquier catálogo
- **When** la línea 3 es `Press de banca 12x4 50 kg`
- **Then** la fila sale en rojo: "Línea 3: las series van de 1 a 10", con la propuesta "¿4 series de 12?", y "Guardar rutina" está deshabilitado hasta aceptarla.

**CA-010-03b** (verifica RF-010-03, RN-010-05)
- **Given** cualquier catálogo
- **When** las líneas son `Sentadilla 5x5 600 kg`, `Prensa 4x10 100,3 kg` y `Curl 3x12 30 lb`
- **Then** cada una sale con su error: fuera de 0 a 500, no es múltiplo de 0,5, unidad no admitida.

**CA-010-03c** (verifica RN-010-06)
- **Given** cualquier catálogo
- **When** pego un texto con `Press de banca 4x12` dos veces, o con 21 ejercicios, o una línea `Press de banca 50 kg`
- **Then** salen los errores "Press de banca aparece dos veces", "Máximo 20 ejercicios" y "Falta series x reps", respectivamente.

**CA-010-03d** (verifica RNF-010-02)
- **Given** cualquier catálogo
- **When** pego un texto vacío o de más de 5.000 caracteres
- **Then** no hay vista previa y el mensaje dice qué falta o qué sobra.

**CA-010-04a** (verifica RF-010-04)
- **Given** no tengo "Hip thrust" en mi catálogo
- **When** importo `Hip thrust 4x10 80 kg`
- **Then** la fila dice "Nuevo" y pide grupo muscular; al elegir "Glúteos" y guardar, "Hip thrust" queda en mi catálogo con ese grupo y en la rutina.

**CA-010-04b** (verifica RN-002-07)
- **Given** tengo "Press de banca"
- **When** importo `press de BANCA 4x12`
- **Then** se reconoce como mi "Press de banca" y no se crea uno nuevo.

**CA-010-05a** (verifica flujo 3d, RN-002-01)
- **Given** ya tengo una rutina "Pierna"
- **When** importo un texto cuyo nombre es "Pierna"
- **Then** la vista previa dice que el nombre ya existe y no deja guardar hasta cambiarlo.

**CA-010-06a** (verifica RF-010-06, RN-010-07)
- **Given** la rutina "Pierna", lunes, con Sentadilla 4×8 a 82,5 kg y Zancadas 3×12 a peso corporal
- **When** toco "Compartir como texto"
- **Then** el texto entregado es exactamente `Pierna` / `Días: lunes` / `Sentadilla 4x8 82,5 kg` / `Zancadas 3x12 PC`.

**CA-010-07a** (verifica RF-010-07)
- **Given** el texto exportado en CA-010-06a, con el nombre cambiado a "Pierna 2"
- **When** lo importo
- **Then** "Pierna 2" tiene los mismos ejercicios, series, reps, pesos y días que "Pierna".

**CA-010-08a** (verifica RNF-010-01)
- **Given** estoy sin conexión
- **When** toco "Guardar rutina" en la vista previa
- **Then** el sistema dice que hace falta conexión y el texto pegado sigue ahí. "Compartir como texto" sí funciona.

## 9. Decisiones

| # | Pregunta | Opciones | Decisión |
|---|---|---|---|
| 1 | ¿Qué hago con un rango de reps, como "4x8-12"? | a) Error: escribe un solo número. b) Tomar el mínimo (8). c) Tomar el máximo (12). | **b**, 2026-12-05: empiezas por lo seguro y el récord sube solo (spec 008). Queda en RN-010-09. |
| 2 | ¿Dónde va "Importar de texto"? | a) Botón en la lista de Rutinas, junto a "Nueva rutina". b) Dentro de "Nueva rutina". | **a**, 2026-12-05: se encuentra sin abrir nada. |

## 10. Checklist antes de aprobar

- [x] No queda ningún `[DAVID]` ni `[DECIDIR]`.
- [x] No se menciona ninguna tecnología.
- [x] Cada RF tiene al menos un CA, y cada CA tiene datos concretos.
- [x] Hay al menos un CA de error por cada dato que el usuario escribe.
- [x] Puedo explicarle cada requerimiento a alguien que no conoce la app. Aprobada por David el 2026-12-05.
