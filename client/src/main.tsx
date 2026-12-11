import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { AuthProvider } from "./auth";
import "./index.css";

// Monta la aplicación de React dentro del <div id="root"> de index.html.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* BrowserRouter: permite varias páginas. AuthProvider: sabe quién eres. */}
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
