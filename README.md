# Gestor de contactos

Aplicación web para administrar los contactos de una empresa: **clientes y
proveedores**, con sus datos y su foto.

- Crear, ver, editar y buscar contactos (por nombre, DNI, teléfono o correo, sin
  importar las tildes).
- Eliminar con confirmación, ver los eliminados y restaurarlos.
- Saber qué usuario creó y modificó cada contacto.
- Acceso solo con usuario y contraseña.

Hecho con Node, Express y TypeScript; React, Vite y Tailwind; PostgreSQL y Prisma.

## Instalación

### Requisitos

- **Node 24** (está declarado en `package.json` y `.nvmrc`).
- Git.
- Una base de datos PostgreSQL: con **Docker**, instalada en tu computadora o en
  la nube (**Neon**).

### 1. Descargar e instalar

```bash
git clone https://github.com/Juancasas-dev/gestor-contactos.git
cd gestor-contactos
npm install
```

### 2. Crear el archivo de configuración

```bash
cp .env.example .env
```

En el símbolo del sistema de Windows (`cmd`) es `copy .env.example .env`.

### 3. Preparar la base de datos

Elige **una** de las tres opciones.

#### Opción A: con Docker

```bash
docker compose up -d --wait
```

No hay que cambiar nada en `.env`. La base queda en el puerto **5433**, para no
chocar con un PostgreSQL que ya use el 5432.

#### Opción B: sin Docker

Con PostgreSQL ya instalado, abre `psql` (en Windows, "SQL Shell") o pgAdmin como
administrador y ejecuta:

```sql
CREATE USER gestor WITH PASSWORD 'cambia_esta_clave';
CREATE DATABASE gestor_contactos OWNER gestor;
```

Luego, en `.env`, cambia el puerto de `DATABASE_URL` al de tu PostgreSQL
(normalmente 5432):

```
DATABASE_URL=postgresql://gestor:cambia_esta_clave@localhost:5432/gestor_contactos
```

#### Opción C: base en la nube (Neon)

No necesita Docker ni instalar PostgreSQL.

1. Crea un proyecto gratuito en [neon.tech](https://neon.tech).
2. Copia la cadena de conexión **sin pooler**: el host no lleva `-pooler`.
3. Pégala en el archivo `.env`, en la línea `DATABASE_URL`. El `.env` está en la
   raíz del proyecto, junto a `package.json`. La cadena debe terminar en
   `?sslmode=require`:

   ```
   DATABASE_URL=postgresql://usuario:clave@ep-nombre.region.aws.neon.tech/neondb?sslmode=require
   ```

4. Continúa con el paso 4: `npm run db:migrate`, `npm run db:seed`,
   `npm run build` y `npm start`.

Avisos:

- **La cadena de conexión es una clave.** No la compartas ni la subas a git. El
  `.env` ya está excluido del repositorio.
- **No ejecutes `npm test` contra una base con datos reales.** Las pruebas crean y
  borran datos directamente en la base que indique `DATABASE_URL`.
- Cualquier PostgreSQL en la nube (por ejemplo Supabase) debería funcionar, pero
  **solo se probó Neon**. Con Supabase hay que usar la conexión directa o el
  session pooler.

### 4. Crear las tablas y los usuarios

```bash
npm run db:migrate
npm run db:seed
```

### 5. Arrancar

```bash
npm run build
npm start
```

Abre <http://localhost:3000> e ingresa con uno de los usuarios de prueba:

| Correo | Contraseña |
|---|---|
| `ana@example.com` | `cambia-esta-clave-1` |
| `luis@example.com` | `cambia-esta-clave-2` |

Salen de `.env`: puedes cambiarlos **antes** de ejecutar `npm run db:seed`. No hay
registro público.

### Otros comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Modo desarrollo, con recarga automática, en <http://localhost:5173> |
| `npm test` | Ejecuta las pruebas. Necesita la base encendida; borra los datos de prueba que crea |
| `docker compose down` | Apaga la base de Docker (los datos se conservan) |

## Reglas de validación y su porqué

Todas se aplican **en el servidor**, porque lo que se valide solo en el navegador
se puede saltar.

| Dato | Regla | Por qué |
|---|---|---|
| Tipo | Cliente o proveedor | Son las dos clases de contacto que se manejan |
| Nombres y apellidos | Obligatorios, hasta 100 caracteres. Solo letras (con tildes, ü y ñ), espacios y apóstrofo entre letras (`D'Angelo`). Sin guion | Evita números y símbolos escritos por error |
| | Varios espacios se reducen a uno y `’` se guarda como `'` | El mismo nombre queda escrito siempre igual |
| DNI | Exactamente 8 dígitos, único | Es el formato del DNI e identifica a la persona |
| Celular | Al menos uno: 9 dígitos y empieza en 9. Único entre contactos | Asegura una forma de comunicarse; un celular es de una sola persona |
| Fijo | Opcional: 9 dígitos con código de ciudad, empieza en 0 (`014567890`). Se puede compartir | Una casa u oficina tiene un fijo para varias personas |
| Teléfonos | Se quitan espacios y guiones. Hasta 5, sin repetir | `987 654 321` y `987654321` son el mismo número |
| Correos | Al menos uno, con formato válido. Hasta 5, sin repetir y únicos entre contactos. Se guardan en minúsculas | `Ana@x.com` y `ana@x.com` son el mismo correo |
| Foto | Obligatoria al crear; al editar se puede reemplazar, no quitar | Todo contacto tiene foto |
| | JPG, PNG o WEBP, revisando el **contenido** del archivo | Cambiar la extensión de un archivo no lo convierte en imagen |
| | Hasta 5 MB | Las fotos de celular suelen pasar de 2 MB |

Un proveedor se registra por su persona de contacto, identificada con DNI; por eso
no se pide RUC.

La unicidad del DNI, el celular y el correo también la garantiza la base de datos.
Así se cumple aunque lleguen dos peticiones al mismo tiempo.

## Decisiones técnicas

- **Monolito.** Un repositorio y, en producción, un solo proceso: Express atiende
  la API y entrega el frontend. Es más fácil de instalar y de explicar.
- **Contraseñas con argon2id.** Cada intento de adivinarlas cuesta bastante
  memoria, lo que frena los ataques con tarjetas gráficas.
- **Sesiones en la base de datos.** El navegador solo guarda un identificador
  aleatorio en una cookie `httpOnly` (JavaScript no puede leerla); la base guarda
  su hash. Cerrar sesión la invalida de inmediato.
- **La sesión vence tras 30 días sin uso** y cada uso renueva el plazo. Quien usa
  la app no tiene que volver a entrar, pero una sesión abandonada (equipo perdido
  o compartido) no queda válida para siempre.
- **Fotos en una carpeta privada** (`uploads/`), con nombre aleatorio. Solo se ven
  con sesión iniciada. Un respaldo debe incluir la base **y** esa carpeta.
- **Borrado lógico.** Eliminar pide confirmación y oculta el contacto, pero
  conserva sus datos y su foto, y se puede restaurar. El motivo: con un borrado
  real la empresa pierde datos. Su DNI, celular y correo quedan reservados; si se
  intentan usar, la app avisa que pertenecen a un contacto que se puede restaurar.
- **Autoría tomada de la sesión**, nunca de lo que envíe el navegador.
- **Búsqueda sin tildes** mediante una columna con el nombre en minúsculas y sin
  tildes. No requiere extensiones de PostgreSQL.

### Límite de intentos de login

Se permiten **5 intentos fallidos cada 15 minutos por IP**. Dejar un campo vacío
no cuenta.

El bloqueo es corto porque una oficina entera suele compartir la IP: uno largo
dejaría fuera a los compañeros de quien se equivocó. Aun así frena la fuerza bruta
(unos 480 intentos al día por IP).

Limitaciones:

- El contador vive en memoria: se reinicia al reiniciar el servidor.
- No se comparte entre varias instancias del servidor.
- Es por IP: quien use muchas IP distintas lo esquiva.
- Detrás de un proxy inverso habría que configurar `trust proxy` de Express; si
  no, todos los usuarios parecerían venir de la misma IP.

## Cómo usé la IA

Usé dos herramientas:

- **Claude en el chat**, para planificar, revisar las propuestas de Claude Code y
  decidir.
- **Claude Code**, para programar: escribió el código y las pruebas, y probó la
  aplicación en el navegador.

La forma de trabajo:

1. Antes de escribir código, dejé las reglas en [CLAUDE.md](CLAUDE.md) y dividí el
   trabajo en pasos pequeños.
2. En cada paso, Claude Code explicaba lo que iba a hacer antes de crear los
   archivos.
3. Ningún commit se hacía sin mi aprobación.
4. Lo que corregía o descartaba quedaba anotado en la
   [bitácora](docs/bitacora.md).

Varias de mis correcciones e ideas surgieron de las conversaciones con Claude en
el chat: las decisiones las tomé yo, pero no todas las propuestas fueron mías.

## Qué se corrigió

Lo más importante. La lista completa está en la [bitácora](docs/bitacora.md).

### Cambios que pedí sobre lo propuesto

| Antes | Cambio |
|---|---|
| Foto sin definir si era obligatoria | Obligatoria al crear |
| Login sin límite de intentos | 5 intentos cada 15 minutos |
| "bcrypt o argon2", sin decidir | argon2id |
| Teléfonos y correos podían repetirse entre contactos | Celular y correo únicos, garantizado en la base |
| Nombres con cualquier carácter | Solo letras, espacios y apóstrofo |
| No registraba quién creaba o modificaba | Autoría y fechas en cada contacto |
| Fotos de 2 MB | 5 MB |
| Borrado definitivo | Borrado lógico, con restauración |
| Paleta azul | Paleta verde, con foto y columnas alineadas en la lista |
| El formulario no evitaba envíos dobles | "Guardar" se deshabilita mientras se envía |
| Login con los avisos del navegador | Avisos propios que dicen qué campo falta |

### Fallos encontrados al verificar

| Fallo | Arreglo |
|---|---|
| Tres clics rápidos en "Guardar" enviaban tres veces, aun con el botón deshabilitado | Un candado que se activa en el acto |
| Buscar `%` o `_` mostraba todos los contactos | Se tratan como texto |
| El servidor anunciaba que usa Express | Cabecera desactivada |

## Cómo se verificó

### Pruebas automáticas: 59

```bash
npm test
```

| Archivo | Pruebas | Qué revisa |
|---|---|---|
| `contactSchema.test.ts` | 30 | Reglas de validación |
| `contacts.test.ts` | 15 | API de contactos: crear, buscar, editar, duplicados, borrado lógico, restaurar y sesión |
| `photo.test.ts` | 11 | Revisión y guardado de fotos |
| `auth.test.ts` | 2 | Avisos del login y límite de intentos |
| `app.test.ts` | 1 | El servidor no anuncia su tecnología |

### Instalación desde cero

Se probó en dos entornos:

| Entorno | Base de datos | Qué se hizo |
|---|---|---|
| macOS | Docker | Clon en una carpeta nueva, instalación, migraciones, seed, pruebas automáticas, compilación, arranque y la prueba manual. También se comprobó que las rutas privadas rechazan las peticiones sin sesión |
| Windows (Node 24) | Neon | Clon, instalación, migraciones, seed, compilación, arranque, inicio de sesión y la prueba manual |

El detalle, requisito por requisito, está en [verificacion.md](docs/verificacion.md).

### Prueba manual

Hecha a mano por el autor, en macOS y en Windows ([lista de pasos](docs/verificacion.md#5-prueba-manual)).
Todos los pasos salieron bien:

- Entrar con una contraseña incorrecta y luego con la correcta.
- Crear un cliente y un proveedor, cada uno con su foto.
- Intentar repetir el DNI.
- Buscar por nombre, DNI, teléfono y correo, con y sin tildes, y buscar `%` sin
  que devuelva todos los contactos.
- Entrar con el segundo usuario, editar un contacto y revisar "Modificado por".
- Eliminar un contacto, buscarlo en "Eliminados" y restaurarlo.
- Cerrar sesión e intentar entrar a `/contactos`.
- Enviar el formulario con campos vacíos.
- Subir un archivo que no es imagen.

### Pendiente de probar

- PostgreSQL instalado localmente en Windows: documentado, no probado.

### Avisos conocidos

- `npm audit` muestra 3 alertas altas por la librería `effect`, que usa la
  herramienta de línea de comandos de Prisma. El arreglo automático obligaría a
  bajar a Prisma 6, así que no se aplicó.
- Puede aparecer un `DeprecationWarning` de la librería `pg`. No afecta el
  funcionamiento.

## Mejoras posibles

**Contactos**

- Importación por bloques desde Excel.
- RUC y razón social para proveedores que sean empresas.
- Autocompletar nombres y apellidos a partir del DNI con un servicio autorizado.
- Verificar que el correo exista (comprobar el dominio o enviar un enlace de
  confirmación).
- Mostrar la lista por páginas cuando haya muchos contactos.

**Usuarios y seguridad**

- Roles, para que solo un administrador pueda eliminar definitivamente.
- Borrado definitivo de datos personales cuando la persona lo pida.
- Bloqueo progresivo del login (esperas cada vez mayores).
- Recuperación de contraseña.

**Fotos e interfaz**

- Comprimir y redimensionar la foto en el servidor. Eso además comprobaría la
  imagen completa y no solo el inicio del archivo.
- Modo oscuro.
