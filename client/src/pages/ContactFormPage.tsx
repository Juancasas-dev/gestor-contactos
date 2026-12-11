// Formulario para crear (/contactos/nuevo) y editar (/contactos/:id/editar).
// Las reglas las aplica el servidor; aquí se muestran sus respuestas.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api, ApiError } from "../api";
import type { Contact, ContactType, Phone } from "../types";

const MAX_ITEMS = 5;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 focus:border-primary focus:outline-2 focus:outline-primary-soft";
const addClass = "cursor-pointer text-sm font-semibold text-primary-strong hover:underline";
const removeClass = "cursor-pointer rounded-lg border border-line px-3 text-muted hover:text-red-700";

export function ContactFormPage() {
  const { id } = useParams(); // existe solo al editar
  const navigate = useNavigate();

  // Lo que está escrito en el formulario.
  const [type, setType] = useState<ContactType>("CLIENTE");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dni, setDni] = useState("");
  const [phones, setPhones] = useState<Phone[]>([{ type: "CELULAR", number: "" }]);
  const [emails, setEmails] = useState([""]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState(""); // dirección de la imagen que se muestra

  // Estado de la pantalla.
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState("");
  const [sending, setSending] = useState(false);
  // Candado contra el doble envío. `sending` pinta el botón, pero tarda un
  // instante en actualizarse; un ref cambia en el acto.
  const locked = useRef(false);
  const [message, setMessage] = useState("");
  const [sessionEnded, setSessionEnded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [restorableIds, setRestorableIds] = useState<number[]>([]);

  // Al editar: trae el contacto y llena el formulario.
  useEffect(() => {
    if (!id) return;
    api<{ contact: Contact }>(`/contacts/${id}`)
      .then(({ contact }) => {
        setType(contact.type);
        setFirstName(contact.firstName);
        setLastName(contact.lastName);
        setDni(contact.dni);
        setPhones(contact.phones);
        setEmails(contact.emails);
        setPreview(contact.photoUrl);
        setLoading(false);
      })
      .catch((e) => setLoadError(e.message));
  }, [id]);

  // Vista previa de la foto elegida, antes de subirla.
  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url); // libera la memoria
  }, [photo]);

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    // Aviso inmediato; el servidor lo vuelve a comprobar.
    if (file.size > MAX_PHOTO_SIZE) {
      setErrors({ ...errors, photo: "La foto no puede pesar más de 5 MB" });
      return;
    }
    setErrors({ ...errors, photo: "" });
    setPhoto(file);
  }

  function changePhone(index: number, changes: Partial<Phone>) {
    setPhones(phones.map((p, i) => (i === index ? { ...p, ...changes } : p)));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return; // ya se está enviando
    locked.current = true;
    setSending(true);
    setErrors({});
    setMessage("");
    setSessionEnded(false);
    setRestorableIds([]);

    const body = new FormData();
    body.append("data", JSON.stringify({ type, firstName, lastName, dni, phones, emails }));
    if (photo) body.append("photo", photo);

    try {
      await api(id ? `/contacts/${id}` : "/contacts", { method: id ? "PUT" : "POST", body });
      navigate(id ? `/contactos/${id}` : "/contactos");
      // El botón no se reactiva: se está cambiando de página.
    } catch (e) {
      // Solo se muestran los errores. Lo escrito en el formulario no se toca.
      const error = e as ApiError;
      if (error.status === 401) {
        setSessionEnded(true);
      } else {
        setErrors(error.fieldErrors);
        setMessage(error.message);
        setRestorableIds(error.deletedContactIds);
      }
      locked.current = false; // se puede volver a intentar
      setSending(false);
    }
  }

  // El DNI, celular o correo es de un contacto eliminado: recuperarlo.
  async function restore(contactId: number) {
    try {
      await api(`/contacts/${contactId}/restore`, { method: "POST" });
      navigate(`/contactos/${contactId}`);
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  if (loadError) {
    return (
      <p className="text-red-700">
        {loadError}.{" "}
        <Link to="/contactos" className="font-semibold underline">
          Volver a la lista
        </Link>
      </p>
    );
  }
  if (loading) return <p className="text-muted">Cargando…</p>;

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{id ? "Editar contacto" : "Nuevo contacto"}</h1>

      <div className="space-y-5 rounded-xl border border-line bg-white p-6">
        {/* Tipo */}
        <Group label="Tipo" error={errors.type}>
          <div className="flex gap-6">
            {(["CLIENTE", "PROVEEDOR"] as const).map((value) => (
              <label key={value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="type"
                  checked={type === value}
                  onChange={() => setType(value)}
                  className="accent-primary"
                />
                {value === "CLIENTE" ? "Cliente" : "Proveedor"}
              </label>
            ))}
          </div>
        </Group>

        <div className="grid gap-5 sm:grid-cols-2">
          <Group label="Nombres" error={errors.firstName}>
            <input
              aria-label="Nombres"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputClass}
            />
          </Group>
          <Group label="Apellidos" error={errors.lastName}>
            <input
              aria-label="Apellidos"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputClass}
            />
          </Group>
        </div>

        <Group label="DNI" error={errors.dni}>
          <input
            aria-label="DNI"
            inputMode="numeric"
            placeholder="8 dígitos"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            className={`${inputClass} sm:max-w-48`}
          />
        </Group>

        {/* Teléfonos */}
        <Group label="Teléfonos" error={errors.phones}>
          {phones.map((phone, i) => (
            <div key={i}>
              <div className="flex gap-2">
                <select
                  aria-label={`Tipo del teléfono ${i + 1}`}
                  value={phone.type}
                  onChange={(e) => changePhone(i, { type: e.target.value as Phone["type"] })}
                  className="rounded-lg border border-line bg-white px-2"
                >
                  <option value="CELULAR">Celular</option>
                  <option value="FIJO">Fijo</option>
                </select>
                <input
                  type="tel"
                  aria-label={`Teléfono ${i + 1}`}
                  placeholder={phone.type === "CELULAR" ? "987654321" : "014567890"}
                  value={phone.number}
                  onChange={(e) => changePhone(i, { number: e.target.value })}
                  className={inputClass}
                />
                {phones.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Quitar teléfono ${i + 1}`}
                    onClick={() => {
                      setPhones(phones.filter((_, n) => n !== i));
                      setErrors({}); // las posiciones cambiaron
                    }}
                    className={removeClass}
                  >
                    ✕
                  </button>
                )}
              </div>
              <FieldError text={errors[`phones.${i}.number`]} />
            </div>
          ))}
          {phones.length < MAX_ITEMS && (
            <button
              type="button"
              onClick={() => setPhones([...phones, { type: "CELULAR", number: "" }])}
              className={addClass}
            >
              + Agregar otro teléfono
            </button>
          )}
        </Group>

        {/* Correos */}
        <Group label="Correos" error={errors.emails}>
          {emails.map((email, i) => (
            <div key={i}>
              <div className="flex gap-2">
                <input
                  type="email"
                  aria-label={`Correo ${i + 1}`}
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmails(emails.map((v, n) => (n === i ? e.target.value : v)))}
                  className={inputClass}
                />
                {emails.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Quitar correo ${i + 1}`}
                    onClick={() => {
                      setEmails(emails.filter((_, n) => n !== i));
                      setErrors({});
                    }}
                    className={removeClass}
                  >
                    ✕
                  </button>
                )}
              </div>
              <FieldError text={errors[`emails.${i}`]} />
            </div>
          ))}
          {emails.length < MAX_ITEMS && (
            <button type="button" onClick={() => setEmails([...emails, ""])} className={addClass}>
              + Agregar otro correo
            </button>
          )}
        </Group>

        {/* Foto */}
        <Group label={id ? "Foto (elige otra solo si quieres cambiarla)" : "Foto"} error={errors.photo}>
          <div className="flex items-center gap-4">
            {preview ? (
              <img src={preview} alt="Vista previa" className="size-20 rounded-full object-cover" />
            ) : (
              <div className="grid size-20 shrink-0 place-items-center rounded-full bg-primary-soft text-xs text-primary-strong">
                Sin foto
              </div>
            )}
            <div className="min-w-0">
              <input
                type="file"
                aria-label="Foto"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => choosePhoto(e.target.files?.[0])}
                className="w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:font-semibold file:text-primary-strong"
              />
              <p className="mt-1 text-xs text-muted">JPG, PNG o WEBP, hasta 5 MB</p>
            </div>
          </div>
        </Group>
      </div>

      {message && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {message}
        </p>
      )}
      {restorableIds.map((contactId) => (
        <div key={contactId} className="rounded-lg border border-line bg-white px-3 py-2 text-sm">
          Hay un contacto eliminado con esos datos.{" "}
          <button
            type="button"
            onClick={() => restore(contactId)}
            className="cursor-pointer font-semibold text-primary-strong underline"
          >
            Restaurarlo
          </button>{" "}
          <span className="text-muted">(se descarta lo escrito en este formulario)</span>
        </div>
      ))}
      {sessionEnded && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Tu sesión terminó.{" "}
          {/* En otra pestaña, para no perder lo escrito en esta. */}
          <a href="/login" target="_blank" className="font-semibold underline">
            Inicia sesión en otra pestaña
          </a>{" "}
          y vuelve a presionar Guardar.
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Link to={id ? `/contactos/${id}` : "/contactos"} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={sending}
          className="cursor-pointer rounded-lg bg-primary px-6 py-2 font-semibold text-white hover:bg-primary-strong disabled:cursor-wait disabled:opacity-60"
        >
          {sending ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}

// Un bloque del formulario: título, controles y su error.
function Group({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{label}</p>
      {children}
      <FieldError text={error} />
    </div>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="mt-1 text-sm text-red-700">{text}</p>;
}
