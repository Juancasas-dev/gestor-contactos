// Único lugar donde se leen las variables de entorno.
// El resto del código importa `config` y no usa process.env directamente.
export const config = {
  port: Number(process.env.PORT ?? 3000),
};
