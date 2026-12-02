# DESIGN.md — GymProgress

| | |
|---|---|
| **Estado** | **Aprobado** con la [spec 007](SPECS/007-rediseno-visual/spec.md) (2026-11-11). **Pulido del 2026-12-02** (fase 5, T-007-19 a 27: pulido, esqueletos, luz y animación de datos; fase 6, T-007-28 a 31: logo, plata y letra de marca): pendiente de tu visto bueno. Lo nuevo va marcado con *(pulido)* |
| **Modo** | *Operate*: la persona completa una tarea, con una mano, entre series |
| **Muestra** | [`docs/diseno/muestra.html`](docs/diseno/muestra.html): la paleta y las piezas clave, en claro y en oscuro |

## 1. La idea

**Calmado en lo visual, denso en los datos.** La pantalla casi no tiene color, ni sombras, ni cajas dentro de cajas. Lo que manda es el tamaño: el peso y las reps son lo más grande, el resto se aparta. Las acciones van en tinta y un toque de plata marca lo que ya está hecho o logrado, así que en una pantalla quieta lo importante salta solo.

Referencias: la densidad de **Hevy** y **Strong** (series como filas de una tabla) con la calma y los patrones del **iPhone** (letra del sistema para leer, barra de pestañas, listas agrupadas).

**Anti-referencias:**
- Tarjetas con borde dentro de tarjetas con borde: la app de hoy.
- Degradados, sombras marcadas y vidrio esmerilado decorativo.
- Emojis como íconos.
- Más de un color "de marca", o plata en todas partes (deja de ser especial).
- Violeta.

### Marca *(pulido, T-007-29)*

El logo es el de David: **una G y una P en itálica con una gráfica que sube**, recortada en negativo (cinco puntos y uno grande al final, dentro del ojo de la P). Va de **plata pulida sobre un cuadro negro**, como el ícono de la app, en los dos temas.
- Está redibujado en SVG (`componentes/Logo.vue`, geometría en `componentes/logo.js`): las letras se dibujan derechas y se inclinan 20°; la gráfica se calcula ya inclinada para que sus puntos sigan siendo círculos.
- Los íconos de la app instalada (favicon, 192, 512, maskable con más aire para Android, y el del iPhone) salen del mismo dibujo con `node scripts/iconos.mjs`.
- El nombre "GymProgress" va en la letra de la marca, en 700 (sección 3).

## 2. Color

*(pulido, T-007-28)* **Tecnológico y moderno: negro, blanco y grises fríos, con plata** (elegido por David el 2026-12-02 con su tarjeta de referencia; reemplaza al dorado del 2026-11-11). El tema sigue al teléfono.
- **Lo que se toca va en tinta:** botones principales negros en claro y blancos en oscuro. Sin color de marca en las acciones.
- **La plata es escasa, y por eso pesa.** Solo en lo que celebra o marca estado: serie confirmada, "hecha hoy", meta cumplida, récords, la línea de las gráficas y el punto de la franja de sesión. En claro es **grafito** (la plata no se ve sobre blanco) y en oscuro, **plata brillante**. Los rellenos llevan un degradado metálico de `--plata-alto` (arriba, donde da la luz) a `--plata`.
- **Grises fríos,** como el acero: la tarjeta de referencia es carbón y plata.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--fondo` | `#F4F4F6` | `#0C0C0E` | Fondo de la pantalla (en oscuro, casi negro: ahorra batería en OLED) |
| `--superficie` | `#FFFFFF` | `#17171A` | Grupos de filas, barra, menús |
| `--superficie-2` | `#EBEBEE` | `#232327` | Controles en reposo (+/−, campos), botón secundario |
| `--elegido` | `#FFFFFF` | `#3A3A40` | *(pulido)* La pestaña elegida de un control segmentado, que se levanta sobre `--superficie-2` |
| `--linea` | `#E2E2E6` | `#2A2A2F` | Separadores de 1 px. Nunca como borde de tarjeta |
| `--tinta` | `#0C0C0E` | `#F4F4F5` | Texto y números |
| `--tinta-suave` | `#5B5B63` | `#A1A1AA` | Etiquetas, fechas, unidades |
| `--acento` | `#0C0C0E` | `#F4F4F5` | Lo que se toca: botón principal, destino actual, enlaces |
| `--acento-alto` | `#3A3A40` | `#FFFFFF` | *(pulido)* El borde de arriba del botón principal, que recibe la luz |
| `--sobre-acento` | `#FFFFFF` | `#0C0C0E` | Texto sobre el acento |
| `--acento-tinte` | `#EBEBEE` | `#232327` | Fondo del botón secundario |
| `--plata` | `#3F3F46` | `#C4C4CC` | Lo hecho, lo logrado |
| `--plata-alto` | `#6B6B74` | `#FAFAFA` | La parte clara del degradado metálico |
| `--sobre-plata` | `#FFFFFF` | `#0C0C0E` | Texto o palomita sobre la plata |
| `--plata-tinte` | `#E6E8EC` | `#26262B` | Fondo de una serie confirmada, "hecha hoy", la franja |
| `--error` | `#B42318` | `#FF8B7B` | Errores y eliminar |
| `--aviso` | `#8A5300` | `#F3C350` | "Sin conexión", pendientes |

*(pulido)* **Fichas del logo:** `--logo-fondo` (el cuadro: negro en claro, un poco levantado en oscuro), `--metal-1` a `--metal-4` (la plata pulida, igual en los dos temas) y `--logo-borde` (un filo de luz solo en oscuro).

*(pulido)* **Fichas de luz** (en `rgba`, porque son luz sobre lo de abajo, no colores propios): `--luz-ambiente` (el velo blanco de arriba), `--luz-marca` (el reflejo metálico de "Hoy toca"), `--borde-arriba` y `--borde-abajo` (el borde de cada superficie), `--borde-marca`, `--sombra-superficie`, `--sombra-boton`, `--sombra-logo` y `--brillo` (lo que recorre el esqueleto).

**Contraste medido** (WCAG, prueba automática de 25 pares por tema): todo texto ≥ 4,5:1, también sobre la parte clara del degradado metálico.

El tema sigue al teléfono (`prefers-color-scheme`); la barra de estado del iPhone y `theme-color` cambian con él.

## 3. Letra

*(pulido, T-007-30)* **Dos letras.** Para leer, la del iPhone: `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`. Para la marca, **Funnel Display** (OFL), la más parecida al nombre del logo: ancha, de "o" redonda y "g" de un piso. Va solo en títulos (h1, h2), la rutina de hoy y las cifras grandes. Va dentro de la app (17 KB, solo latín) y el service worker la guarda: no se descarga de otro sitio y se ve sin señal (RNF-007-05). Se descartó Plus Jakarta Sans porque está en todas partes (el detector de impeccable la marca).

| Rol | Tamaño / alto de línea | Peso | Nota |
|---|---|---|---|
| Título grande | 32 / 38 | 700 | Uno por pantalla, arriba a la izquierda, como en iOS. *(pulido)* Letra de marca, espaciado −0,012 em |
| Título de grupo | 20 / 25 | 600 | Nombre del ejercicio, "Esta semana". *(pulido)* Letra de marca, espaciado −0,012 em |
| Número protagonista | 22–28 / 28–32 | 600–700 | Peso y reps de una serie, "3 de 4", la rutina de hoy. *(pulido)* Espaciado −0,02 em |
| Cuerpo | 17 / 24 | 400 | El tamaño de texto de iOS |
| Etiqueta | 13 / 18 | 500 | "kg", "reps", fechas, encabezados de columna en mayúsculas pequeñas con 0,04 em de espaciado |
| Barra | 11 / 13 | 500 | Nombre de cada destino |

Todos los números llevan **`font-variant-numeric: tabular-nums`** (RN-007-03), para que las columnas no "bailen". Los campos nunca bajan de 16 px: con menos, Safari hace zoom.

*(pulido)* **A mayor tamaño, menos espacio entre letras:** así los títulos se ven firmes y no sueltos. Los títulos usan `text-wrap: balance` y los párrafos `pretty`, para que no quede una palabra sola en la última línea.

## 4. Espacio, forma y profundidad

- **Rejilla de 4 pt:** 4, 8, 12, 16, 20, 24, 32. El margen lateral es de 16 (12 en la sesión en curso, ver Fila de serie); entre grupos van 24.
- **Radios:** 10 para controles y 14 para grupos. Nada es una píldora, salvo la franja de sesión.
- **Profundidad sin sombras:** la superficie se separa del fondo solo por el color. La barra y la franja llevan un velo de fondo al 85 % con desenfoque, como en iOS, y una línea de 1 px arriba.
  - *(pulido)* **Dos excepciones**, ambas con desplazamiento y desenfoque (nunca un halo): `--sombra-elegida` en la pestaña elegida del control segmentado y `--sombra-flotante` en lo que flota sobre la pantalla (el menú de cuenta).
  - *(pulido, T-007-26)* **Reemplazado por "Luz de una sola fuente"**: la luz viene de arriba y al centro, como un foco sobre la barra.
    - El fondo lleva un velo cálido arriba (`--luz-ambiente`) que se desplaza con la página.
    - Cada superficie (`.tarjeta`, `.grupo`) tiene un borde completo en degradado, más claro arriba que abajo, y una sombra baja (`--sombra-superficie`). En oscuro la sombra casi no se ve: la luz se lee en el borde de arriba.
    - El botón principal se ilumina desde arriba (`--acento-alto` → `--acento`) y flota con `--sombra-boton`: es el único botón con luz propia.
    - Lo único con luz propia en el Inicio es "Hoy toca": un reflejo metálico desde su esquina de arriba y el borde de arriba más marcado.
    - Nunca: halos de color sin desplazamiento, vidrio como adorno, texto en degradado, rayas de un solo lado.
- *(pulido)* **Líneas finas:** `--grueso-linea` vale 1 px y 0,5 px en pantallas Retina, como los separadores del iPhone.
- *(pulido)* **Lo que dibuja el navegador también lleva la paleta:** la selección de texto en `--plata-tinte`, el cursor de los campos en `--plata` y la barra de desplazamiento fina en `--linea`.
- **Objetivos táctiles:** mínimo 44 × 44, con 8 de separación (RNF-007-02). Un control unido `− número +` cuenta como uno: sus tres partes miden 44 de alto, se tocan por dentro y llevan 8 de aire hacia afuera.

## 5. Componentes

### Barra inferior (RF-007-01)
- Cuatro destinos iguales: Inicio, Rutinas, Progreso, Historial.
- Ícono de 24 px con trazo de 1,75 y su nombre debajo.
- 49 pt de alto, más la zona inferior del iPhone (`env(safe-area-inset-bottom)`).
- El destino actual va en acento; los demás, en tinta suave.

### Franja de sesión (RF-007-03)
- Va sobre la barra, con 8 de margen.
- Una píldora en `--plata-tinte` con un punto de plata, "Pecho · 35 min" y un chevrón.
- Se toca entera.

### Encabezado
- Título grande a la izquierda y, como mucho, una acción a la derecha (cuenta en el Inicio, "Minimizar" en la sesión).
- Sin línea debajo.
- *(pulido)* **Barra compacta:** cuando el título grande sale por arriba, aparece una barra de 44 px con el mismo título centrado (17 px, 600), velo de `--fondo` al 82 % con desenfoque y una línea fina debajo. Aparece y se va con un fundido de 160 ms; no sigue al dedo. Tocarla vuelve arriba. Es solo visual (`aria-hidden`): el h1 ya nombra la pantalla. La sesión en curso también usa este encabezado.

### Control segmentado *(pulido)*
- Fondo `--superficie-2`, 2 px de aire y radio de 10.
- La pestaña elegida es una marca en `--elegido` con `--sombra-elegida`, que se **desliza** (280 ms, `--curva-deslizar`) en vez de saltar. Texto en tinta y 600; las demás, en tinta suave y 500.
- Lo usa Progreso (Entrenamiento · Peso). *(T-007-25)* También Evolución (Serie más pesada · Volumen) y "Guardar como rutina", que tenían cada uno su propio estilo.
- Cada pestaña mide 44 de alto; el riel, 48.

### Esqueleto de carga *(pulido, T-007-25)*
- Mientras llegan los datos se ve la **silueta** de lo que viene (bloques en `--superficie-2` dentro de las mismas superficies), nunca "Cargando…" suelto ni un indicador girando. Formas: Inicio, Progreso, Peso, Evolución y lista (Historial).
- Aparece solo si la espera pasa de 200 ms: lo que carga rápido no parpadea.
- Una luz (`--brillo`) lo recorre de izquierda a derecha cada 1,6 s. Con "Reducir movimiento", queda quieto.
- Para los lectores de pantalla es un `role="status"` que dice "Cargando…"; los bloques están ocultos.

### Grupo de filas
- Superficie con radio de 14 y filas separadas por `--linea`, con 16 de sangría a la izquierda.
- Reemplaza a todas las "tarjetas" de hoy. Un grupo nunca contiene otro grupo.

### Fila de serie (RF-007-05, 06)
Rejilla de tres columnas: `peso 1,2fr | reps 1fr | ✓ 44 px`, con 8 entre columnas y 8 a los lados del grupo. La columna de peso es más ancha porque "32,5" ocupa más que "10". En esta pantalla el margen lateral baja a 12: es la única forma de que los +/− de 44 quepan en 375 px con 8 de separación (RNF-007-02), medido en la muestra. Cada valor es `− número +`, con los +/− de 44 × 44.

- **El número de la serie va dentro del círculo de confirmar:** no hay columna aparte. Con 44 px por botón no caben cinco columnas en 375 px, y así el círculo dice a la vez qué serie es y si está hecha.
- **Encabezado de columnas** en etiqueta: KG · REPS.
- **Pendiente:** los +/− en `--superficie-2` y el círculo con contorno y el número de la serie adentro ("3").
- **Control unido** `− número +` (decidido el 2026-11-16): los +/− de 44 × 44 y, entre ellos, el número de al menos 44 × 44 que se toca para escribirlo. Cifras de 20 px; con 5 caracteres ("472,5") bajan a 16 px para no recortarse (nunca menos: con menos de 16 px Safari hace zoom).
- **Confirmada:**
  - la fila con fondo `--plata-tinte`;
  - el círculo relleno de plata (con su degradado metálico) con la palomita en lugar del número;
  - el texto "Hecha" para lectores de pantalla;
  - los +/− se ocultan y solo queda el número. Así se distingue en escala de grises (CA-007-06a).
- **Origen del valor** ("última vez", "de la rutina"): etiqueta debajo del número, en tinta suave.

### Botones
| Tipo | Aspecto | Uso |
|---|---|---|
| Principal | Relleno de acento, texto `--sobre-acento`, 50 de alto, ancho completo | Una sola acción por pantalla: "Empezar Pecho", "Guardar", "Terminar" |
| Secundario | Fondo `--acento-tinte`, texto en acento | "+ Serie", "+ Ejercicio" |
| Texto | Sin fondo, texto en acento | "Editar", "Cancelar" |
| Peligro | Texto en `--error`; relleno solo en la confirmación final | "Eliminar" |

Al presionar, el botón se oscurece un 8 % y baja al 97 % de escala en 120 ms. Sin rebotes. *(pulido)* Con mouse (y solo con mouse), el paso por encima aclara el botón y subraya los de texto.

*(pulido)* **En la lista de rutinas,** "Empezar" es secundario y va a la derecha del nombre: tres botones principales grandes, uno por rutina, competían entre sí. "Eliminar" va en `--error`, como todo peligro.

### Campos
- Fondo `--superficie-2` sin borde, radio de 10 y 44 de alto.
- Etiqueta encima, en el estilo etiqueta.
- El error va debajo del campo, en `--error`.
- *(pulido)* Enfocado: un anillo interior de 1,5 px en acento, también al tocarlo.
- *(pulido, T-007-26)* El selector se ve igual que los demás campos: sin el borde ni la flecha del sistema, con una flecha propia en `--tinta-suave`.

### Mensajes
- **Sin conexión y pendientes:** una línea con un punto de color `--aviso`, no una caja de color.
- **Errores:** texto en `--error` junto a lo que falló.

### Gráficas
- Línea de 2 px en plata y puntos de 4 px; el elegido, de 6 px y relleno.
  - *(pulido)* Puntos de 4,5 px y el elegido de 10 px con un aro del color de la superficie, más una guía punteada hasta abajo. Cada punto se toca en un círculo invisible de 18 px.
- Rejilla con 3 líneas de `--linea`, sin ejes dibujados. *(pulido)* Sin caja de fondo detrás de la gráfica.
- *(pulido, T-007-26)* Bajo la línea, un área de luz plateada que va del 20 % arriba a nada en la base.
- El objetivo va en línea discontinua en tinta suave.
- Las barras de semanas: en `--superficie-2` y, si cumplen la meta, de metal (degradado de `--plata-alto` a `--plata`).

### Estado vacío
Una frase y una acción principal, sin ilustraciones.

## 6. Íconos

Son propios, en SVG dentro de la app (RNF-007-05): trazo de 1,75, extremos redondeados, 24 px. Solo los que hacen falta:
- los cuatro de la barra (casa, lista, gráfica de línea, reloj);
- más, menos, palomita, chevrón, cuenta y minimizar.

*(pulido)* **Ningún signo de teclado hace de ícono:** los +/− del control unido, la ✕ del historial de peso, la › de los récords, la ✓ de "Hecha hoy" y el ■ de la leyenda pasaron a íconos propios o a formas dibujadas con CSS.

## 7. Movimiento

- Todo dura entre 150 y 200 ms, con salida suave (`cubic-bezier(.2,.8,.2,1)`).
  - *(pulido)* La curva pasa a `cubic-bezier(.23, 1, .32, 1)`: arranca más rápido y frena más suave, así la app responde al instante. Los toques duran 120 ms (`--duracion-toque`); lo que se desliza usa `--curva-deslizar` (la del iPhone).
- Cambiar de pantalla es un fundido de 150 ms. Confirmar una serie llena el ✓ en 150 ms.
  - *(pulido)* La pantalla entra en 220 ms: aparece y sube 6 px. Al confirmar, el círculo se llena de plata y la palomita crece y se dibuja de izquierda a derecha en 260 ms. Se anima la palomita, nunca el botón: el círculo mide 44 × 44 todo el tiempo.
  - *(pulido)* Al presionar, se marca al instante (0 ms) y al soltar se desvanece: lo que se toca decenas de veces por sesión (+/−, filas, pestañas) nunca hace esperar.
  - *(pulido)* El menú de cuenta nace desde su botón (arriba a la derecha), en 180 ms.
  - *(pulido, T-007-27)* Lo que llega después del esqueleto aparece con un fundido de 240 ms, sin moverse.
  - *(pulido, T-007-27)* **Un momento por pantalla de datos:**
    - En Progreso, las 12 semanas crecen desde la base, de la más vieja a esta semana (560 ms, 28 ms entre una y otra), y su número aparece cuando la barra ya llegó. Después crecen las barras de grupos.
    - En las gráficas, la línea se dibuja de la primera sesión a la última en 900 ms, el área de luz aparece con ella y los puntos al final.
    - Solo al llegar los datos: cambiar la meta no lo repite; cambiar de "Serie más pesada" a "Volumen", o registrar un peso, vuelve a dibujar la línea.
  - *(pulido, T-007-31)* En Acceso, la presentación: el logo aparece desde 0,92 de escala y después el nombre y el lema suben 8 px, escalonados 70 ms (520 ms). Se ve una vez por sesión.
- Nada se anima al hacer desplazamiento, y nada se mueve solo. *(pulido)* La única excepción es la barra compacta del encabezado, que aparece cuando el título sale; no sigue al dedo.
- Con "Reducir movimiento", todo es instantáneo (RNF-007-04).

## 8. Cómo se comprueba

- Contraste medido en cada pantalla, en los dos temas.
- Recorrido a 375 px en claro y en oscuro.
- La prueba automática de modo avión (T-006-34) sigue pasando.
- Toques contados para confirmar una serie (RNF-007-03).
