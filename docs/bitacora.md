# Bitácora

Registro de lo que corrijo o descarto de las propuestas de la IA.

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
