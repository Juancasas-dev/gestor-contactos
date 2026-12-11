// Detalle de un contacto (/contactos/:id), con su autoría y el botón de eliminar.
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { TypeBadge } from "../components/TypeBadge";
import { formatDate } from "../format";
import type { Contact } from "../types";

export function ContactDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contact, setContact] = useState<Contact | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api<{ contact: Contact }>(`/contacts/${id}`)
      .then((data) => setContact(data.contact))
      .catch((e) => {
        if (e.status === 401) window.location.reload();
        else setError(e.message);
      });
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api(`/contacts/${id}`, { method: "DELETE" });
      navigate("/contactos");
    } catch (e) {
      setError((e as Error).message);
      setConfirming(false);
      setDeleting(false);
    }
  }

  const back = (
    <Link to="/contactos" className="text-sm font-semibold text-primary-strong hover:underline">
      ← Volver a la lista
    </Link>
  );
  const errorBox = error && (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      {error}
    </p>
  );

  if (!contact) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {back}
        {errorBox || <p className="text-muted">Cargando…</p>}
      </div>
    );
  }

  const fullName = `${contact.firstName} ${contact.lastName}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {back}
      {errorBox}

      <div className="rounded-xl border border-line bg-white p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <img
            src={contact.photoUrl}
            alt={`Foto de ${fullName}`}
            className="size-32 shrink-0 rounded-xl bg-primary-soft object-cover"
          />
          <div className="space-y-2 text-center sm:text-left">
            <h1 className="text-2xl font-bold">{fullName}</h1>
            <TypeBadge type={contact.type} />
            <p className="text-muted">DNI {contact.dni}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
          <Data label="Teléfonos">
            {contact.phones.map((phone) => (
              <p key={phone.number}>
                {phone.number}{" "}
                <span className="text-xs text-muted">
                  {phone.type === "CELULAR" ? "Celular" : "Fijo"}
                </span>
              </p>
            ))}
          </Data>
          <Data label="Correos">
            {contact.emails.map((email) => (
              <p key={email} className="break-all">
                {email}
              </p>
            ))}
          </Data>
        </dl>

        <div className="mt-6 space-y-1 border-t border-line pt-4 text-xs text-muted">
          <p>
            Creado por {contact.createdBy} el {formatDate(contact.createdAt)}
          </p>
          <p>
            Modificado por {contact.updatedBy} el {formatDate(contact.updatedAt)}
          </p>
        </div>
      </div>

      <div className="flex justify-between gap-3">
        <button
          onClick={() => setConfirming(true)}
          className="cursor-pointer rounded-lg border border-red-200 bg-white px-4 py-2 font-semibold text-red-700 hover:bg-red-50"
        >
          Eliminar
        </button>
        <Link
          to={`/contactos/${contact.id}/editar`}
          className="rounded-lg bg-primary px-6 py-2 font-semibold text-white hover:bg-primary-strong"
        >
          Editar
        </Link>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`¿Eliminar a ${fullName}?`}
          text="Dejará de aparecer en la lista. Podrás restaurarlo desde Eliminados."
          confirmLabel={deleting ? "Eliminando…" : "Eliminar"}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

function Data({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
