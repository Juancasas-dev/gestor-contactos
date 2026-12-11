# CLAUDE.md — Gestor de contactos (evaluación técnica, 72 h)

Este archivo define cómo trabajar en este repositorio. El autor debe **entender y
sustentar todo el código**, así que la claridad prima sobre la astucia.

## Stack

- **Node 24** (`engines` y `.nvmrc`).
- **Monolito**: un solo repositorio y un solo proceso en producción.
  - Backend: Node + Express + TypeScript.
  - Frontend: React + Vite + Tailwind (en producción, Express sirve el build).
- **Base de datos**: PostgreSQL con Prisma.
- **Docker es opcional**: el proyecto debe instalarse y funcionar también con un
  PostgreSQL local, sin Docker.
- Con Docker: imagen `postgres:18.1`, publicada en el puerto **5433** (el 5432 lo
  usa otro contenedor del autor, que no se toca). Volumen en `/var/lib/postgresql`.
- No instalar PostgreSQL local en la Mac. El autor probará la instalación sin
  Docker al final, en una computadora **Windows**: comandos y scripts deben
  funcionar también ahí.

## Requisitos funcionales

- CRUD y búsqueda de contactos, de tipo **cliente** o **proveedor**.
- Campos: nombres, apellidos, DNI, uno o más teléfonos, uno o más correos y foto.
- La **foto es obligatoria al crear** un contacto. Al editar se puede reemplazar,
  pero no quitar (si no se envía una nueva, se conserva la actual).
- Eliminar es un **borrado lógico**, previa confirmación del usuario (motivo: con
  un borrado real la empresa pierde datos):
  - Se guardan `deletedAt` y `deletedById`; la foto se conserva.
  - Los eliminados no salen en la lista, la búsqueda ni el detalle normal, y no se
    pueden editar.
  - Hay una lista de eliminados y se pueden **restaurar**.
  - Su DNI, celular y correo siguen reservados: el error 409 dice que pertenecen a
    un contacto eliminado que se puede restaurar.
- Cada contacto guarda **qué usuario lo creó** y **quién lo modificó por última
  vez**, con sus fechas, y se muestra en su detalle. El servidor toma el usuario
  de la sesión, nunca de lo que envíe el navegador.

## Reglas de validación (todas se aplican en el servidor)

| Campo     | Regla |
|-----------|-------|
| Nombres y apellidos | Obligatorios, máx. 100 caracteres. Solo letras (incluidas tildes, ü y ñ), espacios y apóstrofo. El apóstrofo solo entre letras (`D'Angelo`), nunca al inicio, al final ni repetido. Sin guion. Varios espacios se reducen a uno. El apóstrofo tipográfico (`’`) se acepta y se guarda como `'`. |
| DNI       | Exactamente 8 dígitos, único en la base de datos. |
| Teléfonos | Al menos un celular: 9 dígitos y empieza en 9. |
| Fijo      | Opcional. Si se envía: 9 dígitos con código de ciudad, empieza en 0 (ej. `014567890`). |
| Correos   | Al menos uno, con formato válido. Se guardan en minúsculas y sin espacios. |
| Foto      | Obligatoria al crear. JPG, PNG o WEBP, máximo 5 MB, validando el **contenido real** (firma del archivo), no solo la extensión o el MIME declarado. |

En teléfonos se quitan espacios y guiones antes de validar. Máximo 5 teléfonos y
5 correos por contacto.

Unicidad (garantizada también en la base de datos):

- Un contacto puede tener varios teléfonos y correos, sin repetirlos.
- El **celular** y el **correo** son únicos entre todos los contactos.
- El **fijo** puede compartirse entre contactos.

El frontend puede validar para dar una mejor experiencia, pero el servidor es la
única fuente de verdad.

## Autenticación y seguridad

- Login **sin registro público**; **dos usuarios de prueba** se crean con el seed.
  Sus credenciales salen de `.env` (con ejemplos en `.env.example`). Ejecutar el
  seed dos veces no duplica usuarios ni falla.
- Contraseñas guardadas con hash **argon2id** (nunca en texto plano).
- El login tiene **límite de intentos**: 5 fallidos cada 15 minutos por IP.
- Si faltan campos, el servidor responde "Ingresa tu correo", "Ingresa tu
  contraseña" o "Ingresa tu correo y contraseña", y **no cuenta** como intento.
  "Credenciales incorrectas" solo si ambos están llenos. El formulario no usa la
  validación nativa del navegador.
- Sesión almacenada en la base de datos; el navegador solo guarda un identificador
  en una cookie `httpOnly`.
- La sesión dura hasta cerrar sesión, con vencimiento de **30 días renovable** con el uso.
- Todas las rutas de la API de contactos y las fotos están protegidas (requieren sesión).
- Secretos y configuración en `.env` (nunca en git); se mantiene un `.env.example`.

## Diseño de la interfaz

- Sencillo y claro, con Tailwind. Paleta **verde** ("Tranquilo y fresco"):
  principal `#047857`, fondo `#f7f8f6`. Vista previa de la
  propuesta (anterior a los ajustes de abajo): `docs/diseno.html`.
- Prioridad **escritorio**, con responsive básico para celular.
- Lista: muestra la **foto** del contacto (iniciales solo si no carga); teléfono,
  correo y tipo alineados en columnas; el correo se ve completo.
- Login: el ejemplo del campo correo es `tu@correo.com`.

## Plan de pasos

Cada paso termina con la revisión del autor y un commit.

0. Repositorio: `git init`, `.gitignore`, remoto, CLAUDE.md y bitácora.
1. Esqueleto del monolito: `server/` y `client/`, TypeScript, scripts, `.env.example`.
2. Base de datos: esquema de Prisma, migraciones y `docker-compose.yml` opcional.
3. Autoría en el esquema (nueva migración) y seed de dos usuarios de prueba, con
   las contraseñas en argon2id.
4. Autenticación: login con límite de intentos, logout, sesión en base de datos,
   cookie `httpOnly` y middleware `requireAuth`.
5. Validación con Zod (DNI, celular, fijo, correos) y pruebas unitarias.
6. Módulo de fotos: recepción en memoria (máx. 5 MB), validación del contenido real,
   guardado y borrado en carpeta privada, y ruta protegida para verlas.
7. API de contactos: listar y buscar (sin distinguir tildes), obtener, crear (con
   foto obligatoria, usando el módulo del paso 6), editar (foto opcional), eliminar
   (borrado lógico), listar eliminados y restaurar. Registra el usuario de la sesión.
8. Frontend: base, login y rutas protegidas.
9. Frontend: lista, búsqueda, detalle (con autoría y fechas), formulario,
   confirmación al eliminar, lista de eliminados y restaurar.
10. Verificación: pruebas de integración y prueba manual guiada.
11. README final.

## README (entregable)

Debe incluir: instalación (con y sin Docker), reglas de validación y su porqué,
decisiones técnicas, cómo se usó la IA, qué se corrigió, cómo se verificó y
mejoras posibles.

Pendiente de incluir:

- Requisito: **Node 24** (declarado en `engines` de `package.json` y en `.nvmrc`).
- Resultado de la prueba sin Docker en Windows.
- Suposición actual: **el contacto es una persona con DNI** (también cuando es
  proveedor).
- Por qué eliminar es un **borrado lógico** y no borra la foto, a diferencia del
  enunciado: la empresa pierde datos.
- Por qué la foto admite **5 MB** y no los 2 MB del enunciado: las fotos de celular
  suelen pasar de 2 MB.
- La sesión **vence tras 30 días sin uso** (cada uso renueva el plazo). Por qué:
  quien usa la app no tiene que volver a entrar, pero una sesión abandonada (equipo
  perdido o compartido) no queda válida para siempre.
- Por qué el bloqueo dura **15 minutos**: el límite es por IP y una oficina entera
  suele compartirla, así que un bloqueo largo dejaría fuera a los compañeros de
  quien se equivocó. Aun así frena la fuerza bruta (máximo unos 480 intentos al día
  por IP).
- Limitaciones del contador de intentos:
  - Vive en memoria: se reinicia al reiniciar el servidor.
  - No se comparte entre varias instancias del servidor.
  - Es por IP: quien use muchas IP distintas lo esquiva.
  - Detrás de un proxy inverso habría que configurar `trust proxy` de Express; si
    no, todos los usuarios parecerían venir de la misma IP.
- En mejoras (no se implementan ahora):
  - Roles, para que solo un administrador pueda eliminar definitivamente.
  - Borrado definitivo de datos personales (cuando la persona lo pida).
  - Importación por bloques desde Excel.
  - Bloqueo progresivo del login (esperas cada vez mayores).
  - Recuperación de contraseña.
  - Comprimir y redimensionar la foto en el servidor.
  - Modo oscuro.
  - Verificar que el correo exista (comprobar el dominio o enviar un enlace de
    confirmación).
  - Autocompletar nombres y apellidos a partir del DNI con un servicio autorizado.
  - RUC y razón social para proveedores que sean empresas.

## Forma de trabajo

- Avanzar por **pasos pequeños** y explicar cada bloque de código.
- **No hacer commit sin la revisión del autor.** Proponer el mensaje y esperar.
- Mensajes de commit **en español**.
- **No reescribir el historial** (nada de `rebase`, `commit --amend`, `push --force`).
- Registrar en `docs/bitacora.md` todo lo que el autor corrija o descarte de las
  propuestas de la IA, con fecha y motivo.
- Repositorio remoto: https://github.com/Juancasas-dev/gestor-contactos.git
- Preferir soluciones simples y explicables; añadir dependencias solo con motivo.
