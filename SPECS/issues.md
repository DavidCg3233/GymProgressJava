# Issues

> Paso 5 del proceso de la clase: los issues son la **materialización de las especificaciones**. Tres tipos:
>
> | Tipo | Cuándo | Qué se hace |
> |---|---|---|
> | **Feature** | Funcionalidad que sale de una spec | Se desarrolla |
> | **Bug** | Se probó y salió mal | Se devuelve para corregir |
> | **Error** | Está mal de raíz | Se borra y se rehace |
>
> Este archivo es el borrador. Un feature se pasa a GitHub Issues solo cuando su spec esté `Aprobada`; ahí se divide en tasks.

## Features

| ID | Feature | Spec | Estado de la spec |
|---|---|---|---|
| F-01 | Empezar una sesión desde una rutina o libre | 006 · RF-006-01, 02, 20, 21 | Aprobada |
| F-02 | Registrar, corregir, agregar y quitar series, precargadas con la última vez | 006 · RF-006-03 a 06, 12 a 14, 24 | Aprobada |
| F-03 | Terminar la sesión (a mano o sola a las 2 horas) y notas | 006 · RF-006-07, 08, 19, 22, 23 | Aprobada |
| F-04 | Historial de sesiones y eliminar | 006 · RF-006-09 a 11, 15 | Aprobada |
| F-11 | Registro sin conexión y sincronización | 006 · RF-006-16 a 18 | Aprobada |
| F-12 | Peso corporal, IMC y peso objetivo | 003 | Aprobada |
| F-05 | Crear, modificar, duplicar y eliminar rutinas con días de la semana | 002 | Aprobada |
| F-06 | Catálogo propio de ejercicios y grupos, con lista predefinida | 002 · RF-002-08 a 10, 14 a 19 | Aprobada |
| F-07 | Progreso: evolución por ejercicio, récords, sesiones por semana con meta, series por grupo | 004 | Aprobada |
| F-08 | Inicio con la rutina de hoy | 004 · RF-004-01 a 03, 07, 10 | Aprobada |
| F-09 | Acceso recordado 7 días, cierre de acceso, cuentas por invitación | rnf.md · RNF-ACC | — (RNF: se automatiza) |
| F-10 | Base del proyecto: stack nuevo, pruebas, migraciones, despliegue | rnf.md · RNF-MAN, RNF-PLA | — (RNF: se automatiza) |

## Errores (v1.0: se borra y se rehace)

Como el stack cambia (de escritorio a web), todo el código de la v1.0 entra aquí. No se corrige: se reemplaza. Los hallazgos quedan como lista de lo que la versión nueva **no puede repetir**, y cada uno ya tiene un RNF o un RF que lo impide.

| Hallazgos | Qué estaba mal de raíz | Lo impide |
|---|---|---|
| H-01, H-02 | Contraseñas legibles y secretos en el repositorio | RNF-SEG-01, RNF-SEG-03 |
| H-03 | Sin control de quién es dueño de cada dato | RNF-ACC-06, RNF-SEG-06 |
| H-04 | Sin cierre de acceso | RNF-ACC-04 |
| H-06 | Sin validación en el servidor | RNF-SEG-04 |
| H-07, H-08, H-09, H-12 | Estadísticas calculadas sobre el plan, porque no existían sesiones | Spec 006 y RF-004-04, 05 |
| H-10, H-11, H-20 | Catálogo de ejercicios compartido y dato de grupo muscular duplicado | RF-002-10 |
| H-15 | Mensajes de error técnicos | RNF-USA-02 |
| H-16 | Dependencias sin versión fija | RNF-SEG-07 |
| H-17, H-18, H-25 | Todo mezclado en una sola clase | RNF-MAN-03 |
| H-19 | El esquema cambiaba solo al arrancar | RNF-MAN-02 |
| H-21 | Errores silenciados y datos personales en la consola | RNF-SEG-08 |
| H-22 | Sin pruebas | RNF-MAN-01 |
| H-05, H-23, H-24 | Transacción poco confiable, código muerto, binarios en Git | Desaparecen con la reescritura |
| H-13, H-14, H-26 | Perfil y peso corporal incompletos | Spec 003, en espera |

## Bugs

Un bug aparece cuando se prueba algo construido contra una spec y no cumple un criterio de aceptación. Se anotan aquí con el ID del criterio que falló (por ejemplo, `CA-006-04a`).

| ID | Criterio que falló | Qué pasó | Estado |
|---|---|---|---|
| B-01 | CA-008-09a (RF-008-08, 09) | Doble toque en "Quitar" borra dos series y "Deshacer" devuelve una. Con toques casi simultáneos, el historial guarda una serie que ya se había borrado | Corregido (T-012-01, 02), desplegado el 2026-12-28 · CA-012-05a y 05c |
| B-02 | RF-009-04 (sin criterio propio) | En 2 de 5 cierres, "Tu progreso" no contó la sesión recién terminada | Corregido (T-012-03), desplegado el 2026-12-28 · CA-012-06a y 06b |
| B-03 | CA-011-05b (RNF-006-06) | Si la app se cierra justo después de confirmar una serie, a veces la serie se ve confirmada y nunca llega al servidor: la pantalla y la cola se guardaban por separado | Corregido (T-012-05), desplegado el 2026-12-28 |
| B-04 | RF-008-03, RN-011-10 | Al empezar otra sesión sin recargar, un ejercicio por tiempo decía "última vez: peso corporal × null" y el sprint llegaba sin tiempo ni metros: el celular guardaba solo peso y reps | Corregido en código, sin desplegar |
| B-05 | RN-009-08 | IMC 24,98: el texto decía "25,0 Normal" y la barra marcaba Sobrepeso, porque usaba el valor redondeado | Corregido en código, sin desplegar |
| B-06 | HU-003-03 | La gráfica del peso separaba igual 2 días que 10 | Corregido en código, sin desplegar |
| B-07 | RN-008-10 | Al escribir el nombre completo de un ejercicio, su sugerencia desaparecía | Corregido en código, sin desplegar |
| B-08 | RNF-USA-02 | En el editor, "El peso debe ser un número." no decía en cuál ejercicio, y los avisos seguían después de corregir | Corregido en código, sin desplegar |
| B-09 | RF-006-07, RN-006-09 | El resumen y el Historial contaban ejercicios sin series confirmadas, y el resumen no separaba las series por tiempo ("12,3 s · 100 m · 11,8 s · 100 m") | Corregido en código, sin desplegar |

De B-04 a B-09 salieron de los usuarios simulados del 2026-12-28 (T-012-15). Lo que cambia un comportamiento ya definido no entra aquí: pide spec nueva.

## Acción pendiente fuera del código

- **Cambiar la contraseña de `root` de MySQL** si la usas en algún otro lugar: está en el historial público de GitHub (H-02) y borrar el archivo no la quita del historial.
