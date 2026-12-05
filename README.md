# GymProgress

App web para el iPhone que registra mis sesiones de gimnasio serie por serie, **funciona sin señal** y me muestra el progreso: racha, volumen, récords, fuerza estimada y peso corporal con IMC.

Se instala desde Safari como app (PWA), está publicada en Railway y la uso en el gimnasio con mi cuenta. Reemplaza a la v1.0, una app de escritorio en Java que solo guardaba el plan de las rutinas; está archivada en [`legacy/`](legacy/README.md) con la etiqueta `v1.0`.

<p>
  <img src="docs/img/inicio.png" alt="Inicio: la rutina de hoy, empezar una sesión libre y las cifras de la semana" width="260">
  <img src="docs/img/sesion.png" alt="Sesión en curso: una serie confirmada en verde y la siguiente por registrar" width="260">
  <img src="docs/img/tablero.png" alt="Tablero del Inicio: constancia de 12 semanas y volumen por semana" width="260">
</p>

## Qué hace

| Funcionalidad | Detalle | Spec |
|---|---|---|
| Sesiones | Sesión libre o desde una rutina; cada serie viene precargada con lo que hice la última vez o con mi récord; se confirma con un toque; cierre automático a las 2 horas; notas; historial | [006](SPECS/006-sesiones/spec.md), [008](SPECS/008-record-y-sesion-a-rutina/spec.md) |
| Sin señal | Todo se guarda primero en el celular (IndexedDB) y una cola lo sube cuando vuelve la conexión, sin duplicar ni perder series | [006](SPECS/006-sesiones/spec.md) |
| Rutinas | Rutinas por día de la semana, catálogo propio con 40 ejercicios de base, "Hoy toca" y guardar una sesión libre como rutina | [002](SPECS/002-rutinas/spec.md), [008](SPECS/008-record-y-sesion-a-rutina/spec.md) |
| Progreso | Evolución por ejercicio, récords, sesiones por semana frente a una meta y series por grupo muscular | [004](SPECS/004-panel-y-estadisticas/spec.md) |
| Cuerpo | Peso diario, IMC con sus 6 tramos de la OMS y peso objetivo | [003](SPECS/003-progreso-corporal/spec.md) |
| Inicio como tablero | Racha, cifras de la semana, mapa de constancia, volumen, récords recientes y fuerza estimada (1RM); cada tarjeta lleva a su detalle | [009](SPECS/009-inicio-dashboard/spec.md) |
| Diseño | Tema claro y oscuro según el iPhone, barra inferior, objetivos de 44 px y "Reducir movimiento" respetado | [007](SPECS/007-rediseno-visual/spec.md), [DESIGN.md](DESIGN.md) |
| Cuentas | Acceso recordado 7 días, bloqueo tras 5 intentos fallidos, cuentas solo por invitación desde el panel del dueño | [rnf.md](SPECS/rnf.md) |

## Stack

| Capa | Tecnología |
|---|---|
| Servidor | Python, Django 5.2, Django REST Framework, PostgreSQL 16, django-axes |
| Pantalla | Vue 3.5 y Vite 7 como PWA (`vite-plugin-pwa`): service worker, IndexedDB y una cola de pendientes |
| Pruebas | pytest, Vitest y Playwright en WebKit, el motor de Safari |
| Infraestructura | Docker y Docker Compose, Railway, GitHub Actions y un respaldo diario cifrado con GPG |

Las reglas de negocio (récords, racha, IMC, 1RM, validación de series) son funciones puras en `backend/reglas/` y `frontend/src/reglas/`, sin base de datos ni pantalla, así que se prueban solas.

## Calidad

- **Unas 1.300 pruebas:** unas 800 del servidor, unas 490 de la pantalla y 32 de flujo completo. Cada una nombra el criterio de aceptación de la spec que verifica.
- **Prueba de modo avión de verdad:** el e2e apaga el contenedor del servidor a mitad de una sesión, sigue registrando, cierra y abre la app, y comprueba que todo llega cuando vuelve la señal.
- **4 revisiones en cada PR:** el servidor en Docker con PostgreSQL, la pantalla (Vitest y compilación), la imagen de producción con el e2e, y gitleaks para que no se suban secretos.
- **Seguridad:** contraseñas con hash, validación en el servidor aunque la pantalla también valide, cada dato filtrado por su dueño, Content-Security-Policy sin `unsafe-inline`, HTTPS obligatorio y dependencias auditadas en el CI.

## Cómo se desarrolla: Spec-Driven Development

Ningún cambio de comportamiento se programa sin un requisito escrito y verificable:

```
requisitos  →  RF / RNF  →  spec  →  plan  →  tasks  →  TDD  →  PR con CI en verde  →  despliegue
```

Yo escribo los requisitos con mis palabras, apruebo cada spec y cada plan, reviso lo entregado y lo pruebo en el iPhone. El código lo genera Claude Code a partir de las specs, con pruebas escritas primero. Cada tarea es un commit, y su bitácora anota qué se entendió y qué cambió.

| Documento | Responde |
|---|---|
| [`SPECS/README.md`](SPECS/README.md) | Estado de cada spec y avance de sus tareas |
| [`SPECS/requirements.md`](SPECS/requirements.md) | Qué pedí, con mis palabras, clasificado en RF y RNF |
| [`SPECS/rnf.md`](SPECS/rnf.md) | Plataforma, acceso, seguridad y rendimiento, en forma medible |
| [`docs/constitucion.md`](docs/constitucion.md) | Las reglas que valen para todo el proyecto |
| [`docs/vision.md`](docs/vision.md) | Para quién es y qué queda fuera |
| [`docs/as-is/hallazgos.md`](docs/as-is/hallazgos.md) | Los errores de la v1.0 que la v2 no puede repetir |

## Cómo ejecutarlo

**Servidor**, sin Docker, con SQLite:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows  ·  source .venv/bin/activate en Linux / macOS
pip install -r requirements-dev.txt
python manage.py migrate --settings=config.settings_local
python manage.py createsuperuser --settings=config.settings_local
python manage.py runserver --settings=config.settings_local
```

**Pantalla**, en otra terminal (Vite manda `/api` y `/panel` al servidor local):

```bash
cd frontend
npm ci
npm run dev
```

**Con Docker y PostgreSQL**, como en el CI: copia `deploy/.env.example` a `deploy/.env` y corre `docker compose up` dentro de `deploy/`.

**Pruebas:** `pytest` en `backend/`, `npm test` en `frontend/`; el flujo completo con Playwright está explicado en [`frontend/playwright.config.js`](frontend/playwright.config.js).

## Estructura

```
GymProgressJava/
├── backend/          # Django: cuentas, sesiones, rutinas, progreso, cuerpo
│   ├── reglas/       # reglas de negocio puras
│   └── tests/        # cada prueba nombra el criterio de la spec que verifica
├── frontend/         # Vue 3 + Vite como PWA
│   ├── src/reglas/   # las mismas reglas en JavaScript, para funcionar sin señal
│   └── e2e/          # Playwright en WebKit
├── deploy/           # Docker Compose y el respaldo cifrado
├── SPECS/            # requisitos, RNF y una carpeta por spec (spec, plan, tasks)
├── docs/             # constitución, visión, guía SDD e ingeniería inversa de la v1.0
└── legacy/           # v1.0 en Java (archivada)
```

## Autor

David Fernando Calambás Gómez · [GitHub](https://github.com/DavidCg3233)
