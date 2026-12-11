# Bitácora

Registro de lo que corrijo o descarto de las propuestas de la IA.

Varias de estas correcciones e ideas, incluidas las marcadas como mías, surgieron
al revisar las propuestas de Claude Code con Claude en el chat. Las decisiones las
tomé yo.

## 2026-12-09 — Revisión del plan inicial (paso 0)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 1 | El plan no decía si la foto era obligatoria; la API (paso 6) iba antes que las fotos (paso 7). | La foto es obligatoria al crear un contacto. Los pasos 6 y 7 deben ser coherentes con eso: ahora el módulo de fotos va primero y la API de contactos lo usa. |
| 2 | El login no tenía límite de intentos. | Agregar límite de intentos en el login (paso 4). |
| 3 | El teléfono fijo era opcional, sin formato definido. | Si se envía, debe tener 9 dígitos con código de ciudad (ej. `014567890`). |
| 4 | Los correos solo se validaban por formato. | Guardarlos en minúsculas y sin espacios. |
| 5 | Hash de contraseñas con "bcrypt o argon2", sin decidir. | Usar argon2id. |

## 2026-12-10 — Esqueleto del proyecto (paso 1)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 6 | El plan del paso 1 no fijaba la versión de Node. | Declarar Node 24 como versión requerida (`engines` y `.nvmrc`) y mencionarlo en el README. |

## 2026-12-10 — Base de datos (paso 2)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 7 | El plan no fijaba la imagen de PostgreSQL para Docker. | Usar `postgres:18.1`, que ya tengo descargada. |
| 8 | No consideraba que el puerto 5432 estuviera ocupado. | El 5432 lo usa otro contenedor mío, que no se toca: publicar la base en el 5433 y reflejarlo en `.env.example`. |
| 9 | No indicaba dónde montar el volumen. | Desde PostgreSQL 18 se monta en `/var/lib/postgresql`. |
| 10 | Instalar PostgreSQL local para verificar la instalación sin Docker. | Descartado: no instalar PostgreSQL local. |
| 11 | Las tablas no impedían teléfonos ni correos repetidos. | Un contacto puede tener varios, sin repetirlos. |
| 12 | No definía si dos contactos podían compartir datos. | El celular y el correo son únicos entre todos los contactos; el fijo sí puede compartirse. |
| 13 | La unicidad se podía quedar solo en el servidor. | Garantizarla también en la base de datos (índice único parcial para el celular). |
| 14 | Dejar la instalación sin Docker documentada pero sin probar. | La probaré al final del proyecto en una computadora Windows. |

## 2026-12-10 — Autoría de los contactos (propuesta mía)

No corrige una propuesta de la IA: son ideas que agrego yo.

| # | Decisión | Detalle |
|---|----------|---------|
| 15 | Registrar la autoría de cada contacto. | Qué usuario lo creó y quién lo modificó por última vez, con fechas, visible en su detalle. |
| 16 | El seed crea dos usuarios de prueba. | Para poder comprobar la autoría. |
| 17 | Dejar como mejoras en el README. | Permisos para eliminar, registro de quién eliminó e importación por bloques desde Excel. |

## 2026-12-10 — Seed (paso 3)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 18 | El plan no decía de dónde salen las credenciales de prueba. | Salen de `.env`, con ejemplos en `.env.example`. |
| 19 | No decía qué pasa si el seed se ejecuta más de una vez. | Ejecutarlo dos veces no debe duplicar usuarios ni fallar. |

## 2026-12-10 — Autenticación (paso 4)

| # | Propuesta de la IA | Mi decisión |
|---|--------------------|-------------|
| 20 | Límite de 5 intentos fallidos cada 15 minutos. | Aceptado. |
| 21 | No pedía documentar el vencimiento de la sesión. | Explicar en el README que vence tras 30 días sin uso, y por qué. |
| 22 | No explicaba las limitaciones del contador ni la duración del bloqueo. | Documentar las limitaciones y por qué 15 minutos: es por IP y una oficina la comparte. |
| 23 | No incluía estas mejoras. | Agregar como mejoras futuras el bloqueo progresivo y la recuperación de contraseña. |

## 2026-12-10 — Validación (paso 5)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 24 | Nombres y apellidos solo obligatorios y con máximo 100 caracteres, sin limitar los caracteres. | Solo letras (incluidas tildes, ü y ñ), espacios y apóstrofo. Sin guion. |
| 25 | No tenía reglas para el apóstrofo. | Solo entre letras (`D'Angelo`), nunca al inicio, al final ni repetido. El tipográfico (`’`) se acepta y se guarda como `'`. |
| 26 | Solo quitaba los espacios al inicio y al final. | Además, varios espacios seguidos se reducen a uno. |
| 27 | No había pruebas para estos casos. | Agregar pruebas para cada uno. |

## 2026-12-10 — Fotos (paso 6)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 28 | Fotos de hasta 2 MB. | Subir el límite a 5 MB, porque las fotos de celular suelen pasar de 2 MB. |
| 29 | Guardar la foto tal como llega. | Anotar como mejora comprimirla y redimensionarla en el servidor. |

## 2026-12-10 — API de contactos (paso 7)

Motivo del cambio: con un borrado real **la empresa pierde datos**.

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 30 | Eliminar borra el contacto y su foto. | Borrado lógico: guardar `deletedAt` y `deletedById` y conservar la foto. |
| 31 | Un contacto eliminado desaparece. | No sale en la lista, la búsqueda ni el detalle, y no se puede editar; pero hay una lista de eliminados y se puede restaurar. |
| 32 | No había contactos eliminados que ocuparan datos. | Su DNI, celular y correo siguen reservados, y el error 409 debe decir que se puede restaurar. |
| 33 | Mejoras anotadas: "permisos para eliminar" y "registro de quién eliminó". | El registro de quién eliminó ya se implementa. Quedan como mejoras: roles para que solo un administrador elimine definitivamente, y el borrado definitivo de datos personales. |

## 2026-12-10 — Diseño de la interfaz (paso 8)

La IA propuso tres paletas (azul, verde y terracota) y recomendó la azul.

| # | Propuesta de la IA | Mi decisión |
|---|--------------------|-------------|
| 34 | Usar la paleta azul. | Descartada: me quedo con la verde ("Tranquilo y fresco"). |
| 35 | En la lista, círculos con las iniciales. | Mostrar la foto del contacto; las iniciales solo si no carga. |
| 36 | Columnas desalineadas y correo cortado. | Alinear teléfono, correo y tipo en columnas, y mostrar el correo completo. |
| 37 | El ejemplo del login era `ana@example.com`. | Usar `tu@correo.com`. |
| 38 | Diseñar para computadora y celular por igual. | Prioridad escritorio, con responsive básico. |
| 39 | Sin modo oscuro. | Anotarlo como mejora en el README. |

## 2026-12-10 — Pantallas de contactos (paso 9, parte A)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 40 | El plan del formulario no decía qué pasa mientras se envía. | Deshabilitar "Guardar" durante el envío, para evitar registros dobles. |
| 41 | No decía qué pasa con lo escrito si el guardado falla. | No borrar nada del formulario si falla. |

**Encontrado al verificar:** deshabilitar el botón no bastaba. Con tres clics
instantáneos salían tres envíos (uno creaba el contacto y dos recibían 409), porque
el botón tarda un instante en deshabilitarse. Se agregó un candado con `useRef`, que
cambia en el acto; después, tres clics generan un solo envío.

## 2026-12-10 — Avisos del login

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 42 | El login usaba la validación nativa del navegador (globos junto a los campos). | Quitarla y mostrar todos los avisos en la alerta roja, con el mensaje del servidor. |
| 43 | Un solo mensaje para cualquier campo vacío. | "Ingresa tu correo", "Ingresa tu contraseña" o "Ingresa tu correo y contraseña". "Credenciales incorrectas" solo si ambos están llenos. |
| 44 | Un envío con campos vacíos contaba para el límite de intentos. | No debe contar. |

## 2026-12-10 — Hallazgos de la verificación (paso 10)

Fallos del código generado por la IA, encontrados al verificar.

| # | Hallazgo | Corrección |
|---|----------|------------|
| 45 | Buscar `%` o `_` devolvía todos los contactos: la base los tomaba como comodines. | Se tratan como texto (se les antepone `\`), con una prueba. |
| 46 | Cada respuesta anunciaba que el servidor usa Express (cabecera `X-Powered-By`). | Cabecera desactivada, con una prueba. |

## 2026-12-10 — Mejoras futuras (ideas mías)

Se anotan para el README; no se implementan.

| # | Decisión | Detalle |
|---|----------|---------|
| 47 | Verificar que el correo exista. | Comprobando el dominio o con un enlace de confirmación. |
| 48 | Autocompletar nombres por DNI. | Solo con un servicio autorizado. |
| 49 | RUC y razón social para proveedores. | La suposición actual es que el contacto es una persona con DNI. |

## 2026-12-10 — Revisión del README (paso 11)

| # | Propuesta de la IA | Mi corrección |
|---|--------------------|---------------|
| 50 | Una sección "Diferencias con el enunciado" sobre el tamaño de la foto y el borrado. | Eliminarla porque era incorrecta: ambos límites iniciales eran propuestas, no exigencias. El motivo de los 5 MB va en las reglas y el borrado lógico en las decisiones técnicas. |
| 51 | "El contacto es una persona con DNI", presentado como suposición. | Explicarlo así: un proveedor se registra por su persona de contacto, identificada con DNI; por eso no se pide RUC. |
| 52 | La columna de la tabla de correcciones decía "Propuesta de Claude Code". | Llamarla "Antes". |

## 2026-12-11 — Base en la nube (idea mía)

| # | Decisión | Detalle |
|---|----------|---------|
| 53 | Agregar la Opción C al README: base en la nube con Neon. | Se probó en Windows (clon, instalación, migraciones, seed, compilación, arranque e inicio de sesión). Otros PostgreSQL en la nube (Supabase) deberían funcionar, pero solo se probó Neon. |
| 54 | Cambiar el pendiente "instalación sin Docker en Windows". | Ahora: "PostgreSQL instalado localmente en Windows: documentado, no probado". Reemplaza lo anotado en la fila 14. |
