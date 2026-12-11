# Verificación

Fecha: 10 de diciembre de 2026. Versión verificada: `ea254a1`. Los dos fallos
encontrados se corrigieron después (`02418d8` y `f1b63ac`); con ellos,
`npm test` pasa 59 de 59.

## 1. Instalación desde cero

En una carpeta nueva, clonando el repositorio de GitHub, con una base de datos
vacía y aislada (macOS, Node 24, Docker):

| Paso | Comando | Resultado |
|---|---|---|
| Instalar | `npm install` | Correcto |
| Configurar | `cp .env.example .env` | Correcto |
| Base de datos | `docker compose up -d --wait` | Correcto |
| Tablas | `npm run db:migrate` | 3 migraciones aplicadas |
| Usuarios de prueba | `npm run db:seed` | 2 usuarios creados |
| Pruebas | `npm test` | 57 de 57 |
| Compilar | `npm run build` | Sin errores |
| Producción | `npm start` | Correcto |
| Desarrollo | `npm run dev` | Correcto |

En la verificación se usaron otros puertos para no chocar con la instalación
existente.

### Dónde se probó

| Entorno | Base de datos | Qué se hizo |
|---|---|---|
| macOS | Docker | Todo lo de la tabla anterior y la prueba manual (sección 5) |
| Windows (Node 24) | Neon (nube) | Clon, instalación, migraciones, seed, compilación, arranque, inicio de sesión y la prueba manual (sección 5) |

PostgreSQL instalado localmente en Windows: documentado, no probado.

## 2. Requisitos

"Automática" significa que la cubre `npm test`.

| Requisito | Estado | Cómo se comprobó |
|---|---|---|
| Crear, ver, editar y eliminar contactos | Cumple | Automática (`contacts.test.ts`) y navegador |
| Búsqueda | Cumple | Automática: nombre, DNI, teléfono y correo, sin tildes |
| Tipos cliente y proveedor | Cumple | Automática |
| Nombres y apellidos | Cumple | Automática (`contactSchema.test.ts`) |
| DNI único de 8 dígitos | Cumple | Automática, incluidas dos creaciones simultáneas |
| Al menos un celular (9 dígitos, empieza en 9) | Cumple | Automática |
| Teléfono fijo opcional | Cumple | Automática |
| Al menos un correo | Cumple | Automática |
| Foto JPG, PNG o WEBP, validando el contenido | Cumple | Automática y archivo falso renombrado a `.jpg` (rechazado) |
| Foto de hasta 5 MB | Cumple | Automática; 6 MB rechazado |
| Eliminar con confirmación | Cumple | Navegador |
| Borrado lógico, con restauración | Cumple | Automática: se oculta, se conserva y se puede restaurar |
| Validaciones en el servidor | Cumple | Las pruebas llaman a la API sin pasar por el formulario |
| Login sin registro público | Cumple | No existe ruta de registro (404) |
| Usuario de prueba por seed | Cumple | Seed ejecutado dos veces sin duplicar |
| Sesión en la base con cookie `httpOnly`, 30 días renovables | Cumple | Cabecera `HttpOnly; SameSite=Lax; Max-Age=2592000`; renovación probada en el paso 4 |
| Contraseñas con hash | Cumple | argon2id |
| Rutas y fotos protegidas | Cumple | 9 rutas probadas sin sesión: todas 401 |
| Claves en `.env` y un `.env.example` | Cumple | `.env` nunca estuvo en git |
| Funciona con y sin Docker | Con Docker (macOS) y con Neon (Windows): cumple. PostgreSQL local en Windows: documentado, no probado | Ver "Dónde se probó" |

## 3. Seguridad

- Ningún `.env`, foto subida ni dato real de contactos está en el historial de git.
  Las claves de `.env.example` son de ejemplo.
- Límite de 5 intentos fallidos de login cada 15 minutos.
- `npm audit`: 3 alertas altas por la librería `effect`, que llega a través de la
  herramienta de línea de comandos de Prisma. El arreglo automático obligaría a
  bajar a Prisma 6, por eso no se aplicó.

## 4. Hallazgos

| Hallazgo | Gravedad | Estado |
|---|---|---|
| Buscar `%` o `_` devolvía todos los contactos: eran comodines de la base y no se trataban como texto. | Baja | Corregido (`02418d8`), con prueba |
| El servidor anunciaba que usa Express (cabecera `X-Powered-By`). | Baja | Corregido (`f1b63ac`), con prueba |
| Aparece un `DeprecationWarning` de la librería `pg`, usada por Prisma. | Informativo | No afecta el funcionamiento |

## 5. Prueba manual

Hecha a mano por el autor, **en macOS y en Windows**. Todos los pasos salieron
bien.

| # | Paso | Estado |
|---|---|---|
| 1 | Entrar con una contraseña incorrecta y luego con la correcta | Hecho |
| 2 | Crear un cliente y un proveedor, cada uno con su foto | Hecho |
| 3 | Intentar repetir el DNI | Hecho |
| 4 | Buscar por nombre, DNI, teléfono y correo, con y sin tildes, y buscar `%` sin que devuelva todos los contactos | Hecho |
| 5 | Entrar con el segundo usuario, editar un contacto y revisar "Modificado por" | Hecho |
| 6 | Eliminar un contacto, buscarlo en "Eliminados" y restaurarlo | Hecho |
| 7 | Cerrar sesión e intentar entrar a `/contactos` | Hecho |
| 8 | Enviar el formulario con campos vacíos | Hecho |
| 9 | Subir un archivo que no es imagen | Hecho |
