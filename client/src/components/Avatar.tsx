// La foto del contacto; si no carga, sus iniciales.
import { useState } from "react";
import type { Contact } from "../types";

export function Avatar({ contact }: { contact: Contact }) {
  // Se recuerda QUÉ foto falló: si luego cambia, se vuelve a intentar.
  const [failedUrl, setFailedUrl] = useState("");

  if (failedUrl === contact.photoUrl) {
    return (
      <div className="grid size-10 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary-strong">
        {contact.firstName.charAt(0)}
        {contact.lastName.charAt(0)}
      </div>
    );
  }

  return (
    <img
      src={contact.photoUrl}
      alt=""
      onError={() => setFailedUrl(contact.photoUrl)}
      className="size-10 rounded-full object-cover"
    />
  );
}
