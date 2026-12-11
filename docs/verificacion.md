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
existente. La instalación **sin Docker en Windows** está pendiente.

## 2. Requisitos del enunciado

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
| Tamaño máximo de la foto | **Cambiado a 5 MB** (pedía 2 MB) | Automática; 6 MB rechazado |
| Eliminar con confirmación | Cumple | Navegador |
| Eliminar borra el contacto y su foto | **Cambiado a borrado lógico** | Automática: se oculta, se conserva y se puede restaurar |
| Validaciones en el servidor | Cumple | Las pruebas llaman a la API sin pasar por el formulario |
| Login sin registro público | Cumple | No existe ruta de registro (404) |
| Usuario de prueba por seed | Cumple | Seed ejecutado dos veces sin duplicar |
| Sesión en la base con cookie `httpOnly`, 30 días renovables | Cumple | Cabecera `HttpOnly; SameSite=Lax; Max-Age=2592000`; renovación probada en el paso 4 |
| Contraseñas con hash | Cumple | argon2id |
| Rutas y fotos protegidas | Cumple | 9 rutas probadas sin sesión: todas 401 |
| Claves en `.env` y un `.env.example` | Cumple | `.env` nunca estuvo en git |
| Funciona con y sin Docker | Con Docker: cumple. Sin Docker: pendiente | Falta la prueba en Windows |

Motivos de los dos cambios: las fotos de celular suelen pasar de 2 MB, y con un
borrado real la empresa pierde datos.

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

1. Entra con una contraseña incorrecta y luego con la correcta.
2. Crea un cliente y un proveedor, cada uno con su foto.
3. Intenta repetir el DNI.
4. Busca por nombre sin tildes, por DNI y por teléfono.
5. Entra con el segundo usuario, edita un contacto y revisa "Modificado por".
6. Elimina un contacto, búscalo en "Eliminados" y restáuralo.
7. Cierra sesión e intenta entrar a `/contactos`.
