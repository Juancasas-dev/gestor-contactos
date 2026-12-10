import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Lee el .env de la raíz para saber en qué puerto está Express.
  const env = loadEnv(mode, "..", "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // En desarrollo, todo lo que empiece con /api se reenvía a Express.
      proxy: {
        "/api": `http://localhost:${env.PORT || 3000}`,
      },
    },
  };
});
