// Marco común de las páginas privadas: la barra superior y, debajo, la página.
import { Link, Outlet } from "react-router";
import { useAuth } from "../auth";

export function Layout() {
  const { user, logout } = useAuth();

  function handleLogout() {
    logout().catch(() => alert("No se pudo cerrar la sesión. Inténtalo de nuevo"));
  }

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/contactos" className="font-bold text-primary-strong">
            Gestor de contactos
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {/* En pantallas angostas el correo se oculta. */}
            <span className="hidden text-muted sm:inline">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="cursor-pointer font-semibold text-primary-strong hover:underline"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Aquí React Router coloca la página que corresponde a la dirección. */}
        <Outlet />
      </main>
    </>
  );
}
