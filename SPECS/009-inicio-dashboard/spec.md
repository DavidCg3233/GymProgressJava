# Spec 009 — Inicio como tablero

| | |
|---|---|
| **Estado** | **Aprobada** por David el 2026-12-02 |
| **Autor** | David Calambás |
| **Creada** | 2026-12-02 |
| **Requisitos de origen** | R-30 (y R-24, R-23, R-18) |
| **Depende de** | 004 (inicio y progreso), 003 (progreso corporal), 006 (sesiones), 008 (récords) |
| **Cambia** | RF-007-04 y la paleta de la 007 (ahora siempre oscuro, con la paleta de David) · RF-004-01 y RF-004-03 (qué va arriba en el inicio) · RF-003-05 y RN-003-02 (IMC con 6 categorías) · dos puntos "fuera de alcance" de la 004: el peso en el inicio y la fuerza estimada (1RM) |

> En este archivo no se nombra ninguna tecnología. Esta spec no produce datos nuevos: muestra en el inicio los de las sesiones, los récords y el peso corporal, con gráficas. Lo único que cambia de las reglas anteriores es la clasificación del IMC.

## 1. Propósito

Hoy el inicio solo lleva a la sesión de hoy: se ve estático y vacío, y el progreso queda escondido en otra pantalla. Esta spec convierte el inicio en un tablero que, de un vistazo, dice si estoy siendo constante, si estoy entrenando más o menos, qué mejoré y dónde está mi cuerpo, sin quitar el acceso rápido a entrenar.

Se conecta con dos objetivos de [docs/vision.md](../../docs/vision.md):
- **Objetivo 2 (entrar sin fricción):** la rutina de hoy sigue arriba y en 2 segundos.
- **Objetivo 3 (usarla de verdad):** la racha y la constancia a la vista empujan a volver.

## 2. Actores e historias de usuario — *Quién*

**Actor:** el deportista.

| ID | Historia | Requisito | Prioridad |
|---|---|---|---|
| HU-009-01 | **Yo como** deportista **quiero que** el inicio siga mostrando arriba "Hoy toca" con su rutina y "Empezar sesión libre" **para** entrenar sin buscar, **en el contexto** de llegar al gimnasio, **debe tener el formato** de las dos opciones antes que cualquier gráfica. | R-30 | Must |
| HU-009-02 | **Yo como** deportista **quiero que** el inicio me muestre mi racha y las cifras de mi semana **para** saber al instante cómo voy, **en el contexto** de abrir la app cualquier día, **debe tener el formato** de tres cifras grandes y la racha en semanas. | R-30, R-24 | Must |
| HU-009-03 | **Yo como** deportista **quiero que** vea en qué días entrené **para** notar si estoy siendo constante, **en el contexto** de revisar mi semana, **debe tener el formato** de un mapa de cuadritos, uno por día, de las últimas 12 semanas. | R-30 | Must |
| HU-009-04 | **Yo como** deportista **quiero que** vea el volumen de cada semana **para** saber si estoy entrenando más o menos, **en el contexto** de decidir si subo la carga, **debe tener el formato** de 8 barras, una por semana, con la actual resaltada. | R-30, R-24 | Must |
| HU-009-05 | **Yo como** deportista **quiero que** vea las series por grupo muscular de esta semana **para** no descuidar ninguno, **en el contexto** de planear lo que queda de la semana, **debe tener el formato** de barras horizontales, de mayor a menor. | R-30, R-24 | Should |
| HU-009-06 | **Yo como** deportista **quiero que** vea mis récords recientes **para** saber qué mejoré, **en el contexto** de motivarme antes de entrenar, **debe tener el formato** de una lista con el ejercicio, la marca y cuánto mejoró. | R-30, R-24 | Should |
| HU-009-07 | **Yo como** deportista **quiero que** vea cómo sube mi fuerza estimada en un ejercicio que elijo **para** saber si me estoy haciendo más fuerte aunque cambie las repeticiones, **en el contexto** de revisar un ejercicio clave, **debe tener el formato** de una línea con un punto por sesión. | R-30 | Should |
| HU-009-08 | **Yo como** deportista **quiero que** vea mi IMC en una barra dividida en rangos **para** entender en qué rango estoy y hacia dónde me muevo, **en el contexto** de revisar mi cuerpo, **debe tener el formato** de una barra con 6 tramos de color, sus cortes numerados y un marcador en mi valor. | R-30, R-23 | Must |
| HU-009-09 | **Yo como** deportista **quiero que** el inicio se sienta vivo **para** que den ganas de usarlo, **en el contexto** de abrir la app, **debe tener el formato** de cifras que cuentan, barras que crecen y un color para los datos. | R-30 | Must |
| HU-009-11 | **Yo como** deportista **quiero que** la app use mi paleta oscura, con todo en alto contraste y un verde para lo que logro **para** que se vea sobria y viva a la vez, **en el contexto** de usarla en el gimnasio, **debe tener el formato** de fondos y capas en Onyx, Obsidian, Coal, Charcoal y Sable, texto en blanco y verde solo cuando confirmo una serie o logro algo. | R-30 | Must |
| HU-009-10 | **Yo como** deportista **quiero que** la pestaña elegida de la barra inferior brille y se vea un poco más grande **para** que la app tenga profundidad y sepa dónde estoy, **en el contexto** de moverme entre secciones, **debe tener el formato** de un halo de luz detrás del ícono elegido, que crece al cambiar de pestaña. | R-30 | Should |

## 3. Flujos — *Cómo*

**Principal**
1. Abro la app. Arriba veo "Hoy toca: Pecho" con su botón **Empezar** y, debajo, **Empezar sesión libre**.
2. Debajo veo mi racha ("3 semanas seguidas") y las cifras de esta semana: sesiones frente a mi meta, volumen y series.
3. Bajo hacia el tablero: el mapa de constancia, el volumen por semana, las series por grupo muscular, mis récords recientes y la fuerza estimada del ejercicio que elegí.
4. Al final veo mi peso actual con su cambio y la barra del IMC, y mis últimas sesiones.
5. Toco una tarjeta y voy a su detalle: constancia, volumen y grupos llevan a Progreso; la fuerza estimada, a la evolución de ese ejercicio; el peso, a Peso corporal.

**Alternos**
- 1a. Tengo una sesión en curso: lo primero es "Continuar sesión" (RF-004-02); el tablero sigue debajo.
- 1b. Hoy no toca ninguna rutina: veo "Hoy no tienes rutina" con elegir una o empezar una sesión libre (RF-004-03).
- 2a. Cuenta nueva, sin sesiones terminadas: solo veo las opciones de entrenar y una invitación a registrar la primera sesión, sin gráficas vacías ni ceros.
- 3a. Una tarjeta no tiene datos suficientes: en su lugar dice qué hacer para llenarla (por ejemplo, "Registra una serie con peso para ver tu fuerza estimada").
- 3b. Toco "Cambiar ejercicio" en la fuerza estimada: elijo otro ejercicio y la línea cambia. La próxima vez que abra la app sigue el que elegí.
- 4a. No tengo estatura: en lugar de la barra del IMC hay una invitación a agregarla (RF-003-05).
- 4b. No tengo registros de peso: en lugar del peso y el IMC hay una invitación a pesarme.
- 5a. Estoy sin señal: el tablero muestra los últimos datos guardados en el celular, con la hora en que se actualizaron, y "Hoy toca" funciona igual.

## 4. Requerimientos funcionales — *Resultado*

### Orden del inicio

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-01 | Al entrar, el sistema debe mostrar, antes que cualquier otra cosa del tablero, la opción de continuar la sesión en curso (si la hay), las rutinas de hoy con la opción de empezarlas (o el aviso de que hoy no hay rutina) y la opción de empezar una sesión libre. | CAMBIA (RF-004-01, RF-004-03: la sesión libre pasa a estar siempre visible) | HU-009-01 |
| RF-009-02 | El sistema debe mostrar debajo, en este orden: la racha y las cifras de la semana, el mapa de constancia, el volumen por semana, las series por grupo muscular, los récords recientes, la fuerza estimada, el peso con el IMC y las últimas sesiones (RF-004-07). | NUEVO | HU-009-02 |

### Cifras de la semana

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-03 | El sistema debe mostrar la racha: cuántas semanas seguidas cumplí la meta (RN-009-04). | NUEVO | HU-009-02 |
| RF-009-04 | El sistema debe mostrar tres cifras de la semana actual: sesiones terminadas frente a la meta (como un anillo que se llena), el volumen con su comparación contra la semana pasada a esta misma altura, y el número de series confirmadas. | NUEVO | HU-009-02 |

### Gráficas

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-05 | El sistema debe mostrar un mapa de constancia con un cuadrito por día de las últimas 12 semanas (incluida la actual), de lunes a domingo, marcando los días entrenados; los días que aún no llegan no se marcan. | NUEVO | HU-009-03 |
| RF-009-06 | El sistema debe mostrar el volumen de la semana actual y de las 7 anteriores, una barra por semana, con la actual resaltada y marcada como "en curso". | NUEVO | HU-009-04 |
| RF-009-07 | El sistema debe mostrar en el inicio las series por grupo muscular de la semana actual, como barras horizontales de mayor a menor (RN-004-09). | CAMBIA (hoy solo en Progreso) | HU-009-05 |
| RF-009-08 | El sistema debe mostrar los 3 récords superados más recientes de los últimos 30 días, cada uno con el ejercicio, la nueva marca, la fecha y la mejora frente al récord anterior. | NUEVO | HU-009-06 |
| RF-009-09 | El sistema debe graficar la fuerza estimada (1RM) del ejercicio elegido, con un punto por sesión de las últimas 12 semanas, y permitir cambiar de ejercicio. La elección se recuerda. | NUEVO (la 004 lo dejaba fuera) | HU-009-07 |

### Peso e IMC

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-10 | El sistema debe mostrar en el inicio el peso actual y su cambio frente al registro anterior (RF-003-02). | CAMBIA (la 004 lo dejaba fuera del inicio) | HU-009-08 |
| RF-009-11 | Mientras haya estatura y al menos un registro de peso, el sistema debe mostrar el IMC actual en una barra de 6 tramos (RN-009-08), con los cortes numerados, un marcador en el valor, el nombre de la categoría escrito y la aclaración de que es orientativo (RN-003-09). La misma barra reemplaza al IMC en texto de la pantalla Peso corporal. | CAMBIA (RF-003-05) | HU-009-08 |
| RF-009-12 | Si existe un registro de peso de hace 30 días o más, el sistema debe mostrar en la misma barra un segundo marcador, más tenue, con el IMC de entonces (RN-009-10). | NUEVO | HU-009-08 |

### Estados y navegación

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-13 | Si el usuario no tiene sesiones terminadas, entonces el sistema debe mostrar solo las opciones de entrenar y una invitación a registrar la primera sesión, sin gráficas, ceros ni racha. | NUEVO (como RF-004-12) | HU-009-02 |
| RF-009-14 | Si una tarjeta no tiene datos suficientes, entonces el sistema debe mostrar en su lugar una frase que diga qué hacer para llenarla. | NUEVO | HU-009-09 |
| RF-009-15 | Cuando el usuario toca una tarjeta del tablero, el sistema debe llevarlo a su detalle: constancia, volumen y grupos a Progreso; fuerza estimada a la evolución de ese ejercicio; peso e IMC a Peso corporal. | NUEVO | HU-009-02 |

### Paleta (en todas las pantallas)

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-17 | El sistema debe verse siempre en tema oscuro con la paleta de RN-009-13, sin importar el tema del teléfono. | CAMBIA (RF-007-04: hoy sigue al teléfono; y la paleta grafito y plata de T-007-28) | HU-009-11 |
| RF-009-18 | El sistema debe usar el verde solo para lo logrado (RN-009-14), y el rojo solo para los mensajes de error. | CAMBIA | HU-009-11 |

### Barra inferior (en todas las pantallas)

| ID | Requerimiento | Origen | Historia |
|---|---|---|---|
| RF-009-16 | Mientras una pestaña de la barra inferior esté elegida, el sistema debe mostrar su ícono un poco más grande (RN-009-12) y con un halo de luz detrás. Cuando el usuario cambia de pestaña, la nueva crece y se enciende y la anterior vuelve a su tamaño y se apaga. | CAMBIA (RF-007-01: hoy la elegida solo cambia de color) | HU-009-10 |

## 5. Reglas de negocio y datos — *Complementos*

| ID | Indicador o regla | Definición |
|---|---|---|
| RN-009-01 | Qué cuenta y qué es una semana | Igual que la 004: solo series confirmadas de sesiones terminadas (RN-004-01); semana de lunes a domingo, y la sesión pertenece al día en que empezó (RN-004-02). |
| RN-009-02 | **Volumen de una semana** | Suma de peso × repeticiones de las series confirmadas de la semana **con peso mayor que 0**. Las series de peso corporal no suman, para no mezclar kilos con repeticiones. Se muestra en kg, redondeado a entero ("12.450 kg"). |
| RN-009-03 | **Comparación a esta altura** | Volumen de esta semana desde el lunes hasta hoy, contra el de la semana pasada desde el lunes hasta el mismo día de la semana. Cambio = (esta − pasada) ÷ pasada × 100, redondeado a entero, con signo. Si la pasada vale 0, no se muestra el porcentaje. |
| RN-009-04 | **Racha** | Semanas seguidas que cumplieron, contadas hacia atrás desde la semana pasada. Con meta (RN-004-08), una semana cumple si sus sesiones son mayores o iguales a la meta; sin meta, si tiene al menos una sesión. La semana actual suma a la racha cuando ya cumple; mientras no cumpla, no la rompe. Si la racha vale 0, se muestra "Empieza tu racha esta semana". |
| RN-009-05 | **Día entrenado** (mapa) | Un día con al menos una sesión terminada que empezó ese día. Dos sesiones el mismo día cuentan como un día. |
| RN-009-06 | **Récord superado** | Una serie confirmada que, en el momento en que se hizo, superó el récord que ese ejercicio tenía hasta entonces, con el orden de RN-004-03 (más peso; si empata, más reps). La primera serie de un ejercicio **no** cuenta como récord superado. **Mejora:** "+X kg" si subió el peso; "+N reps" si el peso es igual y subieron las repeticiones. En ejercicios de peso corporal (RN-004-04), "+N reps". |
| RN-009-07 | **Fuerza estimada (1RM)** | Por serie: peso × (1 + reps ÷ 30) (fórmula de Epley); con 1 repetición, el peso tal cual. Solo series con peso mayor que 0 y de 1 a 12 repeticiones (más allá la estimación pierde exactitud). El punto de cada sesión es la mayor fuerza estimada de ese ejercicio en esa sesión, redondeada a 1 decimal. **Ejercicio por defecto:** el que tiene más sesiones en las últimas 12 semanas; si empatan, el hecho más recientemente. |
| RN-009-08 | **Categorías del IMC** (OMS, adultos) | Menor que 18,5 **Bajo peso** · de 18,5 a menos de 25 **Normal** · de 25 a menos de 30 **Sobrepeso** · de 30 a menos de 35 **Obesidad I** · de 35 a menos de 40 **Obesidad II** · 40 o más **Obesidad III**. La categoría se decide con el IMC sin redondear, como en RN-003-02. Reemplaza a RN-003-02. |
| RN-009-09 | **Escala de la barra** | Lineal, de 15 a 45. Un IMC por debajo de 15 o por encima de 45 deja el marcador pegado al borde, pero muestra su valor real. |
| RN-009-10 | **IMC de hace 30 días** | Se calcula con el registro de peso más reciente cuya fecha sea de hace 30 días o más, y con la estatura actual. Si no hay ninguno, no hay segundo marcador. |
| RN-009-11 | Cambio de peso | El de RF-003-02: peso actual menos el del registro anterior, con 1 decimal. |
| RN-009-13 | **Paleta** (la de David, 2026-12-02) | **Onyx** `#0F0F0F` el fondo · **Obsidian** `#1A1A1A` las tarjetas · **Coal** `#2B2B2B` los campos, botones secundarios y lo que se levanta sobre una tarjeta · **Charcoal** `#36454F` las líneas, la pestaña elegida de un control y los tramos del IMC · **Sable** `#051229` el tinte de lo que toca hoy y el fondo del logo. Entre sí casi no contrastan (Charcoal sobre Onyx da 1,9:1), así que **todo lo que se lee o se marca va en blanco o en gris claro**: blanco para el texto principal, los íconos, las barras y las líneas de las gráficas, y el botón principal (blanco con texto Onyx); gris claro para el texto secundario. Fuera de la paleta solo existen el blanco y sus grises, el verde (RN-009-14) y un rojo suave para los errores. |
| RN-009-14 | **El verde** | Significa siempre "lo lograste", nunca decora: la serie confirmada (su palomita y su fila), un récord nuevo y su mejora ("+2,5 kg"), la semana que cumple la meta (y el anillo completo), y el cambio del volumen cuando es positivo. Un cambio negativo va en gris, nunca en rojo. El texto sobre un fondo verde va en Onyx. |
| RN-009-12 | **Pestaña elegida** | El ícono crece un 12 % y el halo se enciende en 200 ms. La barra no cambia de alto, las otras pestañas no se mueven y el área que se toca sigue siendo la misma (44 × 44 o más). El nombre de la pestaña sigue escrito y legible. |

## 6. Requerimientos no funcionales — *Complementos*

Los generales están en [`rnf.md`](../rnf.md). Propios de esta spec:

| ID | Requerimiento |
|---|---|
| RNF-009-01 | Las opciones de entrenar (RF-009-01) deben verse en 2 segundos o menos al abrir la app (RNF-REN-01), aunque el tablero no haya terminado de cargar. Mientras carga, el tablero muestra su silueta (esqueleto). |
| RNF-009-02 | Sin conexión, el tablero muestra los últimos datos guardados en el dispositivo con la hora en que se actualizaron ("Actualizado hoy a las 7:40"). Nunca muestra una pantalla de error. Cambia RNF-004-02 solo para el inicio. |
| RNF-009-03 | Al entrar, las cifras cuentan hasta su valor, el anillo se llena y las barras crecen, en 700 ms o menos en total. Con "Reducir movimiento" activo en el teléfono, nada se mueve y todo aparece en su valor final; la pestaña elegida queda grande y con su halo, pero cambia sin animarse. |
| RNF-009-04 | Todo texto tiene un contraste de 4,5:1 o más y toda marca de una gráfica (barra, cuadrito, línea, marcador del IMC) de 3:1 o más contra la superficie donde está. Los tramos del IMC van en tonos de la paleta, así que la barra se lee por sus cortes y nombres escritos en blanco, y el tramo actual se distingue por su borde blanco: el color nunca es la única señal. |
| RNF-009-05 | Cada indicador explica, al tocarlo, cómo se calcula (RNF-004-03). |
| RNF-009-06 | A 375 px de ancho no hay desplazamiento horizontal y todo lo que se toca mide al menos 44 × 44. |

## 7. Fuera de alcance — *Complementos*

- Elegir el periodo de las gráficas (quedan fijas: 12 semanas, 8 semanas, semana actual, 30 días).
- Fuerza estimada de ejercicios de peso corporal.
- Decir cuántos kilos faltan para llegar a otro rango del IMC.
- Subdividir "Bajo peso" (delgadez leve, moderada o severa).
- IMC para menores de 18 años: la OMS usa otras tablas; la app usa las de adultos.
- Metas de volumen, recomendaciones de entrenamiento o avisos.
- Reordenar u ocultar tarjetas del tablero.
- Tema claro: la app queda solo en oscuro.

## 8. Criterios de aceptación — *Pruebas*

**CA-009-01a** (RF-009-01, RF-009-02) — orden
- **Given** hoy es miércoles 2 de diciembre y "Pecho" está asignada al miércoles
- **When** abro la app
- **Then** lo primero es "Hoy toca: Pecho" con **Empezar**, luego **Empezar sesión libre**, y después la racha y las cifras de la semana.

**CA-009-01b** (RF-009-01)
- **Given** una sesión de "Pecho" en curso
- **When** abro la app
- **Then** lo primero es "Continuar sesión: Pecho", y el tablero sigue debajo.

**CA-009-03a** (RF-009-03, RN-009-04) — racha con meta 4

| Semana | Sesiones |
|---|---|
| Hace 4 semanas | 2 |
| Hace 3 | 4 |
| Hace 2 | 5 |
| La pasada | 4 |
| La actual (va en miércoles) | 1 |

- **Then** la racha es **3 semanas** (la actual todavía no cumple, pero no la rompe).
- **When** termino 3 sesiones más esta semana (llego a 4)
- **Then** la racha es **4 semanas**.

**CA-009-03b** (RN-009-04)
- **Given** la semana pasada hice 3 sesiones con meta 4, y esta semana 0
- **Then** veo "Empieza tu racha esta semana".

**CA-009-03c** (RN-009-04) — sin meta
- **Given** no tengo meta, y entrené al menos una vez en cada una de las 2 semanas anteriores pero no en la de antes
- **Then** la racha es **2 semanas**.

**CA-009-04a** (RF-009-04, RN-009-02, RN-009-03) — hoy es miércoles

Series confirmadas de esta semana (lunes a miércoles):

| Ejercicio | Series |
|---|---|
| Press de banca | 60 × 10, 60 × 8 |
| Sentadilla | 100 × 5, 100 × 5, 100 × 5 |
| Dominadas | 0 × 10 |

La semana pasada, de lunes a miércoles: 2.150 kg (completa: 4.000 kg).

- **Then** el volumen de esta semana es **2.580 kg** (1.080 + 1.500; las dominadas no suman) **y** la comparación dice **+20 %**.
- **And** las series de esta semana son **6**.

**CA-009-04b** (RN-009-03)
- **Given** la semana pasada no entrené de lunes a miércoles
- **Then** se muestra el volumen de esta semana sin porcentaje.

**CA-009-04c** (RF-009-04)
- **Given** meta 4 y 2 sesiones terminadas esta semana
- **Then** el anillo está lleno a la mitad y dice "2 de 4".

**CA-009-05a** (RF-009-05, RN-009-05) — hoy es miércoles 2 de diciembre
- **Given** una sesión el lunes 30 de noviembre, dos el miércoles 25 de noviembre y ninguna el martes 1 de diciembre
- **Then** los cuadritos del 30 nov y del 25 nov están marcados (el del 25 una sola vez), el del 1 dic no, **y** los del jueves 3 al domingo 6 de diciembre no se pintan porque aún no llegan.

**CA-009-06a** (RF-009-06, RN-009-02)
- **Given** volúmenes de las últimas 8 semanas: 3.100, 0, 3.800, 4.200, 3.900, 4.400, 4.000 y 2.580 (la actual)
- **Then** veo 8 barras en ese orden, la semana sin entrenar con barra vacía **y** la última resaltada como "en curso".

**CA-009-07a** (RF-009-07)
- **Given** esta semana confirmé 9 series de Pecho, 4 de Bíceps y 0 de Pierna
- **Then** en el inicio veo las barras Pecho 9, Bíceps 4 y Pierna 0, en ese orden.

**CA-009-08a** (RF-009-08, RN-009-06) — hoy es miércoles 2 de diciembre

| Ejercicio | Récord anterior | Serie nueva |
|---|---|---|
| Press inclinado | 35 × 6 (16 nov) | 37,5 × 5 (30 nov) |
| Curl de bíceps | 15 × 10 (10 nov) | 15 × 12 (1 dic) |
| Remo con barra | — (primera vez) | 50 × 10 (2 dic) |
| Sentadilla | 100 × 5 | 105 × 3 (20 oct) |

- **Then** veo, en este orden: **Curl de bíceps 15 × 12, 1 dic, "+2 reps"** y **Press inclinado 37,5 × 5, 30 nov, "+2,5 kg"**.
- **And** no aparece el remo (la primera serie no es récord superado) ni la sentadilla (es de hace más de 30 días).

**CA-009-08b** (RN-009-06)
- **Given** el récord de Press inclinado es 37,5 × 5 y hoy hago 37,5 × 5
- **Then** no hay récord nuevo (empatar no es superar).

**CA-009-08c** (RF-009-14)
- **Given** ningún récord superado en los últimos 30 días
- **Then** la tarjeta dice "Sin récords nuevos en 30 días" y muestra el último que logré, con su fecha.

**CA-009-09a** (RF-009-09, RN-009-07) — fuerza estimada
- **Given** una sesión de Sentadilla con 100 × 5, 110 × 3 y 90 × 15
- **Then** su punto vale **121,0** (100 × 5 → 116,7; 110 × 3 → 121,0; la de 15 reps no cuenta).

**CA-009-09b** (RN-009-07)
- **Given** una sesión con una sola serie de 125 × 1
- **Then** su punto vale **125,0**.

**CA-009-09c** (RN-009-07) — ejercicio por defecto
- **Given** en las últimas 12 semanas tengo Sentadilla en 6 sesiones y Press de banca en 6, y el press lo hice más recientemente
- **When** abro el inicio por primera vez
- **Then** la fuerza estimada muestra **Press de banca**.
- **When** la cambio a Sentadilla y vuelvo a abrir la app
- **Then** sigue mostrando **Sentadilla**.

**CA-009-09d** (RF-009-14)
- **Given** solo tengo series de peso corporal
- **Then** la tarjeta dice "Registra una serie con peso para ver tu fuerza estimada".

**CA-009-10a** (RF-009-10, RN-009-11)
- **Given** registros de peso de 78,0 (20 nov) y 77,5 (1 dic)
- **Then** veo **77,5 kg** y **−0,5 kg** frente al registro anterior.

**CA-009-11a** (RN-009-08) — bordes de categoría, con estatura 200 cm (amplía CA-003-05b)

| Peso | IMC exacto | Se muestra | Categoría |
|---|---|---|---|
| 73,9 | 18,475 | 18,5 | Bajo peso |
| 74,0 | 18,5 | 18,5 | Normal |
| 99,9 | 24,975 | 25,0 | Normal |
| 100,0 | 25,0 | 25,0 | Sobrepeso |
| 119,9 | 29,975 | 30,0 | Sobrepeso |
| 120,0 | 30,0 | 30,0 | Obesidad I |
| 139,9 | 34,975 | 35,0 | Obesidad I |
| 140,0 | 35,0 | 35,0 | Obesidad II |
| 159,9 | 39,975 | 40,0 | Obesidad II |
| 160,0 | 40,0 | 40,0 | Obesidad III |

**CA-009-11b** (RF-009-11, RN-009-09) — la barra
- **Given** estatura 175 cm y peso 76,0 kg
- **Then** el IMC es **24,8 (Normal)**, el marcador queda a un 32,7 % del ancho de la barra ((24,8 − 15) ÷ 30), y se ven los cortes 18,5, 25, 30, 35 y 40.

**CA-009-11c** (RN-009-09) — fuera de la escala
- **Given** estatura 175 cm y peso 40,0 kg
- **Then** el marcador queda pegado al borde izquierdo **y** dice **13,1 (Bajo peso)**.

**CA-009-11d** (RF-009-11)
- **Given** no tengo estatura
- **Then** en lugar de la barra veo la invitación a agregar mi estatura.

**CA-009-11e** (RF-009-11)
- **When** abro Peso corporal
- **Then** veo la misma barra del IMC en lugar del IMC en texto, con la aclaración "El IMC es orientativo: no distingue músculo de grasa."

**CA-009-12a** (RF-009-12, RN-009-10) — hoy es 2 de diciembre, estatura 175 cm
- **Given** registros de peso: 80,0 (31 oct), 79,0 (2 nov), 78,0 (20 nov), 77,5 (1 dic)
- **Then** el marcador actual dice **25,3** y el tenue, de hace 30 días, **25,8** (el registro del 2 nov).

**CA-009-12b** (RN-009-10)
- **Given** mi primer registro de peso es del 20 de noviembre
- **Then** no hay marcador de hace 30 días.

**CA-009-13a** (RF-009-13)
- **Given** una cuenta nueva sin sesiones
- **When** abro la app
- **Then** veo "Hoy toca" (o "Hoy no tienes rutina") y **Empezar sesión libre**, más una invitación a registrar mi primera sesión, **y** no veo gráficas, ceros ni racha.

**CA-009-15a** (RF-009-15)
- **When** toco la tarjeta de fuerza estimada de Sentadilla
- **Then** llego a la evolución de Sentadilla.

**CA-009-16a** (RF-009-16, RN-009-12) — barra inferior
- **Given** estoy en Inicio
- **When** toco "Progreso"
- **Then** el ícono de Progreso crece y se enciende su halo, el de Inicio vuelve a su tamaño y se apaga, **y** la barra mide lo mismo que antes y ninguna otra pestaña se mueve.

**CA-009-16b** (RNF-009-04, RN-009-12)
- **Then** el halo se distingue del fondo de la barra **y** el nombre de la pestaña elegida tiene un contraste de 4,5:1 o más.

**CA-009-17a** (RF-009-17)
- **Given** el teléfono está en tema claro
- **When** abro la app
- **Then** la veo en tema oscuro: fondo Onyx, tarjetas Obsidian y texto blanco.

**CA-009-17b** (RN-009-13, RNF-009-04) — los colores salen de la paleta
- **Then** los únicos colores de la app son los 5 de la paleta, el blanco y sus grises, el verde y el rojo de error **y** cada par de texto que se usa alcanza 4,5:1 (por ejemplo, blanco sobre Onyx 19,2:1 y gris claro sobre Coal 4,5:1 o más).

**CA-009-18a** (RF-009-18, RN-009-14)
- **When** confirmo una serie de 60 × 10
- **Then** su palomita y su fila se ponen en verde.

**CA-009-18b** (RN-009-14)
- **Given** el volumen de esta semana va en +20 % y el récord nuevo de Press inclinado es "+2,5 kg"
- **Then** los dos se ven en verde.
- **When** el volumen va en −5 %
- **Then** se ve en gris, no en verde ni en rojo.

**CA-009-18c** (RF-009-18)
- **When** escribo un peso de 600 kg (fuera de 0 a 500, RN-006-02)
- **Then** el mensaje de error se ve en rojo, y es lo único rojo de la pantalla.

**CA-RNF-009-02a** (RNF-009-02)
- **Given** abrí la app con señal a las 7:40 y ahora estoy sin señal
- **When** vuelvo al inicio
- **Then** veo el tablero con "Actualizado hoy a las 7:40" **y** puedo empezar la rutina de hoy.

**CA-RNF-009-03a** (RNF-009-03)
- **Given** "Reducir movimiento" activo en el teléfono
- **When** abro la app
- **Then** las cifras, el anillo y las barras aparecen en su valor final, sin animarse.

## 9. Preguntas abiertas

| # | Pregunta | Opciones | Decisión |
|---|---|---|---|
| 1 | ¿Qué colores lleva la app (datos, halo, IMC, errores)? | Un color vivo para los datos · seguir con plata · **la paleta de David** | **La paleta de David** (Sable, Charcoal, Onyx, Obsidian y Coal), **siempre en oscuro**, con blanco y grises claros para que todo contraste, **verde para las series confirmadas y los logros** y **rojo solo para los errores**. El IMC va en tonos de la paleta. Decidido el 2026-12-02 (RN-009-13 y RN-009-14). |
| 2 | ¿Qué gráficas entran? | 7 ideas | **1, 2, 3, 4 y 5:** constancia, volumen por semana, series por grupo, récords recientes y fuerza estimada. Decidido el 2026-12-02. |
| 3 | ¿Cuántas categorías del IMC? | 4 (como hoy) o 6 de la OMS | **6 de la OMS.** Decidido el 2026-12-02. |

**Reglas que definí yo y que puedes cambiar:**
- La racha cuenta semanas, no días, y la semana actual no la rompe mientras esté en curso.
- El volumen no suma las series de peso corporal.
- La comparación del volumen es contra la semana pasada **a esta misma altura**, no contra la semana completa: así un miércoles no se compara contra un domingo.
- El mapa marca entrenado o no entrenado, sin intensidades.
- La primera serie de un ejercicio no es "récord superado".
- La fuerza estimada usa Epley con hasta 12 repeticiones, y el ejercicio que eliges se recuerda en el celular.
- La barra del IMC va de 15 a 45.
- El segundo marcador del IMC es de hace 30 días.
- La pestaña elegida crece un 12 %: más se vería tosco y chocaría con su nombre. Su halo es de luz blanca, porque Sable sobre Onyx no se vería (1,03:1).
- El reparto de la paleta (qué color va en fondo, tarjeta, campo, línea y tinte) y el verde exacto, que fijo en el plan con su contraste medido.
- Un cambio negativo del volumen va en gris, no en rojo: bajar una semana no es un error.

## 10. Checklist antes de aprobar

- [x] Respondí la pregunta 1 (los colores): mi paleta, solo oscuro, verde para lo logrado y rojo para errores.
- [ ] Verifiqué a mano el volumen de CA-009-04a, la fuerza estimada de CA-009-09a y dos filas de la tabla del IMC.
- [ ] Leí las "reglas que definí yo" y estoy de acuerdo o las cambié.
- [ ] No se menciona ninguna tecnología.
- [ ] Cada RF tiene al menos un CA con datos concretos.
- [ ] Puedo explicar con mis palabras cómo se calcula la racha, el volumen y la fuerza estimada.
