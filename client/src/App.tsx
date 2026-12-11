// Decide qué página mostrar según la dirección y si hay sesión.
import { Navigate, Route, Routes } from "react-router";
import { useAuth } from "./auth";
import { Layout } from "./components/Layout";
import { ContactDetailPage } from "./pages/ContactDetailPage";
import { ContactFormPage } from "./pages/ContactFormPage";
import { ContactsPage } from "./pages/ContactsPage";
import { LoginPage } from "./pages/LoginPage";

export function App() {
  const { user, loading } = useAuth();

  // Sin esto, al recargar se vería el login un instante aunque haya sesión.
  if (loading) return <p className="p-8 text-center text-muted">Cargando…</p>;

  return (
    <Routes>
      {/* Con sesión, el login lleva directo a los contactos. */}
      <Route path="/login" element={user ? <Navigate to="/contactos" replace /> : <LoginPage />} />

      {/* Páginas privadas: sin sesión, todas llevan al login. */}
      <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route path="/contactos" element={<ContactsPage />} />
        <Route path="/contactos/nuevo" element={<ContactFormPage />} />
        <Route path="/contactos/:id" element={<ContactDetailPage />} />
        <Route path="/contactos/:id/editar" element={<ContactFormPage />} />
      </Route>

      {/* Cualquier otra dirección */}
      <Route path="*" element={<Navigate to="/contactos" replace />} />
    </Routes>
  );
}
