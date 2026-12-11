// Lista de contactos con buscador, filtro por tipo y vista de eliminados.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api";
import { Avatar } from "../components/Avatar";
import { TypeBadge } from "../components/TypeBadge";
import { formatDate } from "../format";
import type { Contact, ContactType } from "../types";

type Filter = ContactType | "" | "ELIMINADOS";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "CLIENTE", label: "Clientes" },
  { value: "PROVEEDOR", label: "Proveedores" },
  { value: "ELIMINADOS", label: "Eliminados" },
];

// Las mismas columnas para el encabezado y cada fila, así quedan alineadas.
// En celular son solo dos: la foto y, a su lado, todo lo demás apilado.
const COLUMNS =
  "grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 px-4 md:grid-cols-[2.5rem_minmax(0,1.3fr)_7rem_minmax(0,1.7fr)_6.5rem]";

export function ContactsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("");
  const showingDeleted = filter === "ELIMINADOS";
  const [contacts, setContacts] = useState<Contact[] | null>(null); // null = cargando
  const [error, setError] = useState("");

  // Se vuelve a consultar cuando cambia la búsqueda o el filtro.
  useEffect(() => {
    let outdated = false;
    // Espera 300 ms sin teclear, para no consultar en cada letra.
    const timer = setTimeout(() => {
      // Los eliminados tienen su propia ruta; los demás filtros van como "type".
      const path = showingDeleted ? "/contacts/deleted" : "/contacts";
      const query = new URLSearchParams({ search, type: showingDeleted ? "" : filter });
      api<{ contacts: Contact[] }>(`${path}?${query}`)
        .then((data) => {
          if (outdated) return; // ya se pidió otra búsqueda
          setContacts(data.contacts);
          setError("");
        })
        .catch((e) => {
          if (outdated) return;
          // Sesión terminada: al recargar, la app muestra el login.
          if (e.status === 401) window.location.reload();
          else setError(e.message);
        });
    }, 300);

    // React ejecuta esto antes de repetir el efecto.
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [search, filter, showingDeleted]);

  function chooseFilter(value: Filter) {
    if (value === filter) return;
    setContacts(null); // no mostrar la lista anterior mientras llega la nueva
    setFilter(value);
  }

  async function restore(contact: Contact) {
    try {
      await api(`/contacts/${contact.id}/restore`, { method: "POST" });
      // Ya no está eliminado: se quita de esta lista.
      setContacts((list) => list?.filter((c) => c.id !== contact.id) ?? null);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Contactos</h1>
        <Link
          to="/contactos/nuevo"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong"
        >
          + Nuevo contacto
        </Link>
      </div>

      <input
        type="search"
        aria-label="Buscar contactos"
        placeholder="Buscar por nombre, DNI, teléfono o correo…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 focus:border-primary focus:outline-2 focus:outline-primary-soft"
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.label}
            onClick={() => chooseFilter(option.value)}
            aria-pressed={filter === option.value}
            className="cursor-pointer rounded-full border border-line bg-white px-3 py-1 text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-white"
          >
            {option.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {contacts === null ? (
        !error && <p className="text-muted">Cargando…</p>
      ) : contacts.length === 0 ? (
        <p className="rounded-xl border border-line bg-white p-8 text-center text-muted">
          {search || filter ? "No se encontraron contactos." : "Todavía no hay contactos."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className={`${COLUMNS} hidden border-b border-line py-2 text-xs font-semibold text-muted md:grid`}>
            <span />
            <span>Nombre</span>
            <span>Teléfono</span>
            <span>Correo</span>
            <span>Tipo</span>
          </div>
          <ul className="divide-y divide-line">
            {contacts.map((contact) => (
              <li key={contact.id}>
                {showingDeleted ? (
                  <div className={`${COLUMNS} items-center py-3 text-sm`}>
                    <RowContent contact={contact} onRestore={() => restore(contact)} />
                  </div>
                ) : (
                  <Link
                    to={`/contactos/${contact.id}`}
                    className={`${COLUMNS} items-center py-3 text-sm hover:bg-page`}
                  >
                    <RowContent contact={contact} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Las celdas de una fila. Si recibe onRestore, es un contacto eliminado.
function RowContent({ contact, onRestore }: { contact: Contact; onRestore?: () => void }) {
  // En la lista se muestra el primer celular y el primer correo.
  const phone = contact.phones.find((p) => p.type === "CELULAR");

  return (
    <>
      <div className="row-span-4 self-start md:row-span-1 md:self-center">
        <Avatar contact={contact} />
      </div>
      <div>
        <p className="font-semibold">
          {contact.firstName} {contact.lastName}
        </p>
        <p className="text-xs text-muted">DNI {contact.dni}</p>
        {contact.deletedAt && (
          <p className="text-xs text-red-700">
            Eliminado por {contact.deletedBy} el {formatDate(contact.deletedAt)}
          </p>
        )}
      </div>
      <span>{phone?.number}</span>
      {/* break-all: un correo largo baja de línea en vez de cortarse. */}
      <span className="break-all">{contact.emails[0]}</span>
      <span className="flex flex-col items-start gap-1">
        <TypeBadge type={contact.type} />
        {onRestore && (
          <button
            onClick={onRestore}
            className="cursor-pointer text-xs font-semibold text-primary-strong underline"
          >
            Restaurar
          </button>
        )}
      </span>
    </>
  );
}
