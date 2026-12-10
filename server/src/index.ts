import { app } from "./app.js";
import { config } from "./config.js";

// Solo arranca el servidor. La app se define en app.ts para poder
// probarla sin abrir un puerto.
app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`Servidor escuchando en http://localhost:${config.port}`);
});
